// Hide all task control center entries/UI; native tasks, projects, activity and cards stay.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/controlCenter/CenterWorkspaceSlot.tsx",
  "export function CenterHeaderTrigger({testId='open-center-in-chat'}:{testId?:string}){return <Tooltip content=\"返回中控台\"><button className=\"cc-header-trigger\" type=\"button\" aria-label=\"打开任务中控台\" data-testid={testId} onClick={()=>window.dispatchEvent(new Event(OPEN_CENTER_EVENT))}><LayoutGrid size={16} aria-hidden=\"true\"/>中控台</button></Tooltip>;}",
  "export function CenterHeaderTrigger(_props:{testId?:string}){return null;}"
 ],
 [
  "components/task/controlCenter/CenterWorkspaceSlot.tsx",
  "export function CenterNavigationEntry({mobile=false}:{mobile?:boolean}){",
  "export function CenterNavigationEntry(_props:{mobile?:boolean}){return null;}\nfunction CenterNavigationEntryUnused({mobile=false}:{mobile?:boolean}){"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(b && s.includes(b) && !s.includes(a))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous in '+rel);
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('center hidden');
