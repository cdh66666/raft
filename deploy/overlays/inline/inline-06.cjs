const fs=require("node:fs"),p="packages/web/src/features/composer/MessageInput.tsx";
let s=fs.readFileSync(p,"utf8").split("\r\n").join("\n");
const rep=(a,b)=>{if(s.split(a).length-1!==1)throw new Error("match:"+a.slice(0,50));s=s.replace(a,()=>b);};
rep('import { Send, Paperclip, ImagePlus } from "lucide-react";','import { Send, Paperclip, ImagePlus, Mic, Square } from "lucide-react";');
rep('  const channels = useChannelStore((s) => s.channels);',`  const channels = useChannelStore((s) => s.channels);
  const [vs, setVs] = useState<"i"|"r"|"b">("i");
  const vc = useRef<any>(null);
  const tv = useCallback(() => (window as any).__rv?.(vc, () => content, (v: string) => setContent(v), setVs), [content]);
  useEffect(() => () => { try { vc.current?.c?.(); } catch {} }, []);`);
rep(`                  <Paperclip size={18} />
                </ComposerIconButton>
                </Tooltip>`,
`                  <Paperclip size={18} />
                </ComposerIconButton>
                </Tooltip>
                <Tooltip content={vs==="r"?"实时识别中，点击结束":vs==="b"?"收尾校对中…":"中文实时语音输入"}>
                <ComposerIconButton onPointerDown={preventToolbarButtonPointerDownBlur} onClick={tv} disabled={vs==="b"} data-slot="button" data-testid="composer-voice-input" aria-label="中文语音输入" className={vs==="r"?"text-red-500 animate-pulse":vs==="b"?"text-blue-500 animate-pulse":undefined}>
                  {vs==="r"?<Square size={16} />:<Mic size={18} />}
                </ComposerIconButton>
                </Tooltip>`);
fs.writeFileSync(p,s);

const mp="packages/web/src/main.tsx";
fs.appendFileSync(mp,`
;(()=>{
  if(typeof window==="undefined"||(window as any).__rv)return;
  if(typeof Notification!=="undefined"&&Notification.permission==="default"){
    document.addEventListener("pointerdown",()=>{try{if(Notification.permission==="default")void Notification.requestPermission();}catch{}},{once:true,passive:true});
  }
  const U="https://asr.donghao.diy/api/transcribe";
  const M='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
  const S='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/></svg>';
  const sv=(el:any,v:string)=>{const pr=el.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;const d=Object.getOwnPropertyDescriptor(pr,"value");if(d?.set)d.set.call(el,v);else el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));};
  const go=async(cr:any,gv:()=>string,svf:(v:string)=>void,os:(x:"i"|"r"|"b")=>void)=>{
    if(cr.current){cr.current.s();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){alert("当前浏览器不支持录音");return;}
    let st:MediaStream;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}catch{alert("请允许麦克风权限");return;}
    const mt=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":(MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"");
    const mr=mt?new MediaRecorder(st,{mimeType:mt}):new MediaRecorder(st);
    const base=gv(),sep=base&&!/[\\s\\n]$/.test(base)?" ":"";
    const ch:BlobPart[]=[];let cc=false,busy=false,tm:any=null;
    const xcribe=async(fin:boolean)=>{
      if(!ch.length||(!fin&&busy))return;
      busy=true;
      try{
        const fd=new FormData();fd.append("file",new Blob(ch,{type:mr.mimeType||"audio/webm"}),"v.webm");
        const r=await fetch(U,{method:"POST",body:fd});const d=await r.json().catch(()=>({}));
        const tx=(d?.text||"").trim();
        if(r.ok&&d?.ok&&tx&&(!cc))svf(base?(base+sep+tx):tx);
        else if(fin&&!r.ok)alert("识别失败:"+(d?.error||r.status));
      }catch{if(fin)alert("无法连接语音服务");}finally{busy=false;}
    };
    mr.ondataavailable=(e)=>{if(e.data?.size)ch.push(e.data);};
    mr.onstop=async()=>{
      clearInterval(tm);st.getTracks().forEach(t=>t.stop());cr.current=null;
      if(cc||!ch.length){os("i");return;}
      os("b");await xcribe(true);os("i");
    };
    cr.current={s:()=>{if(mr.state!=="inactive")mr.stop();},c:()=>{cc=true;clearInterval(tm);if(mr.state!=="inactive")mr.stop();else st.getTracks().forEach(t=>t.stop());cr.current=null;}};
    os("r");mr.start(300);
    tm=setInterval(()=>{if(mr.state==="recording")void xcribe(false);},1400);
  };
  (window as any).__rv=go;
  const bd=(b:HTMLButtonElement,gt:()=>any)=>{
    const cr={current:null as any};
    b.addEventListener("mousedown",e=>e.preventDefault());
    b.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const el=gt();if(!el)return;el.focus();void go(cr,()=>el.value||"",v=>sv(el,v),x=>{b.innerHTML=x==="r"?S:M;b.style.color=x==="r"?"#ef4444":x==="b"?"#3b82f6":"";b.classList.toggle("animate-pulse",x!=="i");b.disabled=x==="b";});});
  };
  const inj=()=>{
    document.querySelectorAll("textarea").forEach(ta=>{
      if(ta.getAttribute("data-testid")==="composer-textarea"||ta.dataset.rv)return;
      let bx:HTMLElement|null=ta.parentElement;
      for(let i=0;i<4&&bx;i++,bx=bx.parentElement){
        const bs=Array.from(bx.querySelectorAll("button"));
        const ib=bs.find(x=>x.querySelector("svg")&&!(x.textContent||"").trim()&&!x.dataset.rvb);
        if(ib&&bs.length>=2){ta.dataset.rv="1";const b=document.createElement("button");b.type="button";b.dataset.rvb="1";b.title="中文实时语音输入";b.className=ib.className;b.style.cssText="display:inline-flex;align-items:center;justify-content:center;cursor:pointer;";b.innerHTML=M;bd(b,()=>ta);ib.insertAdjacentElement("afterend",b);break;}
      }
    });
  };
  new MutationObserver(inj).observe(document.body,{childList:true,subtree:true});setTimeout(inj,400);
  const fb=document.createElement("button");fb.type="button";fb.dataset.rvb="1";fb.title="中文实时语音输入";fb.style.cssText="position:fixed;z-index:2147483640;display:none;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:0;background:transparent;color:rgba(100,116,139,.85);cursor:pointer;padding:0;";fb.innerHTML=M;document.body.appendChild(fb);
  let tg:any=null;bd(fb,()=>tg);
  const ok=(el:any)=>el&&!el.readOnly&&!el.disabled&&el.getAttribute?.("data-testid")!=="composer-textarea"&&!el.dataset?.rv&&(el.tagName==="TEXTAREA"||(el.tagName==="INPUT"&&["text","search","url","email"].includes((el.type||"text").toLowerCase())));
  const pl=()=>{if(!tg||!tg.isConnected){fb.style.display="none";return;}const r=tg.getBoundingClientRect();if(r.width<48||r.height<18){fb.style.display="none";return;}fb.style.left=Math.max(8,Math.min(window.innerWidth-32,r.right-30))+"px";fb.style.top=Math.max(8,Math.min(window.innerHeight-32,r.top+(r.height-26)/2))+"px";fb.style.display="inline-flex";};
  document.addEventListener("focusin",e=>{inj();const el=e.target;if(el===fb)return;if(ok(el)){tg=el;pl();}else{tg=null;fb.style.display="none";}},true);
  window.addEventListener("scroll",pl,true);window.addEventListener("resize",pl);
})();
`);
console.log("voice-input v6 (SenseVoiceSmall live streaming preview) applied");
