# 候选基线已知阻断（不修，只记录）

记录人：Simon · 2026-12-09

## 1. 服务端全量类型检查在 `actionCardsService.ts` 报错（基线既有）

- 文件：`packages/server/src/services/actionCardsService.ts`
- 现象：对固定基线跑服务端全量 `tsc --noEmit`，报错集中在该文件的「选择/照片」类型分支。
- 归因：该文件在候选分支 `53a930c` 与基线 `origin/baseline/da842d09` 之间**逐字节未改动**
  （`git diff --stat origin/baseline/da842d09..53a930c -- packages/server/src/services/actionCardsService.ts`
  输出为空），因此不是 #103 或候选提交引入的回归。
- 处置：**不为了让检查变绿去改它**。它阻断「完整基线通过」的表述，但不影响
  「固定镜像 + 补丁的隔离启动冒烟通过」这一已签字结论。
- 解除条件：单独开任务，在基线上定位该文件的选择/照片类型分支并修复，修复后重跑全量类型检查。

## 2. 隔离冒烟与授权队列串联 —— 已解除（2026-12-09 01:08–01:11 北京）

- 执行：把 Oscar 的候选包（14 个文件）应用到干净检出的固定基线 `b4cf2d44`（独立 worktree，
  `corepack pnpm install --frozen-lockfile`），在 `packages/server` 以
  `RAFT_TEST_PGLITE_TEMPLATE=off`、`RAFT_EXECUTION_TEST_ISO=<iso_smoke.py 绝对路径>` 运行
  `vitest run --config vitest.execution-grants.config.ts -t "registered worker runs one real isolated smoke"`。
- 结果：**测试通过，退出码 0**（1 passed / 1 skipped，198s）。
  - 同一授权并发排三次只生成一条队列项，两个 Worker 同时取只执行一次；
  - 真实包装器被 Worker 以 `python -I -c runpy` 调用，**临时栈只创建 1 次**；
  - 探针容器 `Exited (0)`，`HEALTH=200`、`AUTH_ME=401`、`PROBE_OK`；
  - 未登记版本 `deadbeef` 以退出码 3 进入失败态，之后不再被领取；
  - 清理：`compose.one` 404，无残留候选容器（含 one-off）。
- 边界：仍是临时栈 + PGlite 测试库，不接正式站、不切发布入口；执行器凭据留在执行环境。
