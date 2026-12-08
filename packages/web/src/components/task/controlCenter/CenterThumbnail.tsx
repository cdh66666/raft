import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import api from '../../../api/client';
import { useAuthStore } from '../../../store/authStore';
import { useServerStore } from '../../../store/serverStore';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import type { LightboxImage } from '../../../store/imageLightboxStore';
import { isHeicImageMimeType, normalizeImageMimeType } from '../../../utils/imageMimeTypes';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { fetchInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import type { CenterItem } from './controlCenterModel';
import { citedImages, decisionCitations } from './evidenceCitation';
import { hasPreview, selectReportPhoto, reportVersions } from './reportVersion';

type Attachment={id:string;filename?:string;mimeType?:string;sizeBytes?:number;rasterPreviewUrl?:string|null;thumbnailUrl?:string|null};
type SourceMessage={id:string;channelId?:string;content?:string;retracted?:boolean;attachments?:Attachment[]};
type Picture={url:string;filename:string;caption:string;animated:boolean;lightboxImage:LightboxImage};
type Preview={key:string;picture?:Picture;notice?:string;reference?:Picture};
const pending:Array<()=>void>=[];
let available=3;
async function limited<T>(read:()=>Promise<T>){
  if(available>0)available--;else await new Promise<void>(resume=>pending.push(resume));
  try{return await read();}finally{const next=pending.shift();if(next)next();else available++;}
}
async function picture(attachment: Attachment, caption: string, expanded: boolean): Promise<Picture | undefined> {
  const mimeType = normalizeImageMimeType(attachment.mimeType);
  const animated = mimeType === 'image/gif';
  const canShowOriginal = mimeType.startsWith('image/') && mimeType !== 'image/svg+xml' && !isHeicImageMimeType(mimeType);
  const previewUrl = attachment.rasterPreviewUrl || attachment.thumbnailUrl;
  // Expanded GIFs keep playing in place. Legacy images without a preview still display.
  const inlineUrl = canShowOriginal && (!previewUrl || (expanded && animated))
    ? await fetchInlineAttachmentUrl(attachment.id).catch(() => null)
    : null;
  const url = inlineUrl || previewUrl;
  if (!url) return undefined;
  const filename = attachment.filename || '进展附图';
  const lightboxImage: LightboxImage = {
    id: attachment.id,
    filename,
    mimeType,
    sizeBytes: attachment.sizeBytes ?? 0,
    thumbnailUrl: previewUrl,
    rasterPreviewUrl: attachment.rasterPreviewUrl,
    directUrl: inlineUrl || (!mimeType.startsWith('image/') ? url : undefined),
  };
  return {url, filename, animated, lightboxImage, caption: caption || (/[㐀-鿿]/u.test(filename) ? filename.replace(/\.(?:png|webp|jpe?g|avif)$/i, '') : '')};
}

/** Decision figures follow their citation. A versioned report uses the reviewed
 * attachment on that report; only unversioned task reports can fall back to earlier work. */
export function CenterThumbnail({item,expanded=false}:{item:CenterItem;expanded?:boolean}){
  const action=item.decision?.metadata.action;
  const citation=action?decisionCitations(action)[0]:undefined;
  const messageId=item.decision?citation?.messageId:item.report?.id;
  const attachmentId=item.decision?citation?.attachmentId:undefined;
  const channelId=item.decision?item.decision.channelId:item.report?.channelId;
  const taskHistory=Boolean(!item.decision&&item.task?.conversationChannelId&&item.task.conversationChannelId===channelId);
  const reportText=item.decision?'':item.report?.content??'';
  const userId=useAuthStore(s=>s.user?.id),serverId=useServerStore(s=>s.current?.id);
  const [revision,setRevision]=useState(0);
  const key=JSON.stringify([serverId,userId,messageId,attachmentId,channelId,taskHistory,revision,reportText]);
  const anchor=useRef<HTMLSpanElement>(null);
  const [preview,setPreview]=useState<Preview|null>(null);
  useEffect(()=>{const refresh=()=>{if(!document.hidden)setRevision(r=>r+1);};window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};},[]);
  useEffect(()=>subscribeMessageUpdated(m=>{if(messageId&&m.id.toLowerCase().startsWith(messageId.toLowerCase())&&m.channelId===channelId)setRevision(r=>r+1);}),[messageId,channelId]);
  useEffect(()=>{
    if(!messageId||!channelId||!userId||!serverId||!anchor.current)return;
    const stop=new AbortController();
    const visible=()=>!stop.signal.aborted&&useAuthStore.getState().user?.id===userId&&useServerStore.getState().current?.id===serverId;
    const publish=(value:Omit<Preview,'key'>)=>{if(visible())setPreview({key,...value});};
    const read=async()=>{
      if(!visible())return;
      const {data}=await api.get<{targetMessageId?:string;messages:SourceMessage[]}>(`/messages/context/${encodeURIComponent(messageId)}`,{
        signal:stop.signal,headers:{'X-Server-Id':serverId},params:{...(messageId.length===8?{channelId}:{}),before:taskHistory?10:0,after:0},
      });
      if(!visible())return;
      const expected=data.targetMessageId??messageId;
      const index=data.messages.findIndex(m=>m.id===expected&&m.id.toLowerCase().startsWith(messageId.toLowerCase()));
      if(index<0||data.messages[index].retracted)return;
      const source=data.messages[index];
      if(item.decision){
        const image=citedImages({messageId,attachmentId},source.attachments)[0];
        if(image)publish({picture:await picture(image,'',expanded)});return;
      }
      if(source.channelId && source.channelId!==channelId)return;
      const selection=selectReportPhoto(source.content??reportText,source.attachments??[]);
      if(selection.ambiguousReview){publish({notice:'有多个待审版本，请查看进展原文。'});return;}
      if(selection.pending){
        const badge=`待审 ${selection.pending}`;
        if(!selection.image){
          publish({notice:`${badge} 暂无图`});
          if(expanded&&selection.reference)publish({notice:`${badge} 暂无图`,reference:await picture(selection.reference,`线上 ${selection.published} 参考图`,false)});
          return;
        }
        const shown=await picture(selection.image,badge,expanded);
        publish(shown?{picture:shown}:{notice:`${badge} 图片暂时无法读取`});return;
      }
      const prior=taskHistory?data.messages.slice(0,index).reverse().filter(m=>m.channelId===channelId&&!m.retracted):[];
      const image=selection.image??prior.flatMap(m=>m.attachments??[]).find(hasPreview);
      if(image)publish({picture:await picture(image,'',expanded)});
    };
    const load=()=>{void limited(read).catch(()=>{const pending=reportVersions(reportText).pending;if(pending)publish({notice:`待审 ${pending} 图片暂时无法读取`});});};
    let observer:IntersectionObserver|undefined;
    if(typeof IntersectionObserver==='undefined')load();else{
      observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{rootMargin:'96px'});observer.observe(anchor.current);
    }
    return()=>{stop.abort();observer?.disconnect();};
  },[key,attachmentId,messageId,channelId,taskHistory,reportText,serverId,userId,expanded,Boolean(item.decision)]);
  if(!messageId||!channelId||!userId||!serverId)return null;
  const current=preview?.key===key?preview:null,shown=current?.picture;
  const open = (pic: Picture) => {
    if (useAuthStore.getState().user?.id !== userId || useServerStore.getState().current?.id !== serverId) return;
    const filename = pic.caption && pic.caption !== pic.filename ? `${pic.caption} · ${pic.filename}` : pic.filename;
    useImageLightboxStore.getState().open([{ ...pic.lightboxImage, filename }], 0);
  };
  return <span ref={anchor} className={expanded?'cc-report-art':'cc-thumb-probe'}>
    {expanded&&current?.notice&&<span className="cc-report-notice" data-testid="review-version-notice"><span>{current.notice}</span>{current.reference&&<button type="button" className="cc-source-link text-foreground-link underline" onClick={()=>open(current.reference!)}>查看{current.reference.caption}</button>}</span>}
    {shown&&(expanded?<button type="button" className="cc-hero-image" aria-label={shown.animated?'放大动图':'放大进展附图'} onClick={()=>open(shown)}><img src={shown.url} alt={shown.filename}/>{shown.caption&&<span className="cc-picture-name">{shown.caption}</span>}<span className={shown.animated?"cc-zoom cc-zoom-animation":"cc-zoom"} aria-hidden="true"><Maximize2 size={15}/>{shown.animated&&'放大动图'}</span></button>:<img src={shown.url} alt="" data-testid="center-thumbnail"/>)}
  </span>;
}
