// Quota page v8.3: client capabilities, per-agent account binding, explicit reasons, no empty bars, single column.
// Applies after agent-quota-refresh-v1.cjs (v8.2.1).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const file=path.join('packages/web/src/agentQuotaView.ts');
const BEFORE="5ba91c690a26d69bb29fe167363039e6bbe061e843ab6fbbc4972ced0b04e2bc";
let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const EDITS=[
 [
  "const sm=s=>String(s||\"默认\").replace(/^[^/]+\\//,\"\");\nconst api=async(p,b)=>{const t=localStorage.getItem(\"slock_access_token\"),h={};if(t)h.Authorization=\"Bearer \"+t;if(S.id)h[\"X-Server-Id\"]=S.id;if(b)h[\"Content-Type\"]=\"application/json\";const r=await fetch(API+p,b?{method:\"POST\",headers:h,body:JSON.stringify(b)}:{headers:h});return r.ok?r.json():null;};\nconst apiRaw=async(p,b)=>{const t=localStorage.getItem(\"slock_access_token\"),h={};if(t)h.Authorization=\"Bearer \"+t;if(S.id)h[\"X-Server-Id\"]=S.id;if(b)h[\"Content-Type\"]=\"application/json\";try{const r=await fetch(API+p,b?{method:\"POST\",headers:h,body:JSON.stringify(b)}:{headers:h});let d=null;try{d=await r.json();}catch{}return{status:r.status,data:d};}catch{return{status:0,data:null};}};\n",
  "const sm=s=>String(s||\"默认\").replace(/^[^/]+\\//,\"\").replace(/\\s*·\\s*(?:Claude Code|Codex|Grok|Antigravity|Kimi|Pi|Cursor)\\s*$/i,\"\");\nconst CAP=\"X-Raft-Client-Capabilities\",CAPV=\"runtime-usage-window-scope@2,runtime-usage-account-folders@1,runtime-usage-credits@1,runtime-usage-unsupported-reason@1\";\nconst api=async(p,b)=>{const t=localStorage.getItem(\"slock_access_token\"),h={};h[CAP]=CAPV;if(t)h.Authorization=\"Bearer \"+t;if(S.id)h[\"X-Server-Id\"]=S.id;if(b)h[\"Content-Type\"]=\"application/json\";const r=await fetch(API+p,b?{method:\"POST\",headers:h,body:JSON.stringify(b)}:{headers:h});return r.ok?r.json():null;};\nconst apiRaw=async(p,b)=>{const t=localStorage.getItem(\"slock_access_token\"),h={};h[CAP]=CAPV;if(t)h.Authorization=\"Bearer \"+t;if(S.id)h[\"X-Server-Id\"]=S.id;if(b)h[\"Content-Type\"]=\"application/json\";try{const r=await fetch(API+p,b?{method:\"POST\",headers:h,body:JSON.stringify(b)}:{headers:h});let d=null;try{d=await r.json();}catch{}return{status:r.status,data:d};}catch{return{status:0,data:null};}};\nconst clock=t=>t?new Date(t).toLocaleTimeString(\"zh-CN\",{hour:\"2-digit\",minute:\"2-digit\"}):\"\";\nconst UNSUP={version_unsupported:\"运行时版本太旧，读不到额度\",capability_unavailable:\"该运行时没有提供额度读取\",unsupported_installation:\"这个安装方式不支持读额度\",unsupported_auth_mode:\"这个登录方式不支持读额度\",unsupported_auth_storage:\"凭据存储方式不支持读额度\",auth_configuration_unavailable:\"账号配置不可读\",endpoint_unavailable:\"额度服务不可达\",quota_unavailable:\"该账号是 API Key，提供方不报订阅额度\"};\nconst unsup=r=>UNSUP[r]||\"该账号不支持读取额度\";\n"
 ],
 [
  "const inFlight=new Map();\n",
  "const inFlight=new Map();\nconst colOf=sn=>{const t=sn?.collectedAt?Date.parse(sn.collectedAt):NaN;return Number.isFinite(t)?t:0;};\nconst storeSnapshot=(k,sn,src,at)=>S.us.set(k,{state:\"fresh\",snapshot:sn,at,queriedAt:at,src,collectedAt:colOf(sn)});\n"
 ],
 [
  "    const {status,data}=await apiRaw(u+\"/refresh\",{reason:\"manual\"});\n",
  "    const at0=Date.now();const {status,data}=await apiRaw(u+\"/refresh\",{reason:\"manual\"});\n"
 ],
 [
  "    if(status===200&&data?.state===\"fresh\"&&data.snapshot){S.us.set(k,{state:\"fresh\",snapshot:data.snapshot,at,src:\"实时\"});return true;}\n    const err=data?.state===\"timeout\"?\"电脑未在时限内返回\":data?.state===\"computer_offline\"?\"电脑离线\":data?.state===\"cooldown\"?\"刷新冷却中（2 分钟内已查过）\":data?.state===\"unsupported\"?\"该电脑不支持读取额度\":status===403?\"无权限读取（需要 editMachines 或挂机人）\":status?\"刷新失败（HTTP \"+status+\"）\":\"网络错误\";\n    S.us.set(k,{...(prev||{}),state:prev?.snapshot?\"stale\":\"missing\",snapshot:prev?.snapshot??null,err,at});\n",
  "    if(status===200&&data?.state===\"fresh\"&&data.snapshot){storeSnapshot(k,data.snapshot,\"实时\",at);return true;}\n    if(status===200&&(data?.state===\"requested\"||data?.accepted&&!data?.state)){\n      await new Promise(r=>setTimeout(r,1500));\n      const read=await apiRaw(u);\n      if(read.status===200&&read.data?.snapshot&&(read.data.state===\"fresh\"||read.data.state===\"stale\")){storeSnapshot(k,read.data.snapshot,read.data.state===\"stale\"?\"缓存\":\"实时\",at);return true;}\n    }\n    const err=data?.state===\"timeout\"?\"电脑未在时限内返回\":data?.state===\"computer_offline\"?\"电脑离线\":data?.state===\"cooldown\"?\"刷新冷却中（2 分钟内已查过）\":data?.state===\"unsupported\"?\"该电脑不支持读取额度\":status===401?\"登录已过期，请重新登录\":status===403?\"无权限读取（需要编辑电脑权限或挂机人）\":status?\"刷新失败（HTTP \"+status+\"）\":\"网络错误\";\n    S.us.set(k,{...(prev||{}),state:prev?.snapshot?\"stale\":\"missing\",snapshot:prev?.snapshot??null,err,at,queriedAt:at});\n"
 ],
 [
  "  })().catch(()=>{S.us.set(k,{...(prev||{}),state:\"missing\",snapshot:prev?.snapshot??null,err:\"网络错误\",at:Date.now()});return false;}).finally(()=>{inFlight.delete(k);ren();});\n",
  "  })().catch(()=>{S.us.set(k,{...(prev||{}),state:\"missing\",snapshot:prev?.snapshot??null,err:\"网络错误\",at:Date.now(),queriedAt:Date.now()});return false;}).finally(()=>{inFlight.delete(k);ren();});\n"
 ],
 [
  "await Promise.all(keys.map(async({m,k,u})=>{if(!f&&S.us.has(k))return;if(f&&m.status===\"online\"){await doRefresh(k,u);return;}const d=await apiRaw(u);if(d.status&&d.data)S.us.set(k,d.data);else S.us.set(k,{state:\"error\",snapshot:S.us.get(k)?.snapshot??null,err:d.status?\"读取失败（HTTP \"+d.status+\"）\":\"网络错误\",at:Date.now()});}));\n",
  "await Promise.all(keys.map(async({m,k,u})=>{if(!f&&S.us.has(k))return;if(f&&m.status===\"online\"){await doRefresh(k,u);return;}const d=await apiRaw(u);if(d.status&&d.data?.snapshot){S.us.set(k,{...d.data,src:\"缓存\",at:Date.now(),collectedAt:colOf(d.data.snapshot)});}else if(d.status===200){S.us.set(k,{state:\"missing\",snapshot:null,src:\"缓存\",at:0});}else S.us.set(k,{state:\"error\",snapshot:S.us.get(k)?.snapshot??null,err:d.status===401?\"登录已过期，请重新登录\":d.status===403?\"无权限读取（需要编辑电脑权限或挂机人）\":d.status?\"读取失败（HTTP \"+d.status+\"）\":\"网络错误\",at:Date.now(),queriedAt:Date.now()});}));\n"
 ],
 [
  "const rt=a.runtimeConfig?.runtime||a.runtime||\"\",pr=RP(rt),m=S.ms.find(x=>x.id===a.machineId),off=!!(m&&m.status!==\"online\"),mk=(sv,rem,bk,rst,pk,lim=0,ra=0,sub=\"\",ind=0,res)=>({off,sv,rem,lim,ra,bk,rst,sub,pk,m,rt,ind,src:res?.src||\"\",at:res?.at||0,err:res?.err||\"\"});\nif(!pr)return mk(off?\"off\":\"no\",null,\"无内置配额\",off?\"离线\":\"未上报\",a.id);\nconst res=S.us.get(a.machineId+\":\"+pr),sn=res?.snapshot;if(!sn?.accounts?.length)return mk(off?\"off\":\"no\",null,RN[pr]||pr,off?\"离线\":\"未上报\",a.machineId+\":\"+pr,0,0,\"\",0,res);\nconst exact=sn.accounts.find(x=>x.agentIds?.includes(a.id)),legacy=!exact&&sn.accounts.length===1&&sn.accounts[0].agentIds===undefined?sn.accounts[0]:undefined,ac=exact||legacy;\nif(!ac)return mk(off?\"off\":\"no\",null,RN[pr]||pr,\"未绑定账号\",`${a.machineId}:${pr}:unbound`,0,0,\"\",0,{err:\"未绑定账号\"});\n",
  "const rt=a.runtimeConfig?.runtime||a.runtime||\"\",pr=RP(rt),m=S.ms.find(x=>x.id===a.machineId),off=!!(m&&m.status!==\"online\"),mk=(sv,rem,bk,rst,pk,lim=0,ra=0,sub=\"\",ind=0,res)=>({off,sv,rem,lim,ra,bk,rst,sub,pk,m,rt,ind,src:res?.src||\"\",at:res?.at||0,queriedAt:res?.queriedAt||0,collectedAt:res?.collectedAt||0,err:res?.err||\"\",health:res?.health||\"\",why:res?.why||\"\",unsupportedReason:res?.unsupportedReason||\"\",windowCount:res?.windowCount??null,accountCount:res?.accountCount??0});\nif(!pr)return mk(off?\"off\":\"no\",null,\"无内置配额\",off?\"离线\":\"无内置配额\",a.id,0,0,\"\",0,{why:\"这个运行时没有内置额度\"});\nconst res=S.us.get(a.machineId+\":\"+pr),sn=res?.snapshot;\nif(!sn?.accounts?.length)return mk(off?\"off\":\"no\",null,RN[pr]||pr,off?\"离线\":\"无额度数据\",a.machineId+\":\"+pr,0,0,\"\",0,{...res,why:res?.err||\"尚未读取额度\"});\nconst hasFolders=sn.accounts.some(x=>Array.isArray(x.agentIds));\nconst exact=hasFolders?sn.accounts.find(x=>x.agentIds?.includes(a.id)):undefined;\nconst def=hasFolders?sn.accounts.find(x=>x.agentIds===undefined):(sn.accounts.length===1?sn.accounts[0]:undefined);\nconst ac=exact||def;\nconst base={src:res?.src||\"\",at:res?.at||0,queriedAt:res?.queriedAt||0,collectedAt:res?.collectedAt||colOf(sn),err:res?.err||\"\",accountCount:sn.accounts.length};\nif(!ac)return mk(off?\"off\":\"no\",null,RN[pr]||pr,\"未绑定账号\",`${a.machineId}:${pr}:unbound:${a.id}`,0,0,\"\",0,{...base,err:\"未绑定账号\",why:`快照有 ${sn.accounts.length} 个账号，但没有一个绑定到这个 Agent`});\n"
 ],
 [
  "if(ac.health===\"reauth_required\")return mk(\"crit\",null,\"账号鉴权\",\"需重新登录\",pk,0,1,\"\",isInd,res);\n",
  "const info=extra=>({...base,health:ac.health||\"\",unsupportedReason:ac.unsupportedReason||\"\",windowCount:(ac.windows||[]).length,...extra});\nif(ac.health===\"reauth_required\")return mk(\"crit\",null,\"账号鉴权\",\"需重新登录\",pk,0,1,\"\",isInd,info({why:\"账号登录已失效，需要重新登录\"}));\nif(ac.health===\"unsupported\")return mk(off?\"off\":\"no\",null,RN[pr]||pr,\"无额度数据\",pk,0,0,\"\",isInd,info({why:unsup(ac.unsupportedReason)}));\n"
 ],
 [
  "if(!sd.length){const rl=ac.health===\"rate_limited\";return mk(rl?\"crit\":off?\"off\":\"no\",rl?0:null,bk,off?\"离线\":\"未上报\",pk+\":\"+bk,rl,0,\"\",isInd,res);}\nconst[top,sec]=sd,cr=top.lim&&ac.credits?.available===true,lb=w=>w.scope?.kind===\"models\"?bk:/5\\s*h|session/i.test(w.label)?\"5小时窗口\":/week/i.test(w.label)?\"周额度\":w.label,sv=off?\"off\":(top.lim&&!cr)||top.rem<15?\"crit\":cr||top.rem<=35?\"warn\":\"ok\";\nreturn mk(sv,top.rem,lb(top.w),off?\"离线缓存\":cr?\"按量抵扣\":fR(top.w.resetsAt)||(res.state===\"stale\"?\"缓存\":\"正常\"),pk+\":\"+lb(top.w),top.lim&&!cr,0,sec?`${lb(sec.w)} 剩余 ${sec.rem}%`:\"\",isInd,res);\n",
  "if(!sd.length){const rl=ac.health===\"rate_limited\",tmp=ac.parseErrorCode===\"usage_temporarily_unavailable\";return mk(rl?\"crit\":off?\"off\":\"no\",rl?0:null,bk,off?\"离线\":\"无额度数据\",pk+\":\"+bk,rl,0,\"\",isInd,info({why:rl?\"额度已触限，暂时没有可读窗口\":tmp?\"额度暂时不可读，稍后会自动重试\":\"账号已读，但没有返回额度窗口\"}));}\nconst[top,sec]=sd,cr=top.lim&&ac.credits?.available===true,lb=w=>w.scope?.kind===\"models\"?bk:/5\\s*[-–]?\\s*h|session/i.test(w.label)?\"5小时窗口\":/week/i.test(w.label)?\"周额度\":/month/i.test(w.label)?\"月额度\":w.label,sv=off?\"off\":(top.lim&&!cr)||top.rem<15?\"crit\":cr||top.rem<=35?\"warn\":\"ok\";\nreturn mk(sv,top.rem,lb(top.w),off?\"离线缓存\":cr?\"按量抵扣\":fR(top.w.resetsAt)||(res.state===\"stale\"?\"缓存\":\"正常\"),pk+\":\"+lb(top.w),top.lim&&!cr,0,sec?`${lb(sec.w)} 剩余 ${sec.rem}%`:\"\",isInd,info());\n"
 ],
 [
  "#aq .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:14px;width:100%;align-items:start}\n",
  "#aq .pg{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;width:100%;max-width:1080px;margin-inline:auto;align-items:start}\n"
 ],
 [
  "#aq .ar{display:flex;flex-direction:column;gap:5px;min-width:0;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--s) 55%,transparent);border:1px solid color-mix(in srgb,var(--b) 75%,transparent)}\n",
  "#aq .ar{display:flex;flex-direction:column;gap:4px;min-width:0;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--s) 55%,transparent);border:1px solid color-mix(in srgb,var(--b) 75%,transparent)}\n#aq .ar-why{font-size:11.5px;line-height:1.45;color:var(--m);overflow-wrap:anywhere}\n#aq .ar-why.bad{color:var(--c-crit)}\n"
 ],
 [
  "#aq .fl.no,#aq .fl.off{background:transparent}\n",
  "#aq .fl.no{background:transparent}\n#aq .fl.off{background:var(--m);opacity:.45}\n"
 ],
 [
  "#aq .mg{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:14px;width:100%;align-items:start}\n",
  "#aq .mg{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;width:100%;max-width:1080px;margin-inline:auto;align-items:start}\n"
 ],
 [
  "  #aq .pg{grid-template-columns:repeat(auto-fill,minmax(440px,1fr));gap:16px}\n  #aq .mg{grid-template-columns:repeat(auto-fill,minmax(480px,1fr));gap:16px}\n",
  "  #aq .pg,#aq .mg{max-width:1180px;gap:14px}\n"
 ],
 [
  "else{for(const el of[$(ov,'[data-testid=\"computers-rack-toolbar\"]'),$(sr,'[data-testid=\"computers-rack\"]')])if(el)el.style.display=S.m?\"none\":\"\";}\n",
  "else{for(const el of[$(ov,'[data-testid=\"computers-rack-toolbar\"]'),$(sr,'[data-testid=\"computers-rack\"]')])if(el)el.style.display=S.m?\"none\":\"\";}\nconst tb=$(ov,'[data-testid=\"computers-rack-toolbar\"]');if(tb)tb.style.display=S.m?\"none\":\"\";\n"
 ],
 [
  "const isHid=({a,q:x})=>x.off||(x.rem===null&&!x.ra&&!x.lim)||/^(offline|inactive)$/i.test(a.status||\"\");\n",
  "const isHid=({a,q:x})=>x.off||/^(offline|inactive)$/i.test(a.status||\"\");\n"
 ],
 [
  "const pm=new Map();for(const r of fil)pm.set(r.q.pk,[...(pm.get(r.q.pk)||[]),r]);\nconst pools=[...pm.entries()].map(([pk,arr])=>{\n",
  "const gm=new Map();for(const r of fil)gm.set(`${r.q.m?.id||\"?\"}:${r.q.rt}`,[...(gm.get(`${r.q.m?.id||\"?\"}:${r.q.rt}`)||[]),r]);\nconst pools=[...gm.entries()].map(([gk,arr])=>{\n"
 ],
 [
  "  const meta=poolMeta.get(pk)||{shared:false,total:sArr.length};\n  return{pk,arr:sArr,q:sArr[0].q,shared:meta.shared,total:meta.total};\n",
  "  const pks=new Set(sArr.map(r=>r.q.pk));\n  const meta=poolMeta.get(sArr[0].q.pk)||{shared:false,total:sArr.length};\n  const shared=pks.size===1&&meta.shared,mixed=pks.size>1;\n  return{pk:gk,pks,arr:sArr,q:sArr[0].q,shared,mixed,total:sArr.length};\n"
 ],
 [
  "b.innerHTML=`<div class=\"r\"><div class=\"sg\"><button data-v=\"1\" aria-pressed=\"${!!S.m}\">按 Agent 额度</button><button data-v=\"0\" aria-pressed=\"${!S.m}\">按电脑</button></div>${S.m?`<span class=\"sum\"><span>${repPools} 个已上报池 · ${act.length} 在线${allUnrep?` · ${allUnrep} 人未上报`:\"\"}</span>${critP?`<span class=\"al\">· ${critP} 告急</span>`:\"\"}${errN?`<span class=\"al\">· ${errN} 个查询失败</span>`:\"\"}</span>`:\"\"}</div><div class=\"w\">${S.m?`<input id=\"aqq\" type=\"search\" placeholder=\"搜索 Agent/模型\" value=\"${E(S.q)}\"><select id=\"ami\">${mOpts}</select><div class=\"sg\"><button data-g=\"0\" aria-pressed=\"${!S.g}\">按额度池</button><button data-g=\"1\" aria-pressed=\"${!!S.g}\">按电脑列表</button></div><button class=\"tb\" data-sa=\"${S.sa?0:1}\" aria-pressed=\"${!!S.sa}\">${S.sa?\"仅看在线\":\"显示全部\"}</button><button class=\"tb\" data-r=\"1\">${S.b?\"刷新中…\":\"刷新\"}</button>`:\"\"}</div>`;\n",
  "b.innerHTML=`<div class=\"r\"><div class=\"sg\"><button data-v=\"1\" aria-pressed=\"${!!S.m}\">按 Agent 额度</button><button data-v=\"0\" aria-pressed=\"${!S.m}\">按电脑</button></div>${S.m?`<span class=\"sum\"><span>${repPools} 组有额度数据 · ${act.length} 位 Agent${allUnrep?` · ${allUnrep} 人无额度数据`:\"\"}</span>${critP?`<span class=\"al\">${critP} 告急</span>`:\"\"}${errN?`<span class=\"al\">${errN} 个查询失败</span>`:\"\"}</span>`:\"\"}</div><div class=\"w\">${S.m?`<input id=\"aqq\" type=\"search\" placeholder=\"搜索 Agent/模型\" value=\"${E(S.q)}\"><select id=\"ami\">${mOpts}</select><div class=\"sg\"><button data-g=\"0\" aria-pressed=\"${!S.g}\">按额度池</button><button data-g=\"1\" aria-pressed=\"${!!S.g}\">按电脑列表</button></div><button class=\"tb\" data-sa=\"${S.sa?0:1}\" aria-pressed=\"${!!S.sa}\">${S.sa?\"仅看在线\":\"显示全部\"}</button><button class=\"tb\" data-r=\"1\">${S.b?\"刷新中…\":\"刷新\"}</button>`:\"\"}</div>`;\n"
 ],
 [
  "const fmtVal=(x,sh)=>x.ra?\"鉴权失效\":x.lim?(sh?\"共享池 0%·触限\":\"0%·触限\"):x.rem!==null?(sh?`共享池剩余 ${x.rem}%`:`剩余 ${x.rem}%`):\"未上报\";\nconst noteOf=x=>x.err?(x.err===\"未绑定账号\"?\"未绑定账号\":`失败：${x.err}`):x.at?`${x.src||\"缓存\"} ${new Date(x.at).toLocaleTimeString(\"zh-CN\",{hour:\"2-digit\",minute:\"2-digit\"})}`:\"\";\nconst barFill=x=>{const w=x.rem!==null?Math.max(x.rem,x.rem>0?3:0):0;const cl=x.ra||x.lim?\"z\":x.rem===null?\"no\":x.sv;return `<div class=\"tr\"><div class=\"fl ${cl}\" style=\"width:${w}%\"></div></div>`;};\nconst bd=$(w,\"#ad\"),fold=!S.sa&&hid>0?`<div class=\"hb\"><span>已收起 ${hid} 个离线或无统计 Agent</span><button data-sa=\"1\">显示全部</button></div>`:\"\";\n",
  "const fmtVal=(x,sh)=>x.ra?\"鉴权失效\":x.lim?(sh?\"共享池 0% · 触限\":\"0% · 触限\"):x.rem!==null?(sh?`共享池剩余 ${x.rem}%`:`剩余 ${x.rem}%`):x.err===\"未绑定账号\"?\"未绑定账号\":x.err?\"查询失败\":\"无额度数据\";\nconst whyOf=x=>x.err?(x.err===\"未绑定账号\"?\"未绑定账号\":`失败：${x.err}`):x.why||\"\";\nconst timeLine=x=>[x.src||\"\",x.queriedAt?`已查 ${clock(x.queriedAt)}`:x.at?`读取 ${clock(x.at)}`:\"\",x.collectedAt?`采集 ${clock(x.collectedAt)}`:\"\"].filter(Boolean).join(\" · \");\nconst barFill=x=>x.rem===null?\"\":`<div class=\"tr\"><div class=\"fl ${x.ra||x.lim||x.rem===0?\"z\":x.sv}\" style=\"width:${x.rem===0?100:Math.max(x.rem,3)}%\"></div></div>`;\nconst bd=$(w,\"#ad\"),fold=!S.sa&&hid>0?`<div class=\"hb\"><span>已收起 ${hid} 个离线 Agent</span><button data-sa=\"1\">显示全部</button></div>`:\"\";\n"
 ],
 [
  "  bd.innerHTML=`<div class=\"pg\">${pools.map(({pk,arr,q:x,shared,total})=>{\n    const ex=S.ex.has(pk),title=`${x.m?.name||\"未绑定\"} · ${x.bk}`,rtName=RN[x.rt]||x.rt||\"Agent\";\n    const sub=[rtName,x.rst,x.sub].filter(Boolean).join(\" · \");\n    const pBadge=shared?`共享池 · ${total} 人共用`:(total>1?`独立读数 · ${total} 人`:\"独立额度\");\n",
  "  const qSeen=new Set();\n  bd.innerHTML=`<div class=\"pg\">${pools.map(({pk,pks,arr,q:x,shared,mixed,total})=>{\n    const ex=S.ex.has(pk),title=x.m?.name||\"未绑定\",rtName=RN[x.rt]||x.rt||\"Agent\";\n    const sub=[...new Set([rtName,x.bk,x.sub].filter(Boolean))].join(\" · \");\n    const pBadge=shared?`共享池 · ${total} 人共用`:(mixed?`各自账号 · ${total} 人`:(total>1?`独立读数 · ${total} 人`:\"独立额度\"));\n    const qk=`${x.m?.id||\"?\"}:${x.rt}`,canQ=!qSeen.has(qk);if(canQ)qSeen.add(qk);\n"
 ],
 [
  "      const vTxt=fmtVal(mq,shared);\n      return `<div class=\"ar\"><div class=\"ar-top\"><div class=\"ar-id\"><i class=\"dt-dot\" style=\"background:${dot(a.status||\"\")}\"></i><span class=\"ar-nm\">${E(a.displayName||a.name)}</span><span class=\"ar-md\">${E(sm(a.model))}${noteOf(mq)?` · ${E(noteOf(mq))}`:\"\"}</span></div><span class=\"ar-val ${mq.sv}\">${vTxt}</span>${(mq.rem===null||mq.err)?`<button class=\"q\" data-q=\"${E(a.machineId+\":\"+mq.rt)}\" style=\"margin-left:6px;font-size:11px;padding:2px 6px\">查询</button>`:\"\"}</div>${barFill(mq)}</div>`;\n",
  "      const vTxt=fmtVal(mq,shared),why=whyOf(mq);\n      return `<div class=\"ar\"><div class=\"ar-top\"><div class=\"ar-id\"><i class=\"dt-dot\" style=\"background:${dot(a.status||\"\")}\"></i><span class=\"ar-nm\">${E(a.displayName||a.name)}</span><span class=\"ar-md\">${E(sm(a.model))}</span></div><span class=\"ar-val ${mq.sv}\">${vTxt}</span></div>${why?`<div class=\"ar-why ${mq.err||mq.health===\"reauth_required\"?\"bad\":\"\"}\">${E(why)}</div>`:\"\"}${barFill(mq)}</div>`;\n"
 ],
 [
  "    const det=ex?`<div class=\"dt c\"><div><b>主机资源</b> 磁盘 ${pct(x.m?.diskStatus)}% · 内存 ${pct(x.m?.memoryStatus)}%</div><div><b>池标识</b> ${E(pk)}</div></div>`:\"\";\n    return `<article class=\"pc c\" data-s=\"${x.sv}\" data-o=\"${x.off?1:0}\"><div class=\"ph\"><div style=\"min-width:0\"><div class=\"pt\">${E(title)}</div><div class=\"ps\">${E(sub)}</div></div><span class=\"pb ${x.sv}\">${pBadge}</span></div><div class=\"al-list\">${mRows}</div><div class=\"pf\"><span>${E(x.bk)} · ${E(x.rst)}</span><button class=\"p\" data-e=\"${E(pk)}\">${ex?\"收起\":\"主机\"}</button></div>${det}</article>`;\n",
  "    const poolLabel=[...pks].length===1?`<div><b>池标识</b> ${E([...pks][0])}</div>`:`<div><b>账号</b> ${pks.size} 个，读数各自独立</div>`;\n    const det=ex?`<div class=\"dt c\"><div><b>主机资源</b> 磁盘 ${pct(x.m?.diskStatus)}% · 内存 ${pct(x.m?.memoryStatus)}%</div>${poolLabel}</div>`:\"\";\n    return `<article class=\"pc c\" data-s=\"${x.sv}\" data-o=\"${x.off?1:0}\"><div class=\"ph\"><div style=\"min-width:0\"><div class=\"pt\">${E(title)}</div><div class=\"ps\">${E(sub)}</div></div><span class=\"pb ${x.sv}\">${pBadge}</span></div><div class=\"al-list\">${mRows}</div><div class=\"pf\"><span>${E(timeLine(x)||\"尚未查询\")}</span><span style=\"display:inline-flex;gap:2px;flex-shrink:0\">${canQ?`<button class=\"p\" data-q=\"${E(qk)}\">查询</button>`:\"\"}<button class=\"p\" data-e=\"${E(pk)}\">${ex?\"收起\":\"主机\"}</button></span></div>${det}</article>`;\n"
 ],
 [
  "    const m=S.ms.find(x=>x.id===id);\n",
  "    const m=S.ms.find(x=>x.id===id),rts=[...new Set(arr.map(r=>r.q.rt))];\n"
 ],
 [
  "      const sh=!!poolMeta.get(x.pk)?.shared,vTxt=fmtVal(x,sh);\n      return `<div class=\"mr\"><div class=\"ar-top\"><div class=\"ar-id\"><i class=\"dt-dot\" style=\"background:${dot(a.status||\"\")}\"></i><span class=\"ar-nm\">${E(a.displayName||a.name)}</span><span class=\"ar-md\">${E(sm(a.model))} · ${E(x.bk)}${noteOf(x)?` · ${E(noteOf(x))}`:\"\"}</span></div><span class=\"ar-val ${x.sv}\">${vTxt}</span>${(x.rem===null||x.err)?`<button class=\"q\" data-q=\"${E(a.machineId+\":\"+x.rt)}\" style=\"margin-left:6px;font-size:11px;padding:2px 6px\">查询</button>`:\"\"}</div>${barFill(x)}</div>`;\n    }).join(\"\")}</section>`;\n",
  "      const sh=!!poolMeta.get(x.pk)?.shared,vTxt=fmtVal(x,sh),why=whyOf(x),md=[sm(a.model),x.bk].filter(Boolean).join(\" · \");\n      return `<div class=\"mr\"><div class=\"ar-top\"><div class=\"ar-id\"><i class=\"dt-dot\" style=\"background:${dot(a.status||\"\")}\"></i><span class=\"ar-nm\">${E(a.displayName||a.name)}</span><span class=\"ar-md\">${E(md)}</span></div><span class=\"ar-val ${x.sv}\">${vTxt}</span></div>${why?`<div class=\"ar-why ${x.err||x.health===\"reauth_required\"?\"bad\":\"\"}\">${E(why)}</div>`:\"\"}${barFill(x)}</div>`;\n    }).join(\"\")}<div class=\"pf\"><span>${arr.length} 个 Agent</span><span style=\"display:inline-flex;gap:2px;flex-wrap:wrap;justify-content:flex-end\">${rts.map(rt=>`<button class=\"p\" data-q=\"${E(id+\":\"+rt)}\">查询 ${E(RN[rt]||rt)}</button>`).join(\"\")}</span></div></section>`;\n"
 ]
];
const done=EDITS.every(([,b])=>s.includes(b));
if(!done&&sha(s)!==BEFORE)throw new Error('Incompatible agentQuotaView.ts: '+sha(s));
for(const [a,b] of EDITS){if(s.includes(b))continue;if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous: '+a.slice(0,80));s=s.replace(a,()=>b);}
fs.writeFileSync(file,s);console.log('quota v8.3 patch applied');
