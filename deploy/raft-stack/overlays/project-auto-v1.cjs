// Project auto-classification + stage/time estimate (#46).
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "        {record.conflicts.size > 0 && <span>归属记录待核对</span>}\n",
  "        {record.conflicts.size > 0 && <span>归属记录待核对</span>}\n        {(() => { const m = /<!-- raft-auto:(编号|关键词) -->/.exec(task.description ?? \"\"); return m ? <span>自动：{m[1]}</span> : null; })()}\n"
 ],
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "  const phases = new Map<string, number>();\n  for (const row of open) {\n    const phase = row.record.phase || \"待确认\";\n    phases.set(phase, (phases.get(phase) ?? 0) + 1);\n  }\n  const phase = [...phases].sort((a, b) => b[1] - a[1])[0]?.[0] ?? \"待确认\";\n",
  "  const active = open.some(row => /active|progress/i.test(row.task.status || \"\"));\n  const review = !active && open.some(row => row.task.status === \"in_review\");\n  const phase = open.length === 0 ? \"已完成\" : active ? \"进行中\" : review ? \"待验收\" : \"待推进\";\n"
 ],
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "  return { phase, owner, open: open.length, total: rows.length };\n",
  "  const startMs = Math.min(...rows.map(row => Date.parse(row.task.createdAt)).filter(Number.isFinite));\n  const lastMs = Math.max(...rows.map(row => Date.parse(row.task.completedAt || row.task.activityAt || row.task.lastActivityAt || row.task.updatedAt || row.task.createdAt)).filter(Number.isFinite));\n  const fmt = (ms: number) => Number.isFinite(ms) ? new Date(ms).toLocaleString(\"zh-CN\", { month: \"2-digit\", day: \"2-digit\", hour: \"2-digit\", minute: \"2-digit\", hourCycle: \"h23\" }) : \"\";\n  const days = Number.isFinite(startMs) && Number.isFinite(lastMs) ? Math.max(1, Math.ceil((lastMs - startMs) / 86_400_000)) : null;\n  return { phase, owner, open: open.length, total: rows.length, last: fmt(lastMs), days };\n}\n\nconst AUTO_KEYWORDS: [RegExp, string][] = [\n  [/R7i|无人机|电调|桨|DroneBench/i, \"R7i 无人机\"],\n  [/小鸭子|起身|关节对中|关节/i, \"小鸭子机器人\"],\n  [/磁悬浮|MagLev|R3 底座/i, \"磁悬浮实验台\"],\n  [/中控台|任务图板|额度|动态|Raft|项目入口/i, \"Raft 工作区\"],\n  [/课程|讲义|碰碰车|游隼|小黄鸭|教学/i, \"课程与教学\"],\n  [/官网|donghao\\.diy|留言数据库/i, \"工作室官网\"],\n  [/黑窗|共享盘|MCP|电脑环境|Windows/i, \"工作电脑与环境\"],\n  [/学生项目|风帽|美甲|手机锁盒/i, \"学生项目\"],\n];\nfunction classify(task: ProjectRow[\"task\"]): { name: string; source: string } | null {\n  const byNumber = PROJECT_CATALOG.get(task.taskNumber);\n  if (byNumber) return { name: byNumber, source: \"编号\" };\n  const text = `${task.title} ${task.description ?? \"\"}`;\n  const hit = AUTO_KEYWORDS.find(([pattern]) => pattern.test(text));\n  return hit ? { name: hit[1], source: \"关键词\" } : null;\n"
 ],
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "  const mapped = useMemo(() => items.map(item => {\n    const name = PROJECT_CATALOG.get(item.task.taskNumber);\n    if (!name) return item;\n",
  "  const mapped = useMemo(() => items.map(item => {\n"
 ],
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "    const description = withProjectFields(item.task.description ?? \"\", { project: name, phase: fields.phase, goal: fields.goal });\n",
  "    if (fields.project) return item;\n    const auto = classify(item.task);\n    if (!auto) return item;\n    const base = withProjectFields(item.task.description ?? \"\", { project: auto.name, phase: fields.phase, goal: fields.goal });\n    const description = `${base}\n<!-- raft-auto:${auto.source} -->`;\n"
 ],
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "          <span><b>进度</b>{brief.open === 0 ? \"全部完成\" : `${brief.open} 项未完成 · 共 ${brief.total} 项`}</span>\n",
  "          <span><b>进度</b>{brief.open === 0 ? \"全部完成\" : `${brief.open} 项未完成 · 共 ${brief.total} 项`}</span>\n          {brief.days !== null && <span><b>时间</b>持续 {brief.days} 天 · 最后互动 {brief.last}</span>}\n"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(b && s.includes(b) && !s.includes(a))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous in '+rel+': '+a.slice(0,70));
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('project auto-classification applied');
