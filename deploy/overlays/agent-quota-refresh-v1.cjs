// Quota page v8.2: on-demand refresh for missing/stale readings, dedupe, source/time/error, strict account binding.
// Run after the cumulative control-center overlay (agentQuotaView.ts from v8.1.1).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const file = path.join('packages/web/src/agentQuotaView.ts');
const BEFORE = '9119fb0d169e2c8554b6fa70f63205f03e4caf6a59d6d2c27e61d504d86f37f1';
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const edits = [];
const add = (a, b) => edits.push([a, b]);
const done = edits.length && edits.every(([, b]) => s.includes(b));
if (!done && sha(s) !== BEFORE) throw new Error('Incompatible agentQuotaView.ts: ' + sha(s));

// 1. api helper that keeps the HTTP status.
add(
`const api=async(p,b)=>{const t=localStorage.getItem("slock_access_token"),h={};if(t)h.Authorization="Bearer "+t;if(S.id)h["X-Server-Id"]=S.id;if(b)h["Content-Type"]="application/json";const r=await fetch(API+p,b?{method:"POST",headers:h,body:JSON.stringify(b)}:{headers:h});return r.ok?r.json():null;};`,
`const api=async(p,b)=>{const t=localStorage.getItem("slock_access_token"),h={};if(t)h.Authorization="Bearer "+t;if(S.id)h["X-Server-Id"]=S.id;if(b)h["Content-Type"]="application/json";const r=await fetch(API+p,b?{method:"POST",headers:h,body:JSON.stringify(b)}:{headers:h});return r.ok?r.json():null;};
const apiRaw=async(p,b)=>{const t=localStorage.getItem("slock_access_token"),h={};if(t)h.Authorization="Bearer "+t;if(S.id)h["X-Server-Id"]=S.id;if(b)h["Content-Type"]="application/json";try{const r=await fetch(API+p,b?{method:"POST",headers:h,body:JSON.stringify(b)}:{headers:h});let d=null;try{d=await r.json();}catch{}return{status:r.status,data:d};}catch{return{status:0,data:null};}};`
);

// 2. First read uses cache; stale/missing entries are refreshed on demand, deduped, with errors kept.
add(
`await Promise.all(S.ms.flatMap(m=>[...new Set((m.runtimes||[]).map(RP).filter(Boolean))].map(pr=>{const k=m.id+":"+pr,u=\`/servers/\${S.id}/machines/\${m.id}/runtime-account-usage/\${pr}\`;return!f&&S.us.has(k)?0:(f&&m.status==="online"?api(u+"/refresh",{reason:"manual"}).then(d=>d?.snapshot?{state:"fresh",snapshot:d.snapshot}:api(u)):api(u)).then(d=>d&&S.us.set(k,d)).catch(()=>{});})));`,
`const keys=S.ms.flatMap(m=>[...new Set((m.runtimes||[]).map(RP).filter(Boolean))].map(pr=>({m,pr,k:m.id+":"+pr,u:\`/servers/\${S.id}/machines/\${m.id}/runtime-account-usage/\${pr}\`})));
S.u??=new Map();for(const x of keys)S.u.set(x.k,x.u);
await Promise.all(keys.map(async({m,k,u})=>{if(!f&&S.us.has(k))return;if(f&&m.status==="online"){await doRefresh(k,u);return;}const d=await apiRaw(u);if(d.status&&d.data)S.us.set(k,d.data);else S.us.set(k,{state:"error",snapshot:S.us.get(k)?.snapshot??null,err:d.status?"读取失败（HTTP "+d.status+"）":"网络错误",at:Date.now()});}));
autoRefreshMissing(keys);`
);

// 3. Refresh helpers (declared before load uses them via hoisting).
add(
`const load=async f=>{`,
`const inFlight=new Map();
async function doRefresh(k,u){
  if(inFlight.has(k))return inFlight.get(k);
  const prev=S.us.get(k);
  const p=(async()=>{
    const {status,data}=await apiRaw(u+"/refresh",{reason:"manual"});
    const at=Date.now();
    if(status===200&&data?.state==="fresh"&&data.snapshot){S.us.set(k,{state:"fresh",snapshot:data.snapshot,at,src:"实时"});return true;}
    const err=data?.state==="timeout"?"电脑未在时限内返回":data?.state==="computer_offline"?"电脑离线":data?.state==="cooldown"?"刷新冷却中（2 分钟内已查过）":data?.state==="unsupported"?"该电脑不支持读取额度":status===403?"无权限读取（需要 editMachines 或挂机人）":status?"刷新失败（HTTP "+status+"）":"网络错误";
    S.us.set(k,{...(prev||{}),state:prev?.snapshot?"stale":"missing",snapshot:prev?.snapshot??null,err,at});
    return false;
  })().catch(()=>{S.us.set(k,{...(prev||{}),state:"missing",snapshot:prev?.snapshot??null,err:"网络错误",at:Date.now()});return false;}).finally(()=>{inFlight.delete(k);ren();});
  inFlight.set(k,p);return p;
}
function autoRefreshMissing(keys){
  const now=Date.now();
  for(const {m,k,u} of keys){
    if(m.status!=="online")continue;
    const r=S.us.get(k),sn=r?.snapshot;
    const need=!sn||r?.state==="stale"||r?.state==="missing"||r?.state==="error"||r?.state==="timeout";
    if(!need||(r?.at&&now-r.at<60000))continue;
    if((S.rf??=new Set()).has(k))continue;
    S.rf.add(k);doRefresh(k,u).finally(()=>S.rf.delete(k));
  }
}
const load=async f=>{`
);

// 4. Strict account binding: no accounts[0] fallback.
add(
`const exact=sn.accounts.find(x=>x.agentIds?.includes(a.id)),ac=exact||sn.accounts.find(x=>x.agentIds===undefined)||sn.accounts[0],pk=\`\${a.machineId}:\${pr}:\${ac.accountKey||0}\`;`,
`const exact=sn.accounts.find(x=>x.agentIds?.includes(a.id)),legacy=!exact&&sn.accounts.length===1&&sn.accounts[0].agentIds===undefined?sn.accounts[0]:undefined,ac=exact||legacy;
if(!ac)return mk(off?"off":"no",null,RN[pr]||pr,"未绑定账号",\`\${a.machineId}:\${pr}:unbound\`,0,0,"",0,{err:"未绑定账号"});
const pk=\`\${a.machineId}:\${pr}:\${ac.accountKey||0}\`;`
);

// 5. mk carries refresh source/time/error.
add(
`const res=S.us.get(a.machineId+":"+pr),sn=res?.snapshot;if(!sn?.accounts?.length)return mk(off?"off":"no",null,RN[pr]||pr,off?"离线":"未上报",a.machineId+":"+pr);`,
`const res=S.us.get(a.machineId+":"+pr),sn=res?.snapshot;if(!sn?.accounts?.length)return mk(off?"off":"no",null,RN[pr]||pr,off?"离线":"未上报",a.machineId+":"+pr,0,0,"",0,res);`
);
add(
`mk=(sv,rem,bk,rst,pk,lim=0,ra=0,sub="",ind=0)=>({off,sv,rem,lim,ra,bk,rst,sub,pk,m,rt,ind});`,
`mk=(sv,rem,bk,rst,pk,lim=0,ra=0,sub="",ind=0,res)=>({off,sv,rem,lim,ra,bk,rst,sub,pk,m,rt,ind,src:res?.src||"",at:res?.at||0,err:res?.err||""});`
);
add(
`return mk(off?"off":"no",null,"无内置配额",off?"离线":"未上报",a.id);`,
`return mk(off?"off":"no",null,"无内置配额",off?"离线":"未上报",a.id);`
);
add(
`if(ac.health==="reauth_required")return mk("crit",null,"账号鉴权","需重新登录",pk,0,1,"",isInd);`,
`if(ac.health==="reauth_required")return mk("crit",null,"账号鉴权","需重新登录",pk,0,1,"",isInd,res);`
);
add(
`if(!sd.length){const rl=ac.health==="rate_limited";return mk(rl?"crit":off?"off":"no",rl?0:null,bk,off?"离线":"未上报",pk+":"+bk,rl,0,"",isInd);}`,
`if(!sd.length){const rl=ac.health==="rate_limited";return mk(rl?"crit":off?"off":"no",rl?0:null,bk,off?"离线":"未上报",pk+":"+bk,rl,0,"",isInd,res);}`
);
add(
`return mk(sv,top.rem,lb(top.w),off?"离线缓存":cr?"按量抵扣":fR(top.w.resetsAt)||(res.state==="stale"?"缓存":"正常"),pk+":"+lb(top.w),top.lim&&!cr,0,sec?\`\${lb(sec.w)} 剩余 \${sec.rem}%\`:"",isInd);`,
`return mk(sv,top.rem,lb(top.w),off?"离线缓存":cr?"按量抵扣":fR(top.w.resetsAt)||(res.state==="stale"?"缓存":"正常"),pk+":"+lb(top.w),top.lim&&!cr,0,sec?\`\${lb(sec.w)} 剩余 \${sec.rem}%\`:"",isInd,res);`
);

// 6. Show source/time/error on each row.
add(
`const fmtVal=(x,sh)=>x.ra?"鉴权失效":x.lim?(sh?"共享池 0%·触限":"0%·触限"):x.rem!==null?(sh?\`共享池剩余 \${x.rem}%\`:\`剩余 \${x.rem}%\`):"未上报";`,
`const fmtVal=(x,sh)=>x.ra?"鉴权失效":x.lim?(sh?"共享池 0%·触限":"0%·触限"):x.rem!==null?(sh?\`共享池剩余 \${x.rem}%\`:\`剩余 \${x.rem}%\`):"未上报";
const noteOf=x=>x.err?(x.err==="未绑定账号"?"未绑定账号":\`失败：\${x.err}\`):x.at?\`\${x.src||"缓存"} \${new Date(x.at).toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"})}\`:"";`
);
add(
`<span class="ar-md">\${E(sm(a.model))}</span></div><span class="ar-val \${mq.sv}">\${vTxt}</span>`,
`<span class="ar-md">\${E(sm(a.model))}\${noteOf(mq)?\` · \${E(noteOf(mq))}\`:""}</span></div><span class="ar-val \${mq.sv}">\${vTxt}</span>\${(mq.rem===null||mq.err)?\`<button class="q" data-q="\${E(a.machineId+":"+mq.rt)}" style="margin-left:6px;font-size:11px;padding:2px 6px">查询</button>\`:""}`
);
add(
`<span class="ar-md">\${E(sm(a.model))} · \${E(x.bk)}</span></div><span class="ar-val \${x.sv}">\${vTxt}</span>`,
`<span class="ar-md">\${E(sm(a.model))} · \${E(x.bk)}\${noteOf(x)?\` · \${E(noteOf(x))}\`:""}</span></div><span class="ar-val \${x.sv}">\${vTxt}</span>\${(x.rem===null||x.err)?\`<button class="q" data-q="\${E(a.machineId+":"+x.rt)}" style="margin-left:6px;font-size:11px;padding:2px 6px">查询</button>\`:""}`
);
add(
`else if(d?.r)void load(1);`,
`else if(d?.r)void load(1);else if(d?.q){const u=S.u?.get(d.q);if(u)void doRefresh(d.q,u);}`
);
add(
`else if(d?.e)S.ex.has(d.e)?S.ex.delete(d.e):S.ex.add(d.e);else return;ren();};}`,
`else if(d?.e)S.ex.has(d.e)?S.ex.delete(d.e):S.ex.add(d.e);else if(d?.q){const u=S.u?.get(d.q);if(u)void doRefresh(d.q,u);return;}else return;ren();};}`
);

// 7. Summary shows query failures.
add(
`\${critP?\`<span class="al">· \${critP} 告急</span>\`:""}`,
`\${critP?\`<span class="al">· \${critP} 告急</span>\`:""}\${errN?\`<span class="al">· \${errN} 个查询失败</span>\`:""}`
);
add(
`const critP=pools.filter(p=>p.q.sv==="crit").length;`,
`const critP=pools.filter(p=>p.q.sv==="crit").length,errN=rows.filter(r=>r.q.err).length;`
);

for (const [a, b] of edits) {
  if (s.includes(b)) continue;
  if (s.split(a).length !== 2) throw new Error('anchor missing/ambiguous: ' + a.slice(0, 70));
  s = s.replace(a, () => b);
}
fs.writeFileSync(file, s);
console.log('quota refresh patch applied');
