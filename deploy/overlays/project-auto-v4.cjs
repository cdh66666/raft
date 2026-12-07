// #46: model-consumption server tasks classify into Raft workspace.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/controlCenter/TaskProjectsView.tsx",
  "  [/中控台|任务图板|额度|动态|Raft|项目入口|项目页|自动归入|交付清单|服务器|发送不等|上传照片|上传慢/i, \"Raft 工作区\"],",
  "  [/中控台|任务图板|额度|动态|Raft|项目入口|项目页|自动归入|交付清单|服务器|发送不等|上传照片|上传慢|模型消耗/i, \"Raft 工作区\"],"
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
console.log('project keyword model consumption applied');
