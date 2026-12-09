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

## 隔离构建回执（2026-12-08）
- 干净检出：`git clone --depth 1 --branch candidate/live-20261208`，HEAD `82aa254fb25d6b24684b63e33f897b62c9ba2614`。
- 依赖：**复用**同一 lockfile 已安装的 node_modules（未在克隆内重跑 `pnpm install`；lockfile 与 da842d09 一致）。若要完全冷装，执行 `pnpm install --frozen-lockfile` 后重复同样命令。
- Web 构建：命令与环境见上（release id `raft-20261208-201056`，`VITE_COMMIT_SHA=82aa254f…`），`vite build` + `render-boot-shell` 均成功。
- 产物：`dist/version.json` = `raft-20261208-201056`；dist zip 8,210,655 字节，SHA-256 `f60968895c555d957d3a00badd4480c78646cc68c973e3903f7c514e89fcbf9a`。
- Server overlay：在**干净 da842d09** 副本上两轮幂等（applied 1→0）验证通过；其目标是 `raft-selfhost-server:da842d09` 镜像源码，不是已展开 Web 补丁的候选树（该树 shared 已含 Web 侧 `statusText` 类型，仅供 Web 构建）。
- 宿主 digest：待有 Docker 权限的人按上面的三条命令执行后回填到 PR。

## 冷装与固定镜像标识（2026-12-08 补）
- 冷装：干净克隆根执行 `pnpm install --frozen-lockfile` 成功（pnpm 12.15.0，1m03s，store 复用），随后用这份独立 node_modules 重新构建 Web：`version.json=raft-20261208-201056`，dist zip 8,212,018 字节，SHA-256 `7376e6675fd1c704c94e1956d3409f6cfb881a6e1a336681993cb42398f0250a`（与复用依赖的构建仅时间戳不同）。
- 当前运行镜像（宿主导出，Cindy）：
  - web candidate：`sha256:5043e5dee90bb798f6e4b704b3b95d5c2e653f28bcb29ab88519e97dd44620ef`
  - server candidate：`sha256:b8cb852d76fe9f96161c157946aa05a8855480e8cd2a342f1d40a6c91e58d4ca`
- Web 回退演练（真实执行）：`201056 → 195659`（4 次探针通过）→ 恢复 `201056`（4 次探针通过）；现网仍 `201056`。回退输入为发布前 compose 备份 `backups/raft-stack-guard-1796731890.yml`（目标 195659），恢复输入 `compose-preview2.yml`。
- 上一版镜像的不可变 ID 需在演练窗口于宿主读取（可选两种）：演练前记录当前 web/server 的 `.Image`；或演练中在新容器启动后读取。`deploy_safe` 的回退是「compose 备份 + 重建」，因此上一版必须有固定输入（compose 文件或镜像 tag），不能依赖可变的 `:latest`。
- 后端隔离启动：本构建机无宿主 Docker，未执行；容器启动验证在生产部署中由探针与失败自动回滚覆盖，或由有宿主权限的人在隔离环境执行同一镜像 + overlay。
