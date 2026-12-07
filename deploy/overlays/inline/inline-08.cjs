const fs=require("node:fs");
const p="packages/web/src/components/layout/artifactViewerAddress.ts";
let s=fs.readFileSync(p,"utf8").split("\r\n").join("\n");
const a=`    if (!asked) {
      if (here) store.close();
      return;
    }
    const place = addressPlaceOf(entry, places);`;
const b=`    if (!asked) {
      return;
    }
    if (open && open.conversationId !== null && open.conversationId === places.conversationId && open.id === asked.id) return;
    const place = addressPlaceOf(entry, places);`;
if(s.split(a).length-1!==1)throw new Error("artifactViewerAddress anchor mismatch");
s=s.replace(a,b);
fs.writeFileSync(p,s);
console.log("keep-artifact-open v3 (never auto-close on nav/source-thread) applied");
