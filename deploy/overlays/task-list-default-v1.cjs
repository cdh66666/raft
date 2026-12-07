// Tasks page: list is the default on desktop too.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/TasksPanel.tsx",
  "    return isMobile ? \"list\" : \"board\";",
  "    return \"list\";"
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
console.log('task default list applied');
