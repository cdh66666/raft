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

## 2. 隔离冒烟与授权队列尚未在同一临时环境串通

- 现状：`iso_smoke.py` 的回执格式已对齐并在真实临时栈跑通（pass，probe exit 0，health 200，auth 401）；
  授权队列的并发/失败态/撤销已在 Oscar 的本地 PostgreSQL 兼容测试库通过。
- 未完成：两者在**同一临时环境**里串起来（队列执行一次真实冒烟，且不接正式发布入口）。
- 处置：串通前不接正式站、不切发布入口。解除条件：Oscar 给出串联回执并复核。
