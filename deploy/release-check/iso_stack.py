"""Create, probe, capture evidence, and delete a temporary candidate server stack.

Evidence is collected BEFORE compose.delete via Dokploy's read-only websockets
(agent x-api-key): docker-container-logs for candidate/probe containers and
listen-deployment for the deployment log. Every socket call has a hard timeout
so a stuck stream can never block cleanup. Production stack is never touched.
"""
import json, os, ssl, sys, threading, time
import urllib.parse, urllib.request
import websocket

HERE = os.path.dirname(os.path.abspath(__file__))
EVID = os.path.join(HERE, "..", "iso-evidence")
ENV_ID = "Xtsd4gG_k9XELc_qH5ne8"
NAME = "raft-candidate-iso"

for line in open(os.path.expanduser("~/.secrets/dokploy.env"), encoding="utf-8"):
    if "=" in line:
        k, v = line.strip().split("=", 1)
        os.environ[k] = v
URL, KEY = os.environ["DOKPLOY_URL"], os.environ["DOKPLOY_API_KEY"]
WS = URL.replace("https://", "wss://").replace("http://", "ws://")


def api(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(URL + "/api/" + path, data=data,
                                 method="POST" if body is not None else "GET")
    req.add_header("x-api-key", KEY)
    req.add_header("content-type", "application/json")
    with urllib.request.urlopen(req, timeout=90) as r:
        t = r.read().decode()
        return json.loads(t) if t else None


def _ws_read(path, seconds, max_msgs):
    ws = websocket.create_connection(WS + path, header=["x-api-key: " + KEY],
                                     timeout=15, sslopt={"cert_reqs": ssl.CERT_NONE})
    ws.settimeout(3)
    msgs, deadline = [], time.time() + seconds
    try:
        while len(msgs) < max_msgs and time.time() < deadline:
            try:
                m = ws.recv()
            except websocket.WebSocketTimeoutException:
                continue
            except Exception:
                break
            if not m:
                break
            msgs.append(m)
    finally:
        try:
            ws.close(timeout=2)
        except Exception:
            pass
    return msgs


def with_timeout(fn, seconds):
    box = {}

    def target():
        try:
            box["v"] = fn()
        except Exception as e:
            box["e"] = e

    t = threading.Thread(target=target, daemon=True)
    t.start()
    t.join(seconds)
    if t.is_alive():
        raise TimeoutError(f"hard timeout {seconds}s")
    if "e" in box:
        raise box["e"]
    return box["v"]


def ws_collect(path, seconds):
    return with_timeout(lambda: _ws_read(path, seconds, 600), seconds + 10)


def capture(tag, dep, app_name):
    os.makedirs(EVID, exist_ok=True)
    rec = {"tag": tag, "appName": app_name, "deployment": dep, "containers": []}
    if dep and dep.get("logPath"):
        try:
            rec["deploy_log"] = ws_collect(
                "/listen-deployment?" + urllib.parse.urlencode({"logPath": dep["logPath"]}), 25)
        except Exception as e:
            rec["deploy_log_error"] = repr(e)[:300]
    try:
        for c in api("docker.getContainers") or []:
            if app_name not in (c.get("name") or ""):
                continue
            item = dict(c)
            try:
                item["logs"] = ws_collect(
                    "/docker-container-logs?" + urllib.parse.urlencode(
                        {"containerId": c["containerId"], "tail": "100"}), 6)
            except Exception as e:
                item["logs_error"] = repr(e)[:300]
            rec["containers"].append(item)
    except Exception as e:
        rec["containers_error"] = repr(e)[:300]
    path = os.path.join(EVID, f"{int(time.time())}-{tag}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(rec, f, ensure_ascii=False, indent=1)
    print("evidence:", path, "deploy_lines:", len(rec.get("deploy_log") or []),
          "containers:", [(c.get("name"), c.get("state"), len(c.get("logs") or [])) for c in rec["containers"]])
    return path


def wait_dep(compose_id, before, seconds=300):
    t0 = time.time()
    while time.time() - t0 < seconds:
        time.sleep(5)
        rows = api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": compose_id})) or []
        new = [d for d in rows if d.get("deploymentId") not in before]
        if new and new[0].get("status") in ("done", "error", "cancelled"):
            return new[0]
    return None


COMPOSE = r'''
services:
  pg:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: isopass
      POSTGRES_DB: slock
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 3s
      timeout: 3s
      retries: 20
  redis:
    image: redis:7.4-alpine
  server-candidate:
    image: raft-selfhost-server:da842d09
    restart: "no"
    command:
      - sh
      - -c
      - |
        node -e "const c=require('crypto'),f=require('fs');fetch('https://raft-objects-89-106-64-116.sslip.io/raft-app-content/web-overlays/srv-91-84-83-rules-typing-preview.cjs').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(b=>{if(c.createHash('sha256').update(Buffer.from(b)).digest('hex')!=='ee5dc5656a73654313939a1031dc4ea94997e466d62e89230839610bdf64bc4d')throw new Error('sha256');f.writeFileSync('/tmp/s.cjs',Buffer.from(b))}).catch(e=>{console.error(e);process.exit(1)})" && RAFT_ROOT=/app node /tmp/s.cjs && rm /tmp/s.cjs || exit 1
        exec packages/server/entrypoint.sh
    environment:
      DATABASE_URL: postgresql://postgres:isopass@pg:5432/slock
      REDIS_URL: redis://redis:6379
      JWT_SECRET: iso-candidate-secret-0123456789abcdef0123456789
      NODE_ENV: production
      PORT: "3001"
      APP_URL: http://localhost
      SERVER_URL: http://localhost
      CORS_ORIGIN: http://localhost
      UPLOADS_DIR: /app/uploads
      RAFT_PRIVACY_MODE: "false"
      SLOCK_PROVIDER_CREDENTIAL_KEY: BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=
      SLOCK_MCP_CREDENTIAL_KEY: CwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCws=
      RISINGWAVE_DATABASE_URL: postgresql://postgres:isopass@pg:5432/slock
    depends_on:
      pg:
        condition: service_healthy
  probe:
    image: curlimages/curl:8.10.1
    restart: "no"
    profiles: ["probe"]
    depends_on:
      server-candidate:
        condition: service_started
    entrypoint: ["sh", "-c"]
    command:
      - |
        code=""
        for i in $(seq 1 40); do
          code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://server-candidate:3001/health || true)
          [ "$$code" = "200" ] && break
          sleep 3
        done
        echo "HEALTH=$$code"
        [ "$$code" = "200" ] || exit 1
        me=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://server-candidate:3001/api/auth/me || true)
        echo "AUTH_ME=$$me"
        case "$$me" in 401|403) ;; *) exit 1 ;; esac
        echo PROBE_OK
'''


def remove_leftovers(app_name):
    for c in api("docker.getContainers") or []:
        if app_name in (c.get("name") or ""):
            try:
                api("docker.removeContainer", {"containerId": c["containerId"]})
                print("removed leftover container", c["name"])
            except Exception as e:
                print("remove failed", c["name"], repr(e)[:120])


def main():
    probe_log = ws_collect("/listen-deployment?" + urllib.parse.urlencode(
        {"logPath": "/etc/dokploy/logs/raft-selfhost-stack-dmzqha/raft-selfhost-stack-dmzqha-2026-12-08:13:06:15.log"}), 8)
    if not probe_log:
        print("preflight: ws connected but no data")
        return 1
    print("preflight: ws ok,", len(probe_log), "lines")

    app = api("compose.create", {"name": NAME, "appName": NAME, "environmentId": ENV_ID,
                                 "sourceType": "raw", "composeType": "docker-compose"})
    cid = (app or {}).get("composeId")
    print("created:", cid)
    if not cid:
        return 1
    app_name = NAME
    try:
        api("compose.update", {"composeId": cid, "composeFile": COMPOSE})
        app_now = api("compose.one?" + urllib.parse.urlencode({"composeId": cid})) or {}
        app_name = app_now.get("appName") or NAME
        print("appName:", app_name)
        before = {d["deploymentId"] for d in (api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": cid})) or [])}
        api("compose.deploy", {"composeId": cid, "title": "iso: up"})
        dep_up = wait_dep(cid, before)
        print("up:", (dep_up or {}).get("status"))
        capture("up", dep_up, app_name)

        api("compose.update", {"composeId": cid,
                               "command": f"compose -p {app_name} --profile probe --env-file .env -f docker-compose.yml run probe"})
        before = {d["deploymentId"] for d in (api("deployment.allByCompose?" + urllib.parse.urlencode({"composeId": cid})) or [])}
        api("compose.deploy", {"composeId": cid, "title": "iso: probe"})
        dep_probe = wait_dep(cid, before)
        print("probe deployment:", (dep_probe or {}).get("status"), (dep_probe or {}).get("deploymentId"))
        path = capture("probe", dep_probe, app_name)
        rec = json.load(open(path, encoding="utf-8"))
        probe_container = [c for c in rec["containers"] if "probe-run" in (c.get("name") or "") or c.get("name", "").endswith("-probe-1")]
        plogs = "\n".join("\n".join(c.get("logs") or []) for c in probe_container)
        ok = "PROBE_OK" in plogs
        print("PROBE_CONTAINER:", [(c["name"], c["state"], c["status"]) for c in probe_container])
        print("PROBE_OK in container log:", ok)
        return 0 if ok else 2
    finally:
        print("deleting compose", cid)
        try:
            api("compose.delete", {"composeId": cid})
        except Exception as e:
            print("DELETE FAILED", repr(e)[:200])
        try:
            api("compose.one?" + urllib.parse.urlencode({"composeId": cid}))
            print("STILL EXISTS")
        except Exception:
            print("deleted verified")
        try:
            remove_leftovers(app_name)
        except Exception as e:
            print("leftover sweep failed", repr(e)[:150])


if __name__ == "__main__":
    sys.exit(main())
