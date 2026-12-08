// Apply after the existing voice-input v6 overlay. Checked substitutions fail before writing.
const fs = require('node:fs');
const entries = ['packages/web/src/appBoot.tsx', 'packages/web/src/main.tsx'];
const matches = entries.filter((entry) => fs.existsSync(entry))
  .map((entry) => ({ entry, text: fs.readFileSync(entry, 'utf8').replaceAll('\r\n', '\n') }))
  .filter(({ text }) => text.includes('(window as any).__rv=go'));
if (matches.length !== 1) throw new Error('Expected exactly one voice-input v6 bootstrap');
const { entry: path, text: initial } = matches[0];
let source = initial;
function replaceOnce(before, after) {
  if (source.split(before).length !== 2) throw new Error('Unexpected voice-input v6 source: ' + before.slice(0, 64));
  source = source.replace(before, () => after);
}

replaceOnce(`    const ch:BlobPart[]=[];let cc=false,busy=false,tm:any=null;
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
    };`, `    const chunks: Blob[] = [];
    let canceled = false;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    type Result = { text: string; error?: string };
    type Request = { count: number; abort: AbortController; result: Promise<Result> };
    let active: Request | undefined;
    let lastPreviewCount = 0;
    let lastPreview: { count: number; text: string } | undefined;

    const transcribe = (count: number): Request => {
      const abort = new AbortController();
      const result = (async (): Promise<Result> => {
        const deadline = setTimeout(() => abort.abort(), 25000);
        try {
          const data = new FormData();
          data.append("file", new Blob(chunks.slice(0, count), { type: mr.mimeType || "audio/webm" }), "v.webm");
          const response = await fetch(U, { method: "POST", body: data, signal: abort.signal });
          const body = await response.json().catch(() => ({}));
          if (!response.ok || !body.ok) return { text: "", error: "识别失败（" + response.status + "）" };
          return { text: typeof body.text === "string" ? body.text.trim() : "" };
        } catch {
          return { text: "", error: "无法连接语音服务" };
        } finally {
          clearTimeout(deadline);
        }
      })();
      return { count, abort, result };
    };
    const show = (text: string) => {
      if (text && !canceled) svf(base ? base + sep + text : text);
    };
    const preview = async () => {
      if (stopped || canceled) return;
      const count = chunks.length;
      if (count > lastPreviewCount) {
        lastPreviewCount = count;
        const request = transcribe(count);
        active = request;
        const result = await request.result;
        if (active === request) active = undefined;
        if (!stopped && !canceled && result.text) {
          lastPreview = { count, text: result.text };
          show(result.text);
        }
      }
      // Longer recordings make each cumulative preview more expensive.
      if (!stopped && !canceled) timer = setTimeout(preview, Math.min(6000, 1200 + count * 90));
    };
    const finalize = async () => {
      const count = chunks.length;
      if (lastPreview?.count === count) return show(lastPreview.text);
      const pending = active;
      if (pending && pending.count !== count) pending.abort.abort();
      const final = pending?.count === count ? pending : transcribe(count);
      active = final;
      const result = await final.result;
      if (active === final) active = undefined;
      if (canceled) return;
      if (result.error) alert(result.error);
      else show(result.text);
    };`);

replaceOnce(`    mr.ondataavailable=(e)=>{if(e.data?.size)ch.push(e.data);};
    mr.onstop=async()=>{
      clearInterval(tm);st.getTracks().forEach(t=>t.stop());cr.current=null;
      if(cc||!ch.length){os("i");return;}
      os("b");await xcribe(true);os("i");
    };
    cr.current={s:()=>{if(mr.state!=="inactive")mr.stop();},c:()=>{cc=true;clearInterval(tm);if(mr.state!=="inactive")mr.stop();else st.getTracks().forEach(t=>t.stop());cr.current=null;}};
    os("r");mr.start(300);
    tm=setInterval(()=>{if(mr.state==="recording")void xcribe(false);},1400);`, `    mr.ondataavailable = (event) => { if (event.data?.size) chunks.push(event.data); };
    mr.onstop = async () => {
      stopped = true;
      clearTimeout(timer);
      st.getTracks().forEach(track => track.stop());
      if (!canceled && chunks.length) {
        os("b");
        await finalize();
      }
      if (!canceled) {
        cr.current = null;
        os("i");
      }
    };
    cr.current = {
      s: () => {
        stopped = true;
        clearTimeout(timer);
        if (mr.state !== "inactive") mr.stop();
      },
      c: () => {
        canceled = true;
        clearTimeout(timer);
        active?.abort.abort();
        if (mr.state !== "inactive") mr.stop();
        else st.getTracks().forEach(track => track.stop());
        cr.current = null;
      },
    };
    os("r");
    mr.start(300);
    timer = setTimeout(preview, 900);`);

fs.writeFileSync(path, source);
console.log('voice-input v7: earlier preview, final request reuse, late-result and cancellation guards');
