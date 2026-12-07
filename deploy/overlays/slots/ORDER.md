# 031145 之后的最后一槽

`overlays/MANIFEST.json` 里的最后一槽是 `task77e.cjs`。031145 之后每次发布都是整行替换这一个槽：新文件包含前一个槽的全部内容，再追加这次的改动。所以构建时只用下面的最后一个，前面的留着是为了能回到任意一版。

顺序（每个替换前一个）：

```
task77e（031145 清单里的）
→ task77f → task77g → task77h → task77i
→ task77l → task77m → task77n → task77o → task77p
→ task77q → task77r
→ task88 → task92 → task94 → task95 → task96 → task97
→ task98 → task99 → task100 → task101 → task102
→ task103 → task104 → task105
```

没有 task77j 和 task77k，线上没用过这两槽。

每个文件的 SHA-256 和字节数在收到时逐个核对过，25 个全部一致。当前线上是 task104（raft-20261207-180829），task105 当时正在部署。

compose 里相对 031145 只变两处：`VITE_FRONTEND_RELEASE_ID` 每次发布改一次；原来 task77e 的那条 RUN 整行换成当前最后一槽。其余 overlay 行不变。密钥不在这些文件里。
