# 现网基线候选（raft-20261208-201056）

## 输入
- 上游源码：`botiverse/raft-source@da842d0911a58cd58ab7653d394b6f3fc12f6488`（v1.33.1）。
- 本分支的父提交即该上游提交（基线分支 `baseline/da842d09`）。
- Web 源码：按构建顺序展开的 overlay（gzip×8 → URL×36 → 累积尾槽 `preview-chip-v2`），已作为本分支源码，不在构建时再打补丁。
- Server：镜像 `raft-selfhost-server:da842d09`，启动时应用 `deploy/server-overlays/srv-91-84-83-rules-typing-preview.cjs`（SHA-256 `ee5dc565…`，见 `sha256sum` 输出；内含 srv-51a、#91 typing、#84 两阶段、#83 v2、工作室硬规则、activity→typing 桥接、消息预览接口）。

## 构建
- Web：`pnpm install --frozen-lockfile && pnpm --filter @botiverse/raft-web run build`，环境变量：
  `VITE_API_URL=https://raft-api.donghao.diy Raft release id=raft-20261208-201056`。
- Server：Docker 镜像 `raft-selfhost-server:da842d09`（da842d09 源码构建），启动 entrypoint 应用上述 overlay 后再监听。

## 数据/迁移
- 无 DDL 迁移；Postgres 未改；RisingWave 源图由 `RISINGWAVE_BOOTSTRAP_ARTIFACTS` 重建，不在本分支内。

## 回退制品
- compose 备份：`work/quota-layout/backups/`（每次发布前快照）。
- Server 旧镜像 `raft-selfhost-server:latest` 保留。
- Web 旧 release id 与镜像层可用；发布失败 3 次自动回滚。

## 验收
- 发布探针：页面、`version.json`、API 401、同源 `/api` 200。
- 功能验收：Raft 任务 #55/#91/#50/#83 的 Judith/Noah 记录。
