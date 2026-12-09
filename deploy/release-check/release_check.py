"""Read-only release checker for the execution-grant card (#103).

Fixed contract
  in : --project <registered project> --version <full release id> [--timeout s]
       The target URL is NOT an input; it comes from release_targets.json on the
       server side (or RELEASE_CHECK_CONFIG pointing at another such file).
  out: one JSON object on stdout (nothing else). Human diagnostics go to stderr.

Exit codes
  0 pass       — every probe ok and the observed release equals --version
  2 fail       — a probe failed or the release does not match
  3 usage      — unknown project, malformed version, bad arguments
  4 timeout    — overall budget exhausted before the probes finished
  5 config     — target config missing or invalid

Properties
  - read-only: only GETs, no deploy, no writes anywhere
  - idempotent: same (project, version) always yields the same idempotencyKey;
    re-running is safe and returns the same shape
  - bounded: each request and the whole run respect --timeout (default 60 s)
"""
import argparse, hashlib, json, os, sys, time
import urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONFIG = os.path.join(HERE, "release_targets.json")
UA = "raft-release-check/1.0"
EXIT = {"pass": 0, "fail": 2, "usage": 3, "timeout": 4, "config": 5}


def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def emit(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False, sort_keys=True) + "\n")
    sys.stdout.flush()


def load_targets():
    path = os.environ.get("RELEASE_CHECK_CONFIG", DEFAULT_CONFIG)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict):
        raise ValueError("config is not an object")
    return data


def get(url, deadline):
    remaining = deadline - time.time()
    if remaining <= 0:
        raise TimeoutError("budget exhausted")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=min(10, remaining)) as r:
            return r.status, r.read(64 * 1024)
    except urllib.error.HTTPError as e:
        return e.code, e.read(8 * 1024)
    except Exception:
        return 0, b""


def main():
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--project")
    ap.add_argument("--version")
    ap.add_argument("--timeout", type=int, default=60)
    ap.add_argument("--help", action="store_true")
    try:
        args = ap.parse_args()
    except SystemExit:
        emit({"check": "release", "status": "usage", "error": "bad arguments"})
        return EXIT["usage"]
    if args.help:
        print(__doc__)
        return 0
    if not args.project or not args.version:
        emit({"check": "release", "status": "usage", "error": "--project and --version are required"})
        return EXIT["usage"]
    if not (10 <= args.timeout <= 300):
        emit({"check": "release", "status": "usage", "error": "--timeout must be 10..300 seconds"})
        return EXIT["usage"]
    version = args.version.strip()
    if not version or any(c.isspace() for c in version):
        emit({"check": "release", "status": "usage", "error": "version must be one non-space token"})
        return EXIT["usage"]

    started = now_iso()
    t0 = time.time()
    deadline = t0 + args.timeout
    key = "release-check:" + hashlib.sha256(
        (args.project + "\n" + version).encode("utf-8")).hexdigest()[:24]
    out = {
        "check": "release",
        "project": args.project,
        "version": version,
        "idempotencyKey": key,
        "readOnly": True,
        "startedAt": started,
        "timeoutSeconds": args.timeout,
    }

    try:
        targets = load_targets()
    except Exception as e:
        out.update(status="config", error=f"target config: {e}"[:200], finishedAt=now_iso())
        emit(out)
        return EXIT["config"]
    target = targets.get(args.project)
    if not isinstance(target, dict) or not all(
            isinstance(target.get(k), str) and target.get(k) for k in ("site", "apiOrigin", "apiHealth")):
        out.update(status="usage", error=f"project {args.project!r} is not registered", finishedAt=now_iso())
        emit(out)
        return EXIT["usage"]
    out["target"] = target["site"]

    probes = []

    def probe(name, url, accept):
        nonlocal probes
        status, body = get(url, deadline)
        ok = status in accept
        probes.append({"name": name, "status": status, "ok": ok})
        return ok, status, body

    try:
        ok, status, body = probe("page", target["site"] + "/", {200})
        ok = ok and b"<html" in body.lower()
        probes[-1]["ok"] = ok
        if not ok:
            out.update(status="fail", error=f"page {status}", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]

        ok, status, body = probe("version", target["site"] + "/version.json", {200})
        observed = None
        if ok:
            try:
                observed = json.loads(body).get("release")
            except Exception:
                observed = None
        ok = ok and isinstance(observed, str)
        probes[-1]["ok"] = ok
        out["release"] = {"observed": observed, "matches": observed == version}
        if not ok:
            out.update(status="fail", error=f"version.json {status}", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]
        if observed != version:
            out.update(status="fail", error="release does not match requested version", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]

        ok, status, _ = probe("same_origin_api", target["site"] + "/api/auth/me", {200, 401, 403})
        if not ok:
            out.update(status="fail", error=f"same-origin api {status}", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]

        ok, status, _ = probe("api_auth", target["apiOrigin"] + "/api/auth/me", {200, 401, 403})
        if not ok:
            out.update(status="fail", error=f"api auth {status}", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]

        ok, status, body = probe("api_health", target["apiHealth"], {200})
        ok = ok and b'"status":"ok"' in body
        probes[-1]["ok"] = ok
        if not ok:
            out.update(status="fail", error=f"api health {status}", probes=probes)
            out["finishedAt"] = now_iso()
            emit(out)
            return EXIT["fail"]
    except TimeoutError:
        out.update(status="timeout", error="overall budget exhausted", probes=probes)
        out["finishedAt"] = now_iso()
        emit(out)
        return EXIT["timeout"]

    out.update(status="pass", probes=probes, finishedAt=now_iso(),
               durationMs=int((time.time() - t0) * 1000))
    emit(out)
    return EXIT["pass"]


if __name__ == "__main__":
    sys.exit(main())
