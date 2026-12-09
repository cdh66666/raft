# 隔离启动回执 — 候选 server（da842d09 + 现网 overlay）

日期：2026-12-08 14:28–14:38 UTC（北京 22:28–22:38）
执行：Simon（本机 `work/quota-layout/iso_stack.py`，Dokploy API）
临时栈：`raft-candidate-iso`（Dokploy compose，environment `Xtsd4gG_k9XELc_qH5ne8`），
appName `raft-candidate-iso-v3fttg`，composeId `Y4zCAwegaEGMsCfNzr9sz`，**已删除**。

## 被测对象

- 镜像：`raft-selfhost-server:da842d09`（候选 server 镜像，digest sha256:b8cb852d…）
- 启动命令与现网同构：下载 `web-overlays/srv-91-84-83-rules-typing-preview.cjs`
  → 校验 sha256 `ee5dc5656a73654313939a1031dc4ea94997e466d62e89230839610bdf64bc4d`
  → `RAFT_ROOT=/app node` 应用 → `exec packages/server/entrypoint.sh`
- 依赖：临时 Postgres 16 + Redis 7（独立库、独立测试凭据，不连正式库）
- 探针：`curlimages/curl` 轮询 `GET /health` 与 `GET /api/auth/me`

## 结果

| 项 | 值 |
|---|---|
| `iso: up` 部署 | done（`_P4pO-1D__yPSTe8jWV03`） |
| 候选 server 启动 | running（overlay 全链应用成功） |
| `iso: probe` 部署 | **done**（`f27WD7cEpdDfzCYx_rB0L`） |
| 探针容器退出码 | **0**（`Exited (0)`） |
| `/health` | **200** |
| `/api/auth/me` | **401**（未登录，符合预期） |
| 探针输出 | `PROBE_OK` |

探针容器日志（脱敏）：

```
2026-12-08T14:37:38.922976762Z HEALTH=200
2026-12-08T14:37:38.938868913Z AUTH_ME=401
2026-12-08T14:37:38.939397908Z PROBE_OK
```

候选 server 启动日志（截取）：

```
51-spec-cap: applied
...
task51-server: all applied
server_patch_91_typing_step: applied 2 file(s)
server_patch_84_two_stage_upload: applied 3 file(s)
server_patch_83_channel_activity_feed: applied 2 file(s)
server_patch_studio_rules: applied 1 file(s)
server_patch_91_activity_to_typing: applied 1 file(s)
[write] packages/server/src/services/messagePreviewService.ts
[patch] packages/server/src/routes/messages.ts
Done. Applied 2 change(s).
```

## 清理

- `compose.delete`（POST body `{"composeId": …}`）→ `compose.one` 404；
- `compose run` 的 one-off 容器（`probe-run-…`）不随 down 删除，已按容器 ID 单独移除；
- 复核：`docker.getContainers` 无 `raft-candidate-iso` 容器；正式栈未改动（10 个容器 running）。

## 已知边界（如实记录）

- 临时库为空库，未跑正式迁移；候选日志里有 `channel_conversion_commands` /
  `agent_migrations` 等表不存在导致的 worker 报错。它们不影响 `/health` 与鉴权，
  但**本次验证的结论仅限「镜像 + overlay 链可启动并响应健康/鉴权探针」**，
  不含迁移、业务查询、RisingWave 依赖的验证。
- 上一轮（14:31）失败的两个原因均已定位并修正：临时栈缺
  `SLOCK_PROVIDER_CREDENTIAL_KEY`（server 退出码 1）；探针脚本的 `$code`/`$me`
  被 compose 解析期替换为空串（部署日志有 warning），健康比较永远不成立。
  本回执为修正后重跑的结果。
- 证据原始文件：`work/iso-evidence/1796740621-up.json`、`1796740695-probe.json`。
