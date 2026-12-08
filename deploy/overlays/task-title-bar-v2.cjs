// Task dialog bar: the task title is the top line; ref stays beside it.
const fs=require('node:fs'),path=require('node:path');
const EDITS=[
 [
  "components/task/TaskConversationDialog.tsx",
  "  const label = formatMessage({ id: \"task.modal.taskWithNumber\" }, { taskNumber: task.taskNumber });",
  "  const label = task.title;"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join('packages','web','src',rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(b && s.includes(b) && !s.includes(a))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous');
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('task title bar applied');
