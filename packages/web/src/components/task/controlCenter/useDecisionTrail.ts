import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActionCardMetadata } from '@botiverse/raft-shared';
import { isActionCardReadOnlyInServer } from '@botiverse/raft-shared';
import api from '../../../api/client';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { pendingFor, type Decision } from '../../actions/pendingDecisionQueue';

type Pointer=Pick<Decision,'id'|'channelId'|'parentChannelId'|'parentMessageId'|'taskId'|'createdAt'> & {batch?:string};
type Trail={lastId:string|null; entries:Pointer[]};
const MAX_HISTORY=40;
const UUID=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
function pointer(d:Decision):Pointer {const {id,channelId,parentChannelId,parentMessageId,taskId,createdAt}=d;return {id,channelId,parentChannelId,parentMessageId,taskId,createdAt};}
function read(key:string):Trail {
  try {
    const data=JSON.parse(localStorage.getItem(key)??'null');
    if(Array.isArray(data?.entries)){
      const entries:Pointer[]=data.entries.filter((p:Pointer|null)=>p && UUID.test(p.id) && UUID.test(p.channelId) && UUID.test(p.parentChannelId) && Date.parse(p.createdAt)>Date.now()-30*86400000).slice(-MAX_HISTORY);
      return {entries,lastId:entries.some(p=>p.id===data.lastId)?data.lastId:null};
    }
  }catch{/* A blocked storage area leaves in-session navigation available. */}
  return {entries:[],lastId:null};
}
function isOwnReceipt(meta:ActionCardMetadata|undefined,userId:string,serverId:string){
  if(!meta||meta.kind!=='action-card'||meta.state!=='executed'||!meta.result||isActionCardReadOnlyInServer(meta.sourceServerId,serverId))return false;
  const a=meta.action;
  return (a.type==='question:ask'||a.type==='request:prepare')&&a.addressee?.kind==='user'&&a.addressee.userId===userId &&
    (meta.result.kind==='question-answers'?meta.result.answeredBy.userId===userId:meta.executedByUserId===userId);
}
/** The parent mounts this hook below a server/user boundary. Persist navigation pointers only.
 * The original message, read with the viewer's permissions, supplies all historical answers. */
export function useDecisionTrail(serverId:string,userId:string,pending:readonly Decision[]){
  const key=`raft.review-trail.v1.${serverId}.${userId}`;
  const [saved,setSaved]=useState<Trail>(()=>read(key));
  const [reviewed,setReviewed]=useState<ReadonlyMap<string,Decision>>(()=>new Map());
  const latest=useRef({saved,pending});latest.current={saved,pending};
  const changes=useRef(0);
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved));}catch{}},[saved,key]);
  useEffect(()=>{
    if(!pending.length)return;
    setSaved(old=>{
      const known=new Set(old.entries.map(p=>p.id));
      const overlap=old.entries.find(p=>pending.some(d=>d.id===p.id));
      const batch=overlap?.batch??overlap?.id??pending[0].id;
      const additions=pending.filter(d=>!known.has(d.id)).map(d=>({...pointer(d),batch}));
      if(!additions.length)return old;
      const entries=[...old.entries,...additions];
      // Keep live cards independent of the cap for historical receipts.
      const live=new Set(pending.map(d=>d.id));const keep=new Set(entries.filter(p=>!live.has(p.id)).slice(-MAX_HISTORY).map(p=>p.id));
      return {...old,entries:entries.filter(p=>live.has(p.id)||keep.has(p.id))};
    });
  },[pending]);
  const remember=useCallback((id:string)=>{setSaved(old=>old.lastId===id||!old.entries.some(p=>p.id===id)?old:{...old,lastId:id});},[]);
  useEffect(()=>{
    const stop=new AbortController();let version=0;
    function drop(id:string){
      setReviewed(old=>{if(!old.has(id))return old;const map=new Map(old);map.delete(id);return map;});
      setSaved(old=>!old.entries.some(p=>p.id===id)?old:{entries:old.entries.filter(p=>p.id!==id),lastId:old.lastId===id?null:old.lastId});
    }
    async function refresh(){
      if(document.hidden)return;
      const seq=++version,rev=changes.current;
      const live=new Set(latest.current.pending.map(d=>d.id));
      const past=latest.current.saved.entries.filter(p=>!live.has(p.id));
      // On a new access check a failed read no longer qualifies a receipt for display.
      const seen=new Map<string,Decision>();const invalid:string[]=[];
      for(let i=0;i<past.length;i+=4){
        if(stop.signal.aborted||seq!==version||rev!==changes.current)return;
        await Promise.all(past.slice(i,i+4).map(async p=>{
          try{
            const {data}=await api.get<{messages:Array<{id:string;channelId?:string;actionMetadata?:ActionCardMetadata}>}>(`/messages/context/${p.id}`,{headers:{'X-Server-Id':serverId},params:{channelId:p.channelId,before:0,after:0},signal:stop.signal});
            const meta=data.messages.find(m=>m.id===p.id&&(!m.channelId||m.channelId===p.channelId))?.actionMetadata;
            if(meta&&isOwnReceipt(meta,userId,serverId))seen.set(p.id,{...p,place:'已答记录',metadata:meta});
            else if(!pendingFor(meta,userId,serverId))invalid.push(p.id);
          }catch(e){const code=(e as {response?:{status?:number}}).response?.status;if(code===403||code===404)invalid.push(p.id);}
        }));
      }
      if(stop.signal.aborted||seq!==version||rev!==changes.current)return;
      setReviewed(seen);for(const id of invalid)drop(id);
    }
    const off=subscribeMessageUpdated(m=>{
      const d=latest.current.pending.find(i=>i.id===m.id);const p=d??latest.current.saved.entries.find(i=>i.id===m.id);
      if(!p||!m.actionMetadata||m.actionMetadata.kind!=='action-card')return;
      changes.current++;const meta=m.actionMetadata as ActionCardMetadata;
      if(isOwnReceipt(meta,userId,serverId))setReviewed(old=>new Map(old).set(p.id,{...p,place:d?.place??'已答记录',metadata:meta}));
      else if(!pendingFor(meta,userId,serverId))drop(m.id);
    });
    void refresh();const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{stop.abort();off();clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[key,serverId,userId]);
  const ids=useMemo(()=>{
    const known=new Set([...pending.map(d=>d.id),...reviewed.keys()]);
    const origin=saved.entries.find(p=>p.id===saved.lastId&&known.has(p.id))??saved.entries.find(p=>pending.some(d=>d.id===p.id));
    const batch=origin?.batch;
    const entries=saved.entries.filter(p=>known.has(p.id)&&(!batch||!p.batch||p.batch===batch));
    const recorded=new Set(saved.entries.map(p=>p.id));
    return [...entries.map(p=>p.id),...pending.filter(d=>!recorded.has(d.id)).map(d=>d.id)];
  },[pending,reviewed,saved]);
  return {ids,lastId:saved.lastId,reviewed,remember};
}
