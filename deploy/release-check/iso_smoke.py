"""Registered isolated-startup smoke check for the execution-grant card (#103).

Fixed contract
  in : --project <registered project> --version <registered candidate tag>
       [--timeout 600]
       The image, overlay and expectations come from iso_targets.json on the
       server side (RELEASE_ISO_CONFIG may point at another such file). The
       caller never passes an image, URL or secret.
  out: one JSON object on stdout (nothing else); human progress on stderr.

Exit codes
  0 pass       — up done, probe exit 0, health/auth as configured, cleanup ok
  2 fail       — any check failed (details in the JSON)
  3 usage      — unknown project/tag or bad arguments
  4 timeout    — overall budget exhausted
  5 config     — target config missing or invalid
  6 cleanup    — temp stack or its containers could not be removed

Properties
  - creates and always deletes a temporary Dokploy compose stack; never touches
    the production stack or database
  - idempotent key: same (project, version) always yields the same key; retries
    are safe (each run is a fresh temp stack, deleted in the same run)
  - bounded by --timeout; evidence files are written under iso-evidence/
"""
import argparse, contextlib, hashlib, json, os, sys, time
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import iso_stack as iso  # api / ws_collect / capture / remove_leftovers / COMPOSE

DEFAULT_CONFIG = os.path.join(HERE, "iso_targets.json")
EXIT = {"pass": 0, "fail": 2, "usage": 3, "timeout": 4, "config": 5, "cleanup": 6}


def emit(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False, sort_keys=True) + "\n")
    sys.stdout.flush()


def note(msg):
    sys.stderr.write(str(msg) + "\n")
    sys.stderr.flush()


def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def quiet(fn, *a, **k):
    """Run a helper that prints human lines, keeping stdout pure JSON."""
    with contextlib.redirect_stdout(sys.stderr):
        return fn(*a, **k)


def load_targets():
    path = os.environ.get("RELEASE_ISO_CONFIG", DEFAULT_CONFIG)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError("config is not an object")
    return data


def wait_dep(cid, before, deadline):
    while time.time() < deadline:
        time.sleep(5)
        rows = iso.api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": cid})) or []
        new = [d for d in rows if d.get("deploymentId") not in before]
        if new and new[0].get("status") in ("done", "error", "cancelled"):
            return new[0]
    return None


def container_state(app_name):
    out = []
    for c in iso.api("docker.getContainers") or []:
        if app_name in (c.get("name") or ""):
            out.append({"name": c.get("name"), "state": c.get("state"), "status": c.get("status")})
    return out


def probe_result(evidence_path):
    """Read the probe evidence file and extract the three lines + exit code."""
    rec = json.load(open(evidence_path, encoding="utf-8"))
    text = "\n".join(rec.get("deploy_log") or [])
    containers = rec.get("containers") or []
    probe = [c for c in containers if "probe-run" in (c.get("name") or "")
             or (c.get("name") or "").endswith("-probe-1")]
    logs = "\n".join("\n".join(c.get("logs") or []) for c in probe)
    import re
    health = re.search(r"HEALTH=(\d+)", logs or text)
    auth = re.search(r"AUTH_ME=(\d+)", logs or text)
    ok = "PROBE_OK" in (logs or text)
    exit_code = None
    if probe:
        m = re.search(r"Exited \((\d+)\)", probe[0].get("status") or "")
        if m:
            exit_code = int(m.group(1))
    return {
        "probeContainer": probe[0].get("name") if probe else None,
        "probeExitCode": exit_code,
        "health": int(health.group(1)) if health else None,
        "auth": int(auth.group(1)) if auth else None,
        "probeOk": ok,
    }


def run(project, version, target, deadline):
    tag = target["image"].rsplit(":", 1)[-1]
    compose = iso.COMPOSE.replace("raft-selfhost-server:da842d09", target["image"])
    compose = compose.replace("srv-91-84-83-rules-typing-preview.cjs", target["overlay"])
    compose = compose.replace(
        "ee5dc5656a73654313939a1031dc4ea94997e466d62e89230839610bdf64bc4d", target["overlaySha"])
    if target.get("overlayHost"):
        compose = compose.replace(
            "https://raft-objects-89-106-64-116.sslip.io", target["overlayHost"].rstrip("/"))

    app = iso.api("compose.create", {"name": iso.NAME, "appName": iso.NAME,
                                     "environmentId": iso.ENV_ID, "sourceType": "raw",
                                     "composeType": "docker-compose"})
    cid = (app or {}).get("composeId")
    if not cid:
        raise RuntimeError("compose.create returned no composeId")
    app_name = iso.NAME
    checks = {"up": None, "probe": None, "cleanup": None}
    evidence = {}
    try:
        iso.api("compose.update", {"composeId": cid, "composeFile": compose})
        app_now = iso.api("compose.one?" + urllib.parse.urlencode({"composeId": cid})) or {}
        app_name = app_now.get("appName") or iso.NAME
        note(f"temp stack {app_name} ({cid})")

        before = {d["deploymentId"] for d in (iso.api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": cid})) or [])}
        iso.api("compose.deploy", {"composeId": cid, "title": f"iso smoke: {tag}"})
        dep_up = wait_dep(cid, before, deadline)
        if dep_up is None and time.time() >= deadline:
            raise TimeoutError("overall budget exhausted while waiting for up")
        checks["up"] = (dep_up or {}).get("status")
        evidence["up"] = quiet(iso.capture, "smoke-up", dep_up, app_name)
        note(f"up: {checks['up']}")
        if checks["up"] != "done":
            raise RuntimeError(f"up deployment {checks['up']}")

        iso.api("compose.update", {"composeId": cid, "command":
            f"compose -p {app_name} --profile probe --env-file .env -f docker-compose.yml run probe"})
        before = {d["deploymentId"] for d in (iso.api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": cid})) or [])}
        iso.api("compose.deploy", {"composeId": cid, "title": f"iso smoke probe: {tag}"})
        dep_probe = wait_dep(cid, before, deadline)
        if dep_probe is None and time.time() >= deadline:
            raise TimeoutError("overall budget exhausted while waiting for probe")
        checks["probe"] = (dep_probe or {}).get("status")
        evidence["probe"] = quiet(iso.capture, "smoke-probe", dep_probe, app_name)
        result = probe_result(evidence["probe"])
        note(f"probe deployment: {checks['probe']} · {result}")
        expected_health = int(target.get("expectHealth", 200))
        expected_auth = [int(x) for x in target.get("expectAuth", [401, 403])]
        passed = (
            checks["probe"] == "done"
            and result["probeExitCode"] == 0
            and result["health"] == expected_health
            and result["auth"] in expected_auth
            and result["probeOk"]
        )
        return passed, checks, result, evidence
    finally:
        try:
            iso.api("compose.delete", {"composeId": cid})
            note(f"deleted {cid}")
        except Exception as e:
            checks["cleanup"] = f"delete failed: {e!r}"[:200]
        try:
            iso.api("compose.one?" + urllib.parse.urlencode({"composeId": cid}))
            checks["cleanup"] = "compose still exists"
        except Exception:
            pass
        try:
            quiet(iso.remove_leftovers, app_name)
            left = [c["name"] for c in container_state(app_name)]
            if left:
                checks["cleanup"] = f"leftover containers: {left}"
            elif checks["cleanup"] is None:
                checks["cleanup"] = "ok"
        except Exception as e:
            checks["cleanup"] = f"leftover sweep failed: {e!r}"[:200]


def main():
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--project")
    ap.add_argument("--version")
    ap.add_argument("--timeout", type=int, default=600)
    ap.add_argument("--help", action="store_true")
    try:
        args = ap.parse_args()
    except SystemExit:
        emit({"check": "iso_smoke", "status": "usage", "error": "bad arguments"})
        return EXIT["usage"]
    if args.help:
        print(__doc__)
        return 0
    if not args.project or not args.version:
        emit({"check": "iso_smoke", "status": "usage", "error": "--project and --version are required"})
        return EXIT["usage"]
    if not (120 <= args.timeout <= 1800):
        emit({"check": "iso_smoke", "status": "usage", "error": "--timeout must be 120..1800 seconds"})
        return EXIT["usage"]
    version = args.version.strip()
    if not version or any(c.isspace() for c in version):
        emit({"check": "iso_smoke", "status": "usage", "error": "version must be one non-space token"})
        return EXIT["usage"]

    t0 = time.time()
    deadline = t0 + args.timeout
    out = {
        "check": "iso_smoke",
        "project": args.project,
        "version": version,
        "idempotencyKey": "iso-smoke:" + hashlib.sha256(
            (args.project + "\n" + version).encode("utf-8")).hexdigest()[:24],
        "startedAt": now_iso(),
        "timeoutSeconds": args.timeout,
    }
    try:
        targets = load_targets()
    except Exception as e:
        out.update(status="config", error=f"target config: {e}"[:200], finishedAt=now_iso())
        emit(out)
        return EXIT["config"]
    target = targets.get(args.project)
    if not isinstance(target, dict):
        out.update(status="usage", error=f"project {args.project!r} is not registered", finishedAt=now_iso())
        emit(out)
        return EXIT["usage"]
    if target.get("image", "").rsplit(":", 1)[-1] != version:
        out.update(status="usage", error=f"version {version!r} is not the registered candidate for {args.project!r}", finishedAt=now_iso())
        emit(out)
        return EXIT["usage"]
    out["target"] = {"image": target.get("image"), "overlay": target.get("overlay")}

    try:
        passed, checks, probe, evidence = run(args.project, version, target, deadline)
    except TimeoutError as e:
        out.update(status="timeout", error=str(e)[:200], finishedAt=now_iso(),
                   durationMs=int((time.time() - t0) * 1000))
        emit(out)
        return EXIT["timeout"]
    except Exception as e:
        out.update(status="fail", error=str(e)[:300], finishedAt=now_iso(),
                   durationMs=int((time.time() - t0) * 1000))
        emit(out)
        return EXIT["fail"]

    out.update(checks=checks, probe=probe, evidence=evidence,
               durationMs=int((time.time() - t0) * 1000), finishedAt=now_iso())
    if checks.get("cleanup") not in (None, "ok"):
        out.update(status="cleanup", error=checks["cleanup"])
        emit(out)
        return EXIT["cleanup"]
    out["status"] = "pass" if passed else "fail"
    if not passed:
        out["error"] = "probe did not meet expectations"
    emit(out)
    return EXIT["pass"] if passed else EXIT["fail"]


if __name__ == "__main__":
    sys.exit(main())
