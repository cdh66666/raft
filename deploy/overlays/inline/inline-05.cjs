// 自建服：任务详情里点“来源”，直接打开来源消息的线程（星猫要求，不用先跳到消息再点一次）。
const fs = require("node:fs");
const path = "packages/web/src/components/task/TaskConversationDialog.tsx";
let s = fs.readFileSync(path, "utf8").split("\r\n").join("\n");
const before = `    if (task.channelType === "dm") nav.toDmMessage(task.channelId, sourceId);
    else nav.toMessage(task.channelId, sourceId);`;
const after = `    nav.toThreadMessage(task.channelId, sourceId, sourceId, task.channelType === "dm" ? "dm" : "channel");`;
const n = s.split(before).length - 1;
if (n !== 1) throw new Error("task-source-thread: expected 1 match, got " + n);
s = s.replace(before, () => after);
fs.writeFileSync(path, s);
console.log("task-source-thread overlay applied");
