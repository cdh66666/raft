// #75: drop the pinned "最初来源" disclosure from task details; the source
// message still reads as a normal row and the Source entry stays.
const fs = require('node:fs');
const p = 'packages/web/src/components/task/controlCenter/TaskOriginalMessages.tsx';
let s = fs.readFileSync(p, 'utf8').split('\r\n').join('\n');
const before = "{current.rows.map(m=><OriginalRow key={m.id} message={m} source={m.id===sourceId} scope={key}/>)}";
const after = "{current.rows.map(m=><OriginalRow key={m.id} message={m} source={false} scope={key}/>)}";
if (!s.includes(after)) {
  if (s.split(before).length !== 2) throw new Error('originals source anchor missing');
  s = s.replace(before, () => after);
  fs.writeFileSync(p, s);
}
console.log('originals source row flattened');
