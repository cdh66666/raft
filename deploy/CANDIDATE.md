# 现网基线候选（raft-20261208-201056）

## 输入（完整 SHA，无省略）
- 上游源码：`botiverse/raft-source@da842d0911a58cd58ab7653d394b6f3fc12f6488`（v1.33.1）。
- 本分支父提交即该上游提交（基线分支 `baseline/da842d09`）。
- Server 启动制品：`deploy/server-overlays/srv-91-84-83-rules-typing-preview.cjs`
  - 字节数：86,431
  - SHA-256：`ee5dc5656a73654313939a1031dc4ea94997e466d62e89230839610bdf64bc4d`
  - 构建/启动前必须校验：`echo "ee5dc5656a73654313939a1031dc4ea94997e466d62e89230839610bdf64bc4d  deploy/server-overlays/srv-91-84-83-rules-typing-preview.cjs" | sha256sum -c -`
- Web 源码：构建期 overlay 已展开为源码（gzip×8 → URL×36 → 累积尾槽 `preview-chip-v2`），构建时不再打补丁。

## 构建（可直接运行）
- 依赖：仓库根 `pnpm install --frozen-lockfile`
- Web：
  ```sh
  cd packages/web
  VITE_API_URL=https://raft-api.donghao.diy \
  VITE_DEPLOYMENT_ENV=production \
  VITE_SELF_HOSTED_COMPUTER_PROFILE=true \
  VITE_HIDE_SETUP_PRO_PROMPT=true \
  VITE_FRONTEND_RELEASE_ID=raft-20261208-201056 \
  VITE_COMMIT_SHA=<候选提交完整 SHA> \
  VITE_BUILD_AT=<UTC ISO> \
  RAFT_WEB_RELEASE_NOTES_FILE=release-notes.json \
  RAFT_BOOT_SHELL_AFTER_BUILD=1 \
  node node_modules/vite/bin/vite.js build
  node --import @oxc-node/core/register scripts/render-boot-shell.ts
  ```
- Server：镜像 `raft-selfhost-server:da842d09`（源码 = da842d09），容器 entrypoint 先执行
  `node deploy/server-overlays/srv-91-84-83-rules-typing-preview.cjs`（校验上面的 SHA）再监听；不要在生产用未校验副本。

## 数据/迁移
- 无 DDL 迁移；Postgres 未改；RisingWave 源图由 `RISINGWAVE_BOOTSTRAP_ARTIFACTS` 重建，不在本分支内。

## 回退（不可变 ID）
发布前在宿主机记录（本仓库的构建机无宿主 Docker 权限，需有主机权限的人执行一次并把输出回执贴到 PR）：
```sh
docker inspect -f '{{.Image}}' raft-selfhost-stack-dmzqha-web-1
docker inspect -f '{{.Image}}' raft-selfhost-stack-dmzqha-server-1
docker images --digests | grep raft-selfhost-server
```
回退步骤：恢复 compose 备份 → `up -d --no-deps --force-recreate web`/`server` → 探针。旧 `:latest` 镜像保留。

## 验收
- 发布探针：页面、`version.json`、API 401、同源 `/api` 200。
- 功能验收：Raft 任务 #55/#91/#50/#83 的 Judith/Noah 记录；#91 真实会话待验。
