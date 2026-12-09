import { useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import api from '../../../api/client';
import { useAuthStore } from '../../../store/authStore';
import { useServerStore } from '../../../store/serverStore';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import type { Task } from '../../../store/taskStore';
import type { Decision } from '../../actions/pendingDecisionQueue';
import { fetchInlineAttachmentUrl, invalidateInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import { citedImages, decisionCitations, type Citation, type CitedAttachment } from './evidenceCitation';
import { CenterSourceLink } from './CenterSourceLinks';
import { shortUpdate } from './centerDisplayText';
import { MessageMarkdownText } from '../../message/MessageMarkdownText';

type SourceMessage={id:string;channelId:string;senderName?:string;createdAt?:string;content?:string;attachments?:CitedAttachment[]};
type ReadState={key:string;message:SourceMessage|null};

function SourceFigure({images,index,label,scope}:{images:CitedAttachment[];index:number;label:string;scope:string}){
  const image=images[index];const [attempt,setAttempt]=useState(0);
  const key=`${scope}/${image.id}/${attempt}`;const [resolved,setResolved]=useState<{key:string;url:string|null}|null>(null);
  useEffect(()=>{let live=true;void fetchInlineAttachmentUrl(image.id).then(url=>{if(live)setResolved({key,url});},()=>{if(live)setResolved({key,url:null});});return()=>{live=false;};},[key,image.id]);
  const url=resolved?.key===key?resolved.url:null;
  const name=image.filename||label;
  if(!url)return <p className="text-caption text-foreground-muted">{resolved?.key===key?'原图暂时无法读取':'正在读取原图…'}</p>;
  function open(){
    useImageLightboxStore.getState().open(images.map((a,i)=>({id:a.id,filename:a.filename||label,mimeType:a.mimeType||'image/*',sizeBytes:a.sizeBytes??0,...(i===index?{directUrl:url!}:{})})),index);
  }
  return <button type="button" className="cc-hero-image" aria-label={images.length===1?'放大本版方案图':`放大第 ${index+1} 张方案图`} onClick={open}>
    <img src={url} alt={name} data-testid="decision-evidence-image" onError={()=>{if(attempt===0){invalidateInlineAttachmentUrl(image.id);setAttempt(1);}else setResolved({key,url:null});}}/>
    <span className="cc-zoom" aria-hidden="true"><Maximize2 size={15}/></span>
  </button>;
}
function CitedPlan({citation,decision}:{citation:Citation;decision:Decision}){
  const userId=useAuthStore(s=>s.user?.id);const serverId=useServerStore(s=>s.current?.id);
  const key=JSON.stringify([userId,serverId,decision.channelId,citation.messageId,citation.attachmentId]);
  const [state,setState]=useState<ReadState|null>(null);
  useEffect(()=>{
    if(!userId||!serverId)return;
    const controller=new AbortController();
    void api.get<{targetMessageId?:string;messages:SourceMessage[]}>(`/messages/context/${encodeURIComponent(citation.messageId)}`,{
      signal:controller.signal,headers:{'X-Server-Id':serverId},params:{before:0,after:0,...(citation.messageId.length===8?{channelId:decision.channelId}:{})}
    }).then(({data})=>{
      if(controller.signal.aborted)return;
      const full=data.targetMessageId??citation.messageId;
      const msg=data.messages.find(m=>m.id===full && m.id.toLowerCase().startsWith(citation.messageId.toLowerCase()));
      setState({key,message:msg??null});
    }).catch(()=>{if(!controller.signal.aborted)setState({key,message:null});});
    return()=>controller.abort();
  },[key,userId,serverId,decision.channelId,citation.messageId]);
  if(state?.key!==key)return <p className="text-caption text-foreground-muted">正在读取方案…</p>;
  const msg=state.message;
  if(!msg)return <p data-testid="decision-evidence-unavailable" className="text-caption text-foreground-muted">这条方案消息无法读取。</p>;
  const images=citedImages(citation,msg.attachments);
  const label=images.length?'查看方案原图来源':'查看方案原文';
  return <div data-testid="decision-evidence-plan"><h3>方案</h3>
    {images.length>0&&<div className={images.length>1?'cc-cited-figures':undefined}>{images.map((image,index)=><SourceFigure key={image.id} images={images} index={index} label={label} scope={key}/>)}</div>}
    {!images.length && citation.attachmentId && <p className="text-caption text-foreground-muted">指明的图片不属于这条消息或不可用。</p>}
    {msg.content&&<div className="cc-decision-original" tabIndex={0} aria-label="方案原消息">
      {msg.senderName&&<header><strong>{msg.senderName}</strong>{msg.createdAt&&Number.isFinite(Date.parse(msg.createdAt))&&<time dateTime={msg.createdAt}>{new Date(msg.createdAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}</time>}</header>}
      <MessageMarkdownText parts={[{type:'text',text:msg.content}]}/>
    </div>}
    {msg.channelId&&<CenterSourceLink item={{channelId:msg.channelId,messageId:msg.id,label}}/>}
  </div>;
}
export function DecisionEvidence({decision,task}:{decision:Decision;task?:Task}){
  const action=decision.metadata.action;const references=decisionCitations(action);
  const reason='reason' in action&&typeof action.reason==='string'?shortUpdate(action.reason):'';
  const date=task?new Date(task.updatedAt):null;
  return <section data-testid="decision-evidence">
    {references.length?references.map(ref=><CitedPlan key={ref.messageId+'/'+(ref.attachmentId??'')} citation={ref} decision={decision}/>):<div data-testid="decision-evidence-plan"><h3>方案</h3><p>{task?.description?shortUpdate(task.description):'发起人尚未关联方案资料。'}</p></div>}
    {reason&&<div data-testid="decision-evidence-reason"><h3>决策说明</h3><p>{reason}</p></div>}
    {task?.claimedByName&&<small data-testid="decision-evidence-progress">{task.claimedByName} 负责{date&&Number.isFinite(+date)?` · ${date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})} 更新`:''}</small>}
  </section>;
}
