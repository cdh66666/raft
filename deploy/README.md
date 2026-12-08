# 自建站部署材料

这一目录让换一台服务器也能按现网的方式重建，不用再从某个人的电脑上找补丁。

## 这份对齐的是哪一版

- 线上版本：`raft-20261207-031145`。
- 源码基线：上游 `botiverse/raft-source` 的 `da842d0911a58cd58ab7653d394b6f3fc12f6488`。构建上下文写在 `docker-compose.redacted.yml` 的 web 服务里，指向这一个提交。
- 补丁：9 个内联（`overlays/inline/`）加 37 个远端（`overlays/*.cjs`），共 46 个。每个文件的 SHA-256 在 `overlays/MANIFEST.json`，入仓前逐个核过，全部一致。

## 目录

- `docker-compose.redacted.yml`：现网 compose。密码、密钥、令牌都换成了占位符，真值只放 Dokploy 的环境变量。
- `overlays/inline/`：原 compose 里内联（base64/gzip）的 9 个补丁，已展开成文件。
- `overlays/*.cjs`：37 个远端补丁。
- `overlays/MANIFEST.json`：文件名、SHA-256、叠放顺序。

## 叠放顺序

先叠内联补丁 `inline-00.cjs` 到 `inline-08.cjs`，再按 `MANIFEST.json` 里 `remote_overlays` 的顺序叠远端补丁，最后跑：

```
pnpm --filter @botiverse/raft-web run build
```

顺序不能换。后一个补丁会改前一个改过的文件，换顺序会丢功能。

## 换服务器时要改的地方

compose 里的域名是现在这台的：`raft.donghao.diy`、`raft-api.donghao.diy`、`raft-cdn.donghao.diy`、`donghao.si`，以及 `sslip.io` 上的对象存储和临时入口。换服务器要把这些改成新的域名，并在 Dokploy 里填好下面这些变量，不要写回文件：

- `JWT_SECRET`、`SLOCK_PROVIDER_CREDENTIAL_KEY`、`SLOCK_MCP_CREDENTIAL_KEY`
- `RAFT_OBJECT_STORAGE_ACCESS_KEY`、`RAFT_OBJECT_STORAGE_SECRET_KEY`
- `ARTIFACTS_CHECK_TOKEN`、`ARTIFACTS_WORKER_TOKEN`、`ARTIFACTS_RAFT_TOKEN`、`ARTIFACTS_PORTHOLE_SECRET`
- `VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`
- `DISPATCHER_RO_PASSWORD`
- 数据库口令：文件里写的是 `REDACTED_DB_PASSWORD`，部署前替换成 Dokploy 里的真值

## 这份不能直接发布

- 现网从 `031145` 之后又发过几次（任务来源、任务列表分组、风扇动画）。这份是那一刻核对过的快照，不是最新的线上。
- 仓库主分支是上游 `8a89bcc6` 的快照，没有 `.github/workflows`：现有令牌没有 workflow 权限，带工作流的推送会被拒。发布触发仍在服务器上，不在 GitHub Actions 里。
- 发布前先用现网的发布脚本做一次可回滚的发布，探活通过再切。不要拿这份直接覆盖正在跑的站点。
