// Task original source: one collapsible line (default collapsed).
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "components/task/controlCenter/TaskOriginalMessages.tsx",
  "function OriginalRow({message,scope,source}:{message:Message;scope:string;source:boolean}){\n  const parts=useMemo(()=>[{type:'text' as const,text:message.content??''}],[message.content]);\n  const date=new Date(message.createdAt);const stamp=Number.isFinite(+date)?date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'';\n  return <article className=\"cc-original-row\" data-message-id={message.id}>\n    <header><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time>{source&&<span>最初来源</span>}</header>\n    {message.content&&<div className=\"cc-rich-text\"><MessageMarkdownText parts={parts}/></div>}\n    {!!message.attachments?.length&&<div className=\"cc-original-files\">{message.attachments.map(f=><OriginalFile key={f.id} file={f} scope={scope}/>)}</div>}\n  </article>;\n}",
  "function OriginalRow({message,scope,source}:{message:Message;scope:string;source:boolean}){\n  const parts=useMemo(()=>[{type:'text' as const,text:message.content??''}],[message.content]);\n  const date=new Date(message.createdAt);const stamp=Number.isFinite(+date)?date.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'';\n  const body=<>{message.content&&<div className=\"cc-rich-text\"><MessageMarkdownText parts={parts}/></div>}{!!message.attachments?.length&&<div className=\"cc-original-files\">{message.attachments.map(f=><OriginalFile key={f.id} file={f} scope={scope}/>)}</div>}</>;\n  if(source)return <details className=\"cc-original-row cc-original-source\" data-message-id={message.id}>\n    <summary><span className=\"cc-source-prefix\">最初来源：</span><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time><span className=\"cc-source-toggle\"><span className=\"cc-when-closed\">▸ 展开</span><span className=\"cc-when-open\">▾ 收起</span></span></summary>\n    <div className=\"cc-original-body\">{body}</div>\n  </details>;\n  return <article className=\"cc-original-row\" data-message-id={message.id}>\n    <header><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time></header>\n    {body}\n  </article>;\n}"
 ],
 [
  "components/task/controlCenter/TaskOriginalMessages.tsx",
  "      {current.rows.map(m=><OriginalRow key={m.id} message={m} source={m.id===sourceId&&current.rows.length>1} scope={key}/>)}\n      {(current.sourceMissing||current.conversationMissing)&&<p className=\"text-caption text-foreground-muted\">{current.sourceMissing?'最初来源消息当前不可读。':'部分任务原消息暂时无法读取。'}</p>}",
  "      {current.rows.map(m=><OriginalRow key={m.id} message={m} source={m.id===sourceId} scope={key}/>)}\n      {current.conversationMissing&&<p className=\"text-caption text-foreground-muted\">部分任务原消息暂时无法读取。</p>}"
 ],
 [
  "components/task/controlCenter/controlCenter.css",
  ".cc-original-row header strong{color:var(--foreground);}.cc-original-row time{font-variant-numeric:tabular-nums;}",
  ".cc-original-row header strong{color:var(--foreground);}.cc-original-row time{font-variant-numeric:tabular-nums;}\n.cc-original-source>summary{display:flex;align-items:baseline;gap:.4rem;min-width:0;cursor:pointer;list-style:none;font-size:var(--text-caption);color:var(--foreground-muted);}\n.cc-original-source>summary::-webkit-details-marker{display:none;}\n.cc-original-source>summary strong{color:var(--foreground);flex-shrink:0;}\n.cc-original-source>summary time{font-variant-numeric:tabular-nums;flex-shrink:0;}\n.cc-source-prefix{color:var(--foreground);font-weight:600;flex-shrink:0;}\n.cc-source-toggle{margin-inline-start:auto;color:var(--foreground-link);white-space:nowrap;flex-shrink:0;}\n.cc-original-source:not([open]) .cc-when-open{display:none;}\n.cc-original-source[open] .cc-when-closed{display:none;}\n.cc-original-source[open]>summary{margin-block-end:.35rem;}\n.cc-original-body{display:grid;gap:.4rem;min-width:0;}"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(s.includes(b))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous in '+rel+': '+a.slice(0,70));
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('task source one-line applied');
