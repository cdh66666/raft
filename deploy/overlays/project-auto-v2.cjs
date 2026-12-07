// #46 classifier: a task that only discusses another project is not hard-merged by keyword.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "  const text = `${task.title} ${task.description ?? \"\"}`;\n  const hit = AUTO_KEYWORDS.find(([pattern]) => pattern.test(text));",
  "  const text = `${task.title} ${task.description ?? \"\"}`;\n  if (/(举例|比如|参考|讨论|不是本项目|与本项目无关|另一个项目)/u.test(text)) return null;\n  const hit = AUTO_KEYWORDS.find(([pattern]) => pattern.test(text));"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(b && s.includes(b) && !s.includes(a))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous');
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('project classifier guard applied');
