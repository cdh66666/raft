const fs=require("node:fs");
fs.writeFileSync("packages/web/src/agentQuotaView.ts",`// @ts-nocheck
(()=>{
const W=window,D=document,$=(r,s)=>r.querySelector(s);if(W.__aqv)return;W.__aqv=1;
const API=(import.meta.env?.VITE_API_URL||"").replace(/\\/$/,"")+"/api",S={sl:"",id:"",ms:[],ag:[],us:new Map(),m:1,g:0,mi:"",q:"",sa:0,ex:new Set(),b:0};
const RP=r=>/claude|codex|grok|antigravity/.test(r)?r:/^kimi/.test(r)?"kimi":"",RN={antigravity:"Antigravity",claude:"Claude Code",codex:"Codex",grok:"Grok",kimi:"Kimi","kimi-sdk":"Kimi",builtin:"Pi",pi:"Pi",cursor:"Cursor"};
const E=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),pct=o=>o?.totalBytes>0?Math.round((1-o.availableBytes/o.totalBytes)*100):"—";
const fR=t=>{const d=t?Date.parse(t)-Date.now():NaN;if(!Number.isFinite(d))return"";if(d<=0)return"即将重置";const m=Math.ceil(d/6e4),h=Math.round(m/60);return m<60?m+"分后重置":h<48?h+"小时后重置":Math.round(h/24)+"天后重置";};
const sm=s=>String(s||"默认").replace(/^[^/]+\\//,"");
const api=async(p,b)=>{const t=localStorage.getItem("slock_access_token"),h={};if(t)h.Authorization="Bearer "+t;if(S.id)h["X-Server-Id"]=S.id;if(b)h["Content-Type"]="application/json";const r=await fetch(API+p,b?{method:"POST",headers:h,body:JSON.stringify(b)}:{headers:h});return r.ok?r.json():null;};
const load=async f=>{
if(S.b)return;const sl=location.pathname.match(/^\\/s\\/([^/]+)/)?.[1]||"";
if(sl&&sl!==S.sl)Object.assign(S,{sl,id:"",ms:[],ag:[],mi:""}),S.us.clear();
S.b=1;ren();
try{
if(!S.id){const sv=await api("/servers");S.id=(Array.isArray(sv)&&(sv.find(x=>x.slug===sl)||sv[0]))?.id||"";}
if(!S.id)return;
const[ms,ag]=await Promise.all([api(\`/servers/\${S.id}/machines\`),api("/agents")]);
if(ms)S.ms=Array.isArray(ms)?ms:ms.machines||S.ms;if(ag)S.ag=Array.isArray(ag)?ag:ag.agents||S.ag;
await Promise.all(S.ms.flatMap(m=>[...new Set((m.runtimes||[]).map(RP).filter(Boolean))].map(pr=>{const k=m.id+":"+pr,u=\`/servers/\${S.id}/machines/\${m.id}/runtime-account-usage/\${pr}\`;return!f&&S.us.has(k)?0:(f&&m.status==="online"?api(u+"/refresh",{reason:"manual"}).then(d=>d?.snapshot?{state:"fresh",snapshot:d.snapshot}:api(u)):api(u)).then(d=>d&&S.us.set(k,d)).catch(()=>{});})));
}finally{S.b=0;ren();}
};
const pick=a=>{
const rt=a.runtimeConfig?.runtime||a.runtime||"",pr=RP(rt),m=S.ms.find(x=>x.id===a.machineId),off=!!(m&&m.status!=="online"),mk=(sv,rem,bk,rst,pk,lim=0,ra=0,sub="",ind=0)=>({off,sv,rem,lim,ra,bk,rst,sub,pk,m,rt,ind});
if(!pr)return mk(off?"off":"no",null,"无内置配额",off?"离线":"未上报",a.id);
const res=S.us.get(a.machineId+":"+pr),sn=res?.snapshot;if(!sn?.accounts?.length)return mk(off?"off":"no",null,RN[pr]||pr,off?"离线":"未上报",a.machineId+":"+pr);
const exact=sn.accounts.find(x=>x.agentIds?.includes(a.id)),ac=exact||sn.accounts.find(x=>x.agentIds===undefined)||sn.accounts[0],pk=\`\${a.machineId}:\${pr}:\${ac.accountKey||0}\`;
const isInd=!!(exact&&Array.isArray(exact.agentIds)&&exact.agentIds.length===1);
if(ac.health==="reauth_required")return mk("crit",null,"账号鉴权","需重新登录",pk,0,1,"",isInd);
const ws=(ac.windows||[]).filter(w=>w.label!=="Current week (OAuth apps)"&&w.status!=="parse_unavailable").map(w=>{const g=pr==="claude"&&!w.scope&&/^Current (?:week|session) \\((.+)\\)$/.exec(w.label||"");return g&&!/all models/i.test(g[1])?{...w,scope:{kind:"model",name:g[1]}}:w;});
const ml=String(a.model||"").toLowerCase();let mw=ws,bk=RN[pr]||pr;
if(pr==="antigravity"){const wt=/(?:^|\\/)gemini/i.test(ml)?"gemini models":/(?:^|\\/)(?:claude|gpt)(?![a-z])/i.test(ml)?"claude and gpt models":"",hit=wt?ws.filter(w=>w.scope?.kind==="models"&&(w.scope.name||"").toLowerCase()===wt):[];if(hit.length)mw=hit,bk=wt[0]==="g"?"Gemini 池":"Claude/GPT 池";}
else if(pr==="claude"){const tw=ws.filter(w=>!w.scope||w.scope.kind==="account"||(w.scope.kind==="model"&&ml.includes((w.scope.name||"").toLowerCase())));if(tw.length)mw=tw;}
const sd=mw.map(w=>{const lim=w.status==="limit_reached"||(w.usedRatio??0)>=1;return{w,lim,rem:lim?0:typeof w.usedRatio==="number"?Math.max(0,Math.min(100,Math.round((1-w.usedRatio)*100))):null};}).filter(x=>x.rem!==null).sort((x,y)=>x.rem-y.rem);
if(!sd.length){const rl=ac.health==="rate_limited";return mk(rl?"crit":off?"off":"no",rl?0:null,bk,off?"离线":"未上报",pk+":"+bk,rl,0,"",isInd);}
const[top,sec]=sd,cr=top.lim&&ac.credits?.available===true,lb=w=>w.scope?.kind==="models"?bk:/5\\s*h|session/i.test(w.label)?"5小时窗口":/week/i.test(w.label)?"周额度":w.label,sv=off?"off":(top.lim&&!cr)||top.rem<15?"crit":cr||top.rem<=35?"warn":"ok";
return mk(sv,top.rem,lb(top.w),off?"离线缓存":cr?"按量抵扣":fR(top.w.resetsAt)||(res.state==="stale"?"缓存":"正常"),pk+":"+lb(top.w),top.lim&&!cr,0,sec?\`\${lb(sec.w)} 剩余 \${sec.rem}%\`:"",isInd);
};
const CSS=\`/* agent-quota-cards v8.1.1 (mobile summary + full-pool shared ownership + unreported count) */
[data-testid="computers-rack-overview"].aq-active,
[data-testid="computers-rack-overview"]:has(#aq[style*="flex"]),
[data-testid="computers-rack-overview-scroll"].aq-active,
[data-testid="computers-rack-overview-scroll"]:has(#aq[style*="flex"]),
[data-testid="mobile-computers-panel"].aq-active,
[data-testid="mobile-computers-scroll"].aq-active{width:100%!important;max-width:none!important;min-width:0!important;align-items:stretch!important}
[data-testid="computers-rack-overview-scroll"].aq-active>div,
[data-testid="computers-rack-overview-scroll"]:has(#aq[style*="flex"])>div,
[data-testid="mobile-computers-scroll"].aq-active>div{width:100%!important;max-width:none!important;min-width:0!important;display:block!important}
[data-testid="mobile-computers-scroll"].aq-active{padding:0!important}
#ab,#aq{--b:var(--line-hairline,rgba(127,127,127,.22));--b2:var(--line-strong,color-mix(in srgb,var(--foreground,currentColor) 26%,transparent));--g:var(--layer-canvas,transparent);--sf:var(--layer-surface,var(--layer-elevated,var(--layer-canvas,transparent)));--s:var(--fill-muted,rgba(127,127,127,.12));--fg:var(--foreground,inherit);--m:var(--foreground-muted,color-mix(in srgb,var(--foreground,currentColor) 62%,transparent));--ac:var(--accent,var(--primary,var(--brand,var(--color-primary,var(--fill-accent,#facc15)))));--ac-fg:var(--accent-foreground,var(--primary-foreground,var(--foreground,#111827)));--ring-c:var(--ring,var(--ac));--c-ok:var(--status-success,#10b981);--c-warn:var(--status-warning,#f59e0b);--c-crit:var(--status-danger,var(--destructive,#ef4444));width:100%;max-width:100%;min-width:0;box-sizing:border-box;align-self:stretch;font-family:inherit;font-size:13px;color:var(--fg);-webkit-font-smoothing:antialiased}
#ab *,#aq *{box-sizing:border-box}
#ab.w,#ab .r,#ab .w,#aq .r,#aq .w{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%}
#ab.w,#ab .w,#aq .w{flex-wrap:wrap}
#ab.j,#ab .j,#aq .j{justify-content:space-between}
#ab .c,#aq .c{display:flex;flex-direction:column;gap:12px;min-width:0;max-width:100%}
#ab{position:sticky;top:0;z-index:12;padding:12px 24px;border-bottom:1px solid var(--b);background:var(--g)}
#aq{padding:18px 24px 36px;gap:16px;overflow-x:hidden;background:transparent}
#aq>*{width:100%;max-width:100%;min-width:0}
#ab button,#aq button{border:1px solid transparent;background:transparent;color:var(--m);font:500 12.5px/1.2 inherit;padding:6px 11px;border-radius:8px;cursor:pointer;transition:background .14s,color .14s,border-color .14s;white-space:nowrap}
#ab button:hover,#aq button:hover{background:var(--s);color:var(--fg)}
#ab button:focus-visible,#aq button:focus-visible,#ab input:focus-visible,#ab select:focus-visible{outline:2px solid var(--ring-c);outline-offset:1px}
#ab .sg{display:inline-flex;padding:3px;border-radius:10px;background:var(--s);border:1px solid var(--b);gap:2px}
#ab .sg button{padding:5px 12px;border-radius:7px;color:var(--m);font-weight:600}
#ab .sg [aria-pressed=true]{background:var(--ac);color:var(--ac-fg);border-color:color-mix(in srgb,var(--ac) 65%,var(--fg));box-shadow:0 1px 2px rgba(0,0,0,.08)}
#ab .sum{font-size:12.5px;color:var(--m);padding-left:6px;display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
#ab .sum .al{color:var(--c-crit);font-weight:700}
#ab input[type=search],#ab select{height:32px;padding:0 10px;border-radius:8px;border:1px solid var(--b);background:var(--sf);color:var(--fg);font:inherit;font-size:12.5px;outline:none}
#ab input[type=search]{width:156px;max-width:100%}
#ab input[type=search]:focus,#ab select:focus{border-color:var(--ring-c)}
#ab .tb{border-color:var(--b);background:var(--sf);color:var(--fg)}
#ab .tb[aria-pressed=true]{background:var(--ac);color:var(--ac-fg);border-color:color-mix(in srgb,var(--ac) 65%,var(--fg))}
#aq .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:14px;width:100%;align-items:start}
#aq .pc{padding:15px 17px;border-radius:12px;border:1px solid var(--b);background:var(--sf);min-width:0;gap:11px;transition:border-color .15s}
#aq .pc:hover{border-color:var(--b2)}
#aq .pc[data-s=crit]{border-color:color-mix(in srgb,var(--c-crit) 48%,var(--b));background:color-mix(in srgb,var(--c-crit) 3.5%,var(--sf))}
#aq .pc[data-s=warn]{border-color:color-mix(in srgb,var(--c-warn) 42%,var(--b))}
#aq .pc[data-o="1"],#aq .pc[data-s=no]{opacity:.68}
#aq .ph{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:9px;border-bottom:1px solid var(--b)}
#aq .pt{font:700 14px/1.35 inherit;color:var(--fg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#aq .ps{font-size:11.5px;color:var(--m);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#aq .pb{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:99px;background:var(--s);border:1px solid var(--b);white-space:nowrap;flex-shrink:0;font-variant-numeric:tabular-nums}
#aq .pb.crit{color:var(--c-crit);border-color:color-mix(in srgb,var(--c-crit) 45%,var(--b));background:color-mix(in srgb,var(--c-crit) 8%,var(--sf))}
#aq .pb.warn{color:var(--c-warn);border-color:color-mix(in srgb,var(--c-warn) 45%,var(--b));background:color-mix(in srgb,var(--c-warn) 8%,var(--sf))}
#aq .pb.ok{color:var(--c-ok)}
#aq .al-list{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0}
#aq .ar{display:flex;flex-direction:column;gap:5px;min-width:0;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--s) 55%,transparent);border:1px solid color-mix(in srgb,var(--b) 75%,transparent)}
#aq .ar-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px;min-width:0}
#aq .ar-id{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
#aq .ar-nm{font-weight:700;font-size:13px;color:var(--fg);white-space:nowrap;flex-shrink:0}
#aq .ar-md{font-size:11.5px;color:var(--m);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#aq .ar-val{font-size:12.5px;font-weight:700;white-space:nowrap;flex-shrink:0;font-variant-numeric:tabular-nums}
#aq .tr{height:6px;border-radius:99px;background:var(--s);overflow:hidden;width:100%}
#aq .fl{height:100%;border-radius:99px;transition:width .3s ease}
#aq .ok{color:var(--c-ok)}
#aq .warn{color:var(--c-warn)}
#aq .crit{color:var(--c-crit)}
#aq .off,#aq .no{color:var(--m)}
#aq .fl.ok{background:var(--c-ok)}
#aq .fl.warn{background:var(--c-warn)}
#aq .fl.crit{background:var(--c-crit)}
#aq .fl.no,#aq .fl.off{background:transparent}
#aq .fl.z{width:100%!important;background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--c-crit) 42%,transparent) 0 6px,color-mix(in srgb,var(--c-crit) 12%,transparent) 6px 12px)}
#aq .dt-dot{width:6px;height:6px;border-radius:99px;flex-shrink:0}
#aq .pf{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:var(--m);padding-top:2px}
#aq .p{padding:2px 7px;border-radius:6px;font-size:11.5px;color:var(--m)}
#aq .dt{padding-top:8px;border-top:1px dashed var(--b);gap:4px;font-size:12px;line-height:1.5;color:var(--m)}
#aq .dt b{color:var(--fg);font-weight:600}
#aq .mg{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:14px;width:100%;align-items:start}
#aq .mb{border:1px solid var(--b);border-radius:12px;overflow:hidden;background:var(--sf)}
#aq .mh{padding:11px 16px;background:var(--s);border-bottom:1px solid var(--b);font:700 13.5px/1.3 inherit;display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--fg)}
#aq .mh span:last-child{font-size:12px;font-weight:500;color:var(--m)}
#aq .mr{display:flex;flex-direction:column;gap:6px;padding:10px 15px;border-bottom:1px solid color-mix(in srgb,var(--b) 70%,transparent);font-size:12.5px}
#aq .mr:last-child{border-bottom:0}
#aq .hb{display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 0;font-size:12px;color:var(--m)}
#aq .hb button{color:var(--fg);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:3px 6px}
@media (min-width:1800px){
  #ab{padding:13px 32px}
  #aq{padding:22px 32px 42px;gap:18px}
  #aq .pg{grid-template-columns:repeat(auto-fill,minmax(440px,1fr));gap:16px}
  #aq .mg{grid-template-columns:repeat(auto-fill,minmax(480px,1fr));gap:16px}
}
@media (max-width:640px){
  #ab{padding:10px 12px;gap:8px}
  #ab>.r{flex-wrap:wrap;width:100%}
  #ab .sum{width:100%;padding-left:0;font-size:12px}
  #ab input[type=search]{width:100%;flex:1 1 120px}
  #aq{padding:12px 12px 76px;gap:12px}
  #aq .pg,#aq .mg{grid-template-columns:minmax(0,1fr);gap:12px}
  #aq .pc{padding:13px 13px;gap:9px}
  #aq .ph{flex-direction:column;gap:6px}
  #aq .ar{padding:8px 9px}
  #aq .ar-top{flex-wrap:wrap;gap:4px 8px}
  #aq .ar-id{min-width:0;flex:1 1 140px}
  #aq .ar-val{font-size:12px}
}
\`;
const getHost=()=>{
const ov=$(D,'[data-testid="computers-rack-overview"]')||$(D,'[data-testid="mobile-computers-panel"]');
const sr=$(D,'[data-testid="computers-rack-overview-scroll"]')||$(D,'[data-testid="mobile-computers-scroll"]');
return ov&&sr?{ov,sr,mob:ov.dataset.testid==="mobile-computers-panel"}:null;
};
const ren=()=>{
const host=getHost();if(!host)return;
const{ov,sr,mob}=host;
if(!D.getElementById("aq-c"))D.head.appendChild(Object.assign(D.createElement("style"),{id:"aq-c",textContent:CSS}));
let b=D.getElementById("ab"),w=D.getElementById("aq");
if(!b){b=Object.assign(D.createElement("div"),{id:"ab",className:"w j"});b.onclick=e=>{const d=e.target.closest("button")?.dataset;if(d?.v!=null)S.m=+d.v,ren();else if(d?.g!=null)S.g=+d.g,ren();else if(d?.sa!=null)S.sa=+d.sa,ren();else if(d?.r)void load(1);};b.oninput=e=>{if(e.target.id==="aqq")S.q=e.target.value,ren();};b.onchange=e=>{if(e.target.id==="ami")S.mi=e.target.value,ren();};}
if(b.parentElement!==ov)ov.insertBefore(b,$(ov,'[data-testid="computers-rack-toolbar"]')||sr);
if(!w){w=Object.assign(D.createElement("div"),{id:"aq",className:"c",innerHTML:'<div id="ad" class="c"></div>'});w.onclick=e=>{const d=e.target.closest("button")?.dataset;if(d?.sa!=null)S.sa=+d.sa;else if(d?.e)S.ex.has(d.e)?S.ex.delete(d.e):S.ex.add(d.e);else return;ren();};}
if(w.parentElement!==sr)sr.prepend(w);
if(mob){for(const el of sr.children)if(el!==w)el.style.display=S.m?"none":"";}
else{for(const el of[$(ov,'[data-testid="computers-rack-toolbar"]'),$(sr,'[data-testid="computers-rack"]')])if(el)el.style.display=S.m?"none":"";}
ov.classList.toggle("aq-active",!!S.m);sr.classList.toggle("aq-active",!!S.m);
w.style.display=S.m?"flex":"none";
const sl=location.pathname.match(/^\\/s\\/([^/]+)/)?.[1]||"";
if(S.m&&(!S.ag.length||(sl&&sl!==S.sl))&&!S.b)void load(0);
const isHid=({a,q:x})=>x.off||(x.rem===null&&!x.ra&&!x.lim)||/^(offline|inactive)$/i.test(a.status||"");
const rows=S.ag.filter(a=>!a.deletedAt).map(a=>({a,q:pick(a)}));
const act=rows.filter(r=>!isHid(r)),hid=rows.length-act.length;
const fullPm=new Map();for(const r of rows)fullPm.set(r.q.pk,[...(fullPm.get(r.q.pk)||[]),r]);
const poolMeta=new Map();
for(const[pk,fArr]of fullPm.entries()){
  const fRems=new Set(fArr.map(r=>r.q.rem));
  const shared=fArr.length>1&&fRems.size===1&&!fArr.some(r=>r.q.ind);
  poolMeta.set(pk,{shared,total:fArr.length});
}
const q=S.q.trim().toLowerCase(),rk=x=>x.ra?-2:x.lim?-1:x.off?200+(x.rem??100):x.rem??150;
const fil=rows.filter(r=>{const{a,q:x}=r;if(!S.sa&&isHid(r))return false;return(!S.mi||a.machineId===S.mi)&&(!q||\`\${a.name} \${a.displayName||""} \${a.model||""} \${x.bk} \${x.m?.name||""}\`.toLowerCase().includes(q));}).sort((u,v)=>rk(u.q)-rk(v.q));
const pm=new Map();for(const r of fil)pm.set(r.q.pk,[...(pm.get(r.q.pk)||[]),r]);
const pools=[...pm.entries()].map(([pk,arr])=>{
  const sArr=[...arr].sort((u,v)=>rk(u.q)-rk(v.q));
  const meta=poolMeta.get(pk)||{shared:false,total:sArr.length};
  return{pk,arr:sArr,q:sArr[0].q,shared:meta.shared,total:meta.total};
}).sort((u,v)=>rk(u.q)-rk(v.q));
const repPools=pools.filter(p=>p.q.rem!==null||p.q.ra||p.q.lim).length;
const allUnrep=rows.filter(r=>(!S.mi||r.a.machineId===S.mi)&&r.q.rem===null&&!r.q.ra&&!r.q.lim).length;
const critP=pools.filter(p=>p.q.sv==="crit").length;
const mOpts=\`<option value="">全部电脑</option>\`+S.ms.map(m=>\`<option value="\${E(m.id)}"\${S.mi===m.id?" selected":""}>\${E(m.name)}</option>\`).join("");
const activeEl=D.activeElement?.id==="aqq";
b.innerHTML=\`<div class="r"><div class="sg"><button data-v="1" aria-pressed="\${!!S.m}">按 Agent 额度</button><button data-v="0" aria-pressed="\${!S.m}">按电脑</button></div>\${S.m?\`<span class="sum"><span>\${repPools} 个已上报池 · \${act.length} 在线\${allUnrep?\` · \${allUnrep} 人未上报\`:""}</span>\${critP?\`<span class="al">· \${critP} 告急</span>\`:""}</span>\`:""}</div><div class="w">\${S.m?\`<input id="aqq" type="search" placeholder="搜索 Agent/模型" value="\${E(S.q)}"><select id="ami">\${mOpts}</select><div class="sg"><button data-g="0" aria-pressed="\${!S.g}">按额度池</button><button data-g="1" aria-pressed="\${!!S.g}">按电脑列表</button></div><button class="tb" data-sa="\${S.sa?0:1}" aria-pressed="\${!!S.sa}">\${S.sa?"仅看在线":"显示全部"}</button><button class="tb" data-r="1">\${S.b?"刷新中…":"刷新"}</button>\`:""}</div>\`;
if(activeEl){const inp=$(b,"#aqq");if(inp){inp.focus();inp.setSelectionRange(S.q.length,S.q.length);}}
if(!S.m)return;
const dot=s=>/work|think/.test(s)?"#3b82f6":s==="error"?"var(--c-crit,#ef4444)":s==="online"?"var(--c-ok,#10b981)":"#94a3b8";
const fmtVal=(x,sh)=>x.ra?"鉴权失效":x.lim?(sh?"共享池 0%·触限":"0%·触限"):x.rem!==null?(sh?\`共享池剩余 \${x.rem}%\`:\`剩余 \${x.rem}%\`):"未上报";
const barFill=x=>{const w=x.rem!==null?Math.max(x.rem,x.rem>0?3:0):0;const cl=x.ra||x.lim?"z":x.rem===null?"no":x.sv;return \`<div class="tr"><div class="fl \${cl}" style="width:\${w}%"></div></div>\`;};
const bd=$(w,"#ad"),fold=!S.sa&&hid>0?\`<div class="hb"><span>已收起 \${hid} 个离线或无统计 Agent</span><button data-sa="1">显示全部</button></div>\`:"";
if(!fil.length){bd.innerHTML=\`<div class="ps" style="padding:36px;text-align:center">\${S.b?"加载中…":"无匹配 Agent"}</div>\`+fold;return;}
if(!S.g){
  bd.innerHTML=\`<div class="pg">\${pools.map(({pk,arr,q:x,shared,total})=>{
    const ex=S.ex.has(pk),title=\`\${x.m?.name||"未绑定"} · \${x.bk}\`,rtName=RN[x.rt]||x.rt||"Agent";
    const sub=[rtName,x.rst,x.sub].filter(Boolean).join(" · ");
    const pBadge=shared?\`共享池 · \${total} 人共用\`:(total>1?\`独立读数 · \${total} 人\`:"独立额度");
    const mRows=arr.map(({a,q:mq})=>{
      const vTxt=fmtVal(mq,shared);
      return \`<div class="ar"><div class="ar-top"><div class="ar-id"><i class="dt-dot" style="background:\${dot(a.status||"")}"></i><span class="ar-nm">\${E(a.displayName||a.name)}</span><span class="ar-md">\${E(sm(a.model))}</span></div><span class="ar-val \${mq.sv}">\${vTxt}</span></div>\${barFill(mq)}</div>\`;
    }).join("");
    const det=ex?\`<div class="dt c"><div><b>主机资源</b> 磁盘 \${pct(x.m?.diskStatus)}% · 内存 \${pct(x.m?.memoryStatus)}%</div><div><b>池标识</b> \${E(pk)}</div></div>\`:"";
    return \`<article class="pc c" data-s="\${x.sv}" data-o="\${x.off?1:0}"><div class="ph"><div style="min-width:0"><div class="pt">\${E(title)}</div><div class="ps">\${E(sub)}</div></div><span class="pb \${x.sv}">\${pBadge}</span></div><div class="al-list">\${mRows}</div><div class="pf"><span>\${E(x.bk)} · \${E(x.rst)}</span><button class="p" data-e="\${E(pk)}">\${ex?"收起":"主机"}</button></div>\${det}</article>\`;
  }).join("")}</div>\`+fold;
}else{
  const bm=new Map();for(const r of fil)bm.set(r.a.machineId||"_",[...(bm.get(r.a.machineId||"_")||[]),r]);
  bd.innerHTML=\`<div class="mg">\${[...bm.entries()].map(([id,arr])=>{
    const m=S.ms.find(x=>x.id===id);
    return \`<section class="mb"><div class="mh"><span>\${E(m?.name||"未绑定")} · \${arr.length}</span><span>磁盘 \${pct(m?.diskStatus)}% · 内存 \${pct(m?.memoryStatus)}%</span></div>\${arr.map(({a,q:x})=>{
      const sh=!!poolMeta.get(x.pk)?.shared,vTxt=fmtVal(x,sh);
      return \`<div class="mr"><div class="ar-top"><div class="ar-id"><i class="dt-dot" style="background:\${dot(a.status||"")}"></i><span class="ar-nm">\${E(a.displayName||a.name)}</span><span class="ar-md">\${E(sm(a.model))} · \${E(x.bk)}</span></div><span class="ar-val \${x.sv}">\${vTxt}</span></div>\${barFill(x)}</div>\`;
    }).join("")}</section>\`;
  }).join("")}</div>\`+fold;
}
};
new MutationObserver(()=>{const h=getHost(),b=D.getElementById("ab");if(h&&(!b||b.parentElement!==h.ov))ren();}).observe(D.body,{childList:true,subtree:true});
setTimeout(ren,300);
})();
`);
const mp="packages/web/src/main.tsx";
if(!fs.readFileSync(mp,"utf8").includes("./agentQuotaView"))fs.appendFileSync(mp,'\nimport "./agentQuotaView";\n');
console.log("agent-quota-cards v8.1.1 (mobile summary + full-pool shared ownership + unreported count) applied");
