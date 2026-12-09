import { useEffect, useState } from 'react';
import { useServerStore } from '../../../store/serverStore';
import { buildMessagePath } from '../../../utils/messagePath';
import { openMessagePlace, resolveMessagePlace, type MessagePlace } from '../../../utils/messagePlace';
import { formatTaskConversationParam } from '../../../utils/taskConversation';
import { useAppNavigate } from '../../../hooks/useAppNavigate';
import { shareableWebOrigin } from '../../../utils/desktopShell';

export interface CenterSourceLinkItem { channelId:string; messageId:string; label:string }
/** Read the destination from Raft, then give the person a genuine copyable href behind a short, human-readable name. */
export function CenterSourceLink({item}:{item:CenterSourceLinkItem}) {
  const server=useServerStore(s=>s.current); const epoch=useServerStore(s=>s.serverEpoch);const nav=useAppNavigate();
  const key=JSON.stringify([server?.id,epoch,item.channelId,item.messageId]);
  const [target,setTarget]=useState<{key:string;place:MessagePlace}|null>(null);
  useEffect(()=>{
    if(!server?.id||!item.channelId||!item.messageId)return;
    let alive=true;void resolveMessagePlace(item.channelId,item.messageId).then(place=>{if(alive)setTarget({key,place});}).catch(()=>{});
    return()=>{alive=false;};
  },[key,server?.id,item.channelId,item.messageId]);
  const place=target?.key===key?target.place:null;
  if(!server?.slug||!place)return <span>{item.label}</span>;
  const base=`/s/${encodeURIComponent(server.slug)}`;
  let path:string;
  if(place.kind==='thread')path=buildMessagePath(base,place.parentChannelId,place.messageId,{routeKind:place.parentRouteKind,threadParentMessageId:place.parentMessageId});
  else if(place.kind==='task'){
    const params=new URLSearchParams({task:formatTaskConversationParam(place.parentChannelId,place.taskId)});
    if(place.messageId)params.set('msg',place.messageId);
    path=`${base}/${place.parentRouteKind}/${place.parentChannelId}?${params}`;
  } else path=buildMessagePath(base,place.channelId,place.messageId,{routeKind:place.kind});
  return <a href={new URL(path,shareableWebOrigin()||window.location.origin).href} className="cc-source-link text-foreground-link underline underline-offset-2" data-testid="center-source-link" onClick={event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();openMessagePlace(place,nav);
  }}>{item.label}</a>;
}
