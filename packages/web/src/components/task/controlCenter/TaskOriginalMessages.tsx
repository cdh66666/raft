import { useEffect, useMemo, useState } from 'react';
import api from '../../../api/client';
import { getSocket, onSocketCreated } from '../../../api/socket';
import { useAuthStore } from '../../../store/authStore';
import type { Message, MessageAttachment } from '../../../store/messageStore';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { useServerStore } from '../../../store/serverStore';
import { useTaskStore, type Task } from '../../../store/taskStore';
import { taskSourceDisplay } from '../../../utils/taskConversation';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { fetchInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import { downloadAttachmentById } from '../../message/downloadAttachment';
import { MessageMarkdownText } from '../../message/MessageMarkdownText';
import { TaskBrief } from './TaskBrief';
import { CenterSourceLink } from './CenterSourceLinks';
import type { Report } from './controlCenterModel';

type ReadState={key:string;rows:Message[];sourceMissing:boolean;conversationMissing:boolean};
function original(m:Message){return (m.senderType==='user'||m.senderType==='agent')&&(!m.messageType||m.messageType==='chat')&&!m.deletedAt&&!m.actionMetadata&&Boolean(m.content?.trim()||m.attachments?.length);}
function compare(a:Message,b:Message){return Date.parse(a.createdAt)-Date.parse(b.createdAt)||(a.seq??0)-(b.seq??0);}

export function chooseOriginals(source:Message|null,conversation:readonly Message[],instructionOnly:boolean){
  const rows=[...new Map(conversation.filter(original).map(m=>[m.id,m])).values()].sort(compare);
  const human=rows.filter(m=>m.senderType==='user').at(-1)??(source?.senderType==='user'?source:null);
  const result=rows.filter(m=>m.senderType==='agent'&&(!human||compare(m,human)>=0)).at(-1);
  // Lead with the actual latest instruction and the following authored output.
  // The first source remains readable below them when the task changed direction.
  return [...new Map([human,...(instructionOnly?[]:[result]),source].filter((m):m is Message=>!!m&&original(m)).map(m=>[m.id,m])).values()];
}
function OriginalFile({file,scope}:{file:MessageAttachment;scope:string}){
  const [image,setImage]=useState<{key:string;url:string|null}|null>(null);
  const isImage=/^image\/(?:png|jpeg|gif|webp|avif)(?:;|$)/i.test(file.mimeType??'');
  const key=scope+'/'+file.id;
  useEffect(()=>{if(!isImage)return;let live=true;void fetchInlineAttachmentUrl(file.id).then(url=>{if(live)setImage({key,url});},()=>{if(live)setImage({key,url:null});});return()=>{live=false;};},[isImage,file.id,key]);
  const url=image?.key===key?image.url:null;
  if(isImage&&url)return <button type="button" className="cc-original-image" aria-label={`放大${file.filename}`} onClick={()=>useImageLightboxStore.getState().openImage(url,file.filename)}><img src={url} alt={file.filename}/></button>;
  return <button type="button" className="cc-source-link text-foreground-link underline" onClick={()=>void downloadAttachmentById(file).catch(()=>setImage({key,url:null}))}>{file.filename}</button>;
}
function OriginalRow({message,scope,source}:{message:Message;scope:string;source:boolean}){
  const parts=useMemo(()=>[{type:'text' as const,text:message.content??''}],[message.content]);
  const date=new Date(message.createdAt);const stamp=Number.isFinite(+date)?date.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'';
  const body=<>{message.content&&<div className="cc-rich-text"><MessageMarkdownText parts={parts}/></div>}{!!message.attachments?.length&&<div className="cc-original-files">{message.attachments.map(f=><OriginalFile key={f.id} file={f} scope={scope}/>)}</div>}</>;
  if(source)return <details className="cc-original-row cc-original-source" data-message-id={message.id}>
    <summary><span className="cc-source-prefix">最初来源：</span><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time><span className="cc-source-toggle"><span className="cc-when-closed">▸ 展开</span><span className="cc-when-open">▾ 收起</span></span></summary>
    <div className="cc-original-body">{body}</div>
  </details>;
  return <article className="cc-original-row" data-message-id={message.id}>
    <header><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time></header>
    {body}
  </article>;
}
export function TaskOriginalMessages({task,report,localConversationId,instructionOnly=false,uniqueSource=false}:{task:Task;report?:Report;localConversationId?:string|null;instructionOnly?:boolean;uniqueSource?:boolean}){
  const serverId=useServerStore(s=>s.current?.id);const userId=useAuthStore(s=>s.user?.id);
  const src=taskSourceDisplay(task);const sourceId=src?.kind==='message'?src.id:null;
  const convo=localConversationId??(task.channelType==='joint'?null:task.conversationChannelId);
  const reportId=report?.id,reportChannel=report?.channelId;
  const knownUnique=useTaskStore(s=>{const rows=s.tasksByChannelId[task.channelId];return Boolean(sourceId&&s.loadedByChannelId[task.channelId]&&rows?.filter(t=>t.sourceRecorded!==false&&(t.sourceMessageId??t.hostMessageId)===sourceId).length===1);});
  const readSourceThread=uniqueSource||knownUnique;
  const key=JSON.stringify([serverId,userId,task.id,sourceId,convo,reportId,instructionOnly,readSourceThread]);
  const [state,setState]=useState<ReadState|null>(null);
  useEffect(()=>{
    if(!userId||!serverId)return;
    let revision=0;let handle:ReturnType<typeof setTimeout>|undefined;let current:AbortController|undefined;let closed=false,busy=false,again=false;
    const relevant=new Set<string>([convo,reportChannel].filter((s):s is string=>Boolean(s)));
    async function load(){
      if(document.hidden||closed)return;
      if(busy){again=true;return;}busy=true;
      const controller=new AbortController();current=controller;const ref=++revision;
      const options={headers:{'X-Server-Id':serverId},signal:controller.signal};
      async function context(id:string,ch:string,before=0){const {data}=await api.get<{targetMessageId?:string;messages:Message[]}>(`/messages/context/${encodeURIComponent(id)}`,{...options,params:{channelId:ch,before,after:0}});const found=data.messages?.find(m=>m.id===id);if(!found||!original(found)||(id!==sourceId&&found.channelId!==ch&&!(task.channelType==='joint'&&found.channelId===task.conversationChannelId)))return [];return [found,...(before?data.messages.filter(m=>m.id!==id&&m.channelId===found.channelId&&original(m)):[])];}
      const rootPromise=sourceId?context(sourceId,task.channelId).then(rows=>rows[0]??null):Promise.resolve(null);
      async function readChannel(channelId:string){
        const path=`/messages/channel/${encodeURIComponent(channelId)}`;
        const {data}=await api.get<{messages:Message[];hasMore?:boolean}>(path,{...options,params:{limit:36}});
        const allowed=(m:Message)=>m.channelId===channelId||(channelId===convo&&task.channelType==='joint'&&m.channelId===task.conversationChannelId);
        const rows=(data.messages??[]).filter(m=>allowed(m)&&original(m));
        if(data.hasMore&&!rows.some(m=>m.senderType==='user')){
          const {data:index}=await api.get<{items?:Array<{id:string}>}>(path+'/human-outline',{...options,params:{limit:1}});
          if(index.items?.[0]?.id)rows.push(...(await context(index.items[0].id,channelId)).filter(m=>allowed(m)&&m.senderType==='user'));
        }
        return rows;
      }
      const taskPromise=convo?readChannel(convo):Promise.resolve([]);
      const linkedPromise=rootPromise.then(source=>{
        if(!readSourceThread||!source?.threadId||source.threadId===convo)return [];
        relevant.add(source.threadId);return readChannel(source.threadId);
      });
      // A hit locates its original. A shared source thread never supplies adjacent replies as this task's work.
      const latestPromise=reportId&&reportChannel&&reportChannel!==convo?context(reportId,reportChannel):Promise.resolve([]);
      const [root,taskRows,latest,linked]=await Promise.allSettled([rootPromise,taskPromise,latestPromise,linkedPromise]);
      busy=false;if(again&&!closed){again=false;schedule();}
      if(closed||controller.signal.aborted||revision!==ref)return;
      const origin=root.status==='fulfilled'?root.value:null;
      const accepted=taskRows.status==='fulfilled'?taskRows.value:[];
      const additional=[...(latest.status==='fulfilled'?latest.value:[]),...(linked.status==='fulfilled'?linked.value:[])];
      setState({key,rows:chooseOriginals(origin,[...accepted,...additional],instructionOnly),sourceMissing:Boolean(sourceId&&!origin),conversationMissing:taskRows.status==='rejected'||latest.status==='rejected'||linked.status==='rejected'});
    }
    function schedule(){if(closed||handle)return;handle=setTimeout(()=>{handle=undefined;void load();},100);}
    const changed=(m:{id?:string;channelId?:string})=>{if(m?.id===sourceId||m?.id===reportId||(m?.channelId&&relevant.has(m.channelId)))schedule();};
    const off=subscribeMessageUpdated(changed);let unbind=()=>{};
    const bind=(socket:ReturnType<typeof getSocket>)=>{unbind();socket.on('message:new',changed);socket.on('connect',schedule);unbind=()=>{socket.off('message:new',changed);socket.off('connect',schedule);};};
    bind(getSocket());const offSocket=onSocketCreated(bind);const interval=setInterval(schedule,30000);window.addEventListener('focus',schedule);document.addEventListener('visibilitychange',schedule);void load();
    return()=>{closed=true;current?.abort();clearTimeout(handle);clearInterval(interval);off();offSocket();unbind();window.removeEventListener('focus',schedule);document.removeEventListener('visibilitychange',schedule);};
  },[key,userId,serverId,task.id,task.channelId,task.channelType,task.conversationChannelId,sourceId,convo,reportId,reportChannel,instructionOnly,readSourceThread]);
  const current=state?.key===key?state:null;
  const lastReport=current?.rows.find(m=>m.senderType==='agent');
  const verifiedReport=lastReport?{id:lastReport.id,channelId:lastReport.channelId,senderName:lastReport.senderName??'成员',content:lastReport.content,createdAt:lastReport.createdAt}:undefined;
  return <section tabIndex={0} className="cc-originals" aria-label="任务原消息" data-testid="task-original-messages">
    {!current?<p role="status">正在读取原消息…</p>:<>
      {current.rows.map(m=><OriginalRow key={m.id} message={m} source={false} scope={key}/>)}
      {current.conversationMissing&&<p className="text-caption text-foreground-muted">部分任务原消息暂时无法读取。</p>}
      {!current.rows.length&&!current.sourceMissing&&!current.conversationMissing&&<p className="text-caption text-foreground-muted">此任务尚无可读的原消息。</p>}
      {current.rows.length>0&&<CenterSourceLink item={{channelId:current.rows[0].channelId,messageId:current.rows[0].id,label:'在原会话中定位'}}/>}
      {!instructionOnly&&current.rows.length>0&&<details className="cc-brief-disclosure"><summary>任务摘要</summary><TaskBrief item={{task,report:verifiedReport}}/></details>}
    </>}
  </section>;
}
