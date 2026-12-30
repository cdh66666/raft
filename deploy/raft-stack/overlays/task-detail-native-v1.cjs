// Task dialog: native head (title, source, properties, history) first; originals after.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/TaskConversationDialog.tsx",
  "    <Suspense fallback={null}>\n      <TaskOriginalMessages task={task} instructionOnly/>\n      <details className=\"cc-native-task-facts\"><summary>任务信息</summary><TaskModalHead task={task} propertyRows={propertyRows} divider={divider} onOpenProfile={onOpenProfile} /></details>\n    </Suspense>",
  "    <Suspense fallback={null}>\n      <TaskModalHead task={task} propertyRows={propertyRows} divider={divider} onOpenProfile={onOpenProfile} />\n      <TaskOriginalMessages task={task} instructionOnly/>\n    </Suspense>"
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
console.log('task detail native head applied');
