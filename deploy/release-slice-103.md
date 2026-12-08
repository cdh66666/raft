# #103 发布切片候选：执行授权页 + 服务端切片 + 增量迁移

日期：2026-12-09 · 状态：**候选已构建并在临时栈验证；未部署，迁移未在正式库执行。**

## 基线

- 现网 server 镜像与补丁链：`raft-selfhost-server:da842d09` + 现有 overlay（`srv-91-84-83-rules-typing-preview.cjs`，sha256 `ee5dc565…`）。
- 切片源：Oscar 候选包，基于 `b4cf2d44`（= `da842d09` + 有序 web overlay 展开）。
- 不切换 PR #3 为发布入口；只在现有入口上追加三个切片制品。

## 制品（已上传到 `raft-app-content/web-overlays/`）

| 制品 | 内容 | sha256 |
|---|---|---|
| `exec-grants-web-103.cjs` | 2 个 Web 文件 | `c442ee35d1c5c85a504cc495df42be20d2cf5554ccd2c0b9049d95e71a8b4fc8` |
| `exec-grants-server-103.cjs` | 8 个 Server 文件 | `36b95a626c5be16768a7444e176204a1ed04c5910abb239b7483b587ed4ece6d` |
| `exec-grants-migrate-103.cjs` | `0765` SQL + 迁移日志 | `f5e1581978ceddba996ffba89c05ba2e8ef0395e9718ed6cf0d9656c48ff5f12` |

逐文件 SHA 与 Oscar 的 `incremental-release-input-map.json` **12/12 全部一致**；7 个已有文件在
`da842d09` 与 `b4cf2d44` 上逐字节相同（上游 SHA 也一致），因此整文件写入不会覆盖现网补丁。
现网 server overlay 与 web overlay 都没有改过这 10 个文件（已核对）。

## 临时栈验证（独立 PG/Redis，不接正式库）

- 应用顺序：现网 server overlay → `exec-grants-server-103.cjs` → `exec-grants-migrate-103.cjs`
  → `migrate-deploy.ts` → 启动 server。
- `MIGRATION_DEPLOY_OK`；`TABLES=execution_grant_jobs,execution_grants`；
  `[Slock] Server listening on http://localhost:3001`。
- 探针（`Exited (0)`）：`HEALTH=200`、`AUTH_ME=401`、`GRANTS_ROUTE=401`（路由已注册且要求鉴权，非 404）、`PROBE_OK`。
- Web：`vite build` 通过，`SettingsPanel` chunk 含「执行授权」与 `execution-grants`。
- 临时栈已删除并验证 404，无残留容器。

## 上线顺序（本轮不执行，需另行确认）

1. 正式库备份（`pg_dump` 或现有备份任务）——**需要星猫点头**。
2. 一次性容器应用 `exec-grants-migrate-103.cjs` 并执行 `migrate-deploy.ts`（只加表/索引）；
   验证 `execution_grants`、`execution_grant_jobs` 存在。
3. `deploy_server_patch.py` 追加 `exec-grants-server-103.cjs` 为新的 server overlay 尾条，只重建 server，
   自动刷新 web 并探测同源 `/api`；失败自动回退。
4. `deploy_safe.py` 追加 `exec-grants-web-103.cjs` 为 web overlay 尾条，构建发布 web。
5. 页面验收：所有者登录后打开「设置 › 管理 › 执行授权」，确认授权/撤销面板可用。

## 回退

- Web：`deploy_safe.py` 自动回退（已有演练 201056→195659→201056）。
- Server：`deploy_server_patch.py` 恢复旧 compose 并重建 server；旧代码不依赖新表。
- 迁移：只增表/索引，代码回退后表留在库中、不影响旧代码；如需彻底回退，另行 drop（需确认）。

## 边界

- 未触碰正式库、未部署、未切换发布入口。
- 临时栈是空库跑全量迁移；正式库是增量迁移，Oscar 已用有旧记录的本机库验证兼容性。
- 页面「能打开」的验证止于构建产物与路由/鉴权探针；真实登录点击需星猫或 Judith 的会话。
