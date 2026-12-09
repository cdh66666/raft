import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { MobileNavItem, MobileNavLabel } from '@botiverse/raft-ui';
import { LayoutGrid } from 'lucide-react';
import Tooltip from '../../ui/Tooltip';
import { useAuthStore } from '../../../store/authStore';
import { useServerStore } from '../../../store/serverStore';
import { RailTabButton } from '../../layout/RailTabButton';
export const OPEN_CENTER_EVENT='raft:open-task-center';
export function CenterHeaderTrigger(_props:{testId?:string}){return null;}

const attention=new Map<string,number>();
const attentionListeners=new Set<()=>void>();
const subscribeAttention=(notify:()=>void)=>{attentionListeners.add(notify);return()=>{attentionListeners.delete(notify);};};
export function setCenterAttention(serverId:string,userId:string,count:number){
  const key=JSON.stringify([serverId,userId]);if((attention.get(key)??0)===count)return;
  if(count)attention.set(key,count);else attention.delete(key);
  attentionListeners.forEach(notify=>notify());
}
export function CenterNavigationEntry(_props:{mobile?:boolean}){return null;}
function CenterNavigationEntryUnused({mobile=false}:{mobile?:boolean}){
  const server=useServerStore(s=>s.current?.id),user=useAuthStore(s=>s.user?.id);
  const count=useSyncExternalStore(subscribeAttention,()=>attention.get(JSON.stringify([server,user]))??0,()=>0);
  const open=()=>window.dispatchEvent(new Event(OPEN_CENTER_EVENT));
  const label=count?`中控台，${count} 项待决定`:'中控台';
  if(mobile)return <MobileNavItem selected={false} onClick={open} aria-label={label} data-pending-count={count} data-testid="mobile-tab-control-center"><span className="relative"><LayoutGrid size={19}/>{count>0&&<span aria-hidden="true" className="absolute right-0 top-0 size-2 rounded-full bg-foreground"/>}</span><MobileNavLabel>中控台</MobileNavLabel></MobileNavItem>;
  return <RailTabButton icon={<LayoutGrid size={18}/>} label="中控台" data-pending-count={count} showDot={count>0} dotTooltip={label} active={false} onClick={open} testId="left-rail-control-center"/>;
}

type SlotKind = 'activity' | 'side' | 'phone' | 'task-detail';
type Host = { kind: SlotKind; node: HTMLDivElement };
const hosts = new Set<Host>();
const listeners = new Set<() => void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
function current(){const slots=[...hosts];return slots.find(h=>h.kind==='task-detail') ?? slots.find(h=>h.kind==='activity') ?? slots.find(h=>h.kind==='phone') ?? slots[0] ?? null;}
export const useCenterWorkspaceSlot=()=>useSyncExternalStore(subscribe,current,()=>null);

/** Left-edge resize for the embedded task panel in chat. Fullscreen never mounts this. */
function SideResize({hostRef}:{hostRef:{current:HTMLDivElement|null}}){
  useEffect(()=>{
    const host=hostRef.current;if(!host)return;
    const KEY='raft.center.sideWidth',MIN=320;
    const max=()=>Math.min(720,Math.round(window.innerWidth*0.6));
    const apply=(w:number)=>{host.style.setProperty('--cc-side-w',`${w}px`);};
    let stored=0;try{stored=Number(localStorage.getItem(KEY))||0;}catch{}
    if(stored&&window.innerWidth>=900)apply(Math.min(Math.max(stored,MIN),max()));
    const onResize=()=>{
      if(window.innerWidth<900){host.style.removeProperty('--cc-side-w');return;}
      if(stored)apply(Math.min(Math.max(stored,MIN),max()));
    };
    const handle=host.querySelector<HTMLElement>('.cc-side-resize');
    if(!handle)return;
    let dragging=false,startX=0,startW=0;
    const down=(e:PointerEvent)=>{
      if(window.innerWidth<900)return;
      dragging=true;startX=e.clientX;startW=host.getBoundingClientRect().width;
      handle.setPointerCapture(e.pointerId);e.preventDefault();
    };
    const move=(e:PointerEvent)=>{
      if(!dragging)return;
      const w=Math.min(Math.max(startW+(startX-e.clientX),MIN),max());
      stored=w;apply(w);
    };
    const up=()=>{
      if(!dragging)return;dragging=false;
      try{localStorage.setItem(KEY,String(Math.round(host.getBoundingClientRect().width)));}catch{}
    };
    window.addEventListener('resize',onResize);
    handle.addEventListener('pointerdown',down);
    handle.addEventListener('pointermove',move);
    handle.addEventListener('pointerup',up);
    handle.addEventListener('pointercancel',up);
    return()=>{
      window.removeEventListener('resize',onResize);
      handle.removeEventListener('pointerdown',down);
      handle.removeEventListener('pointermove',move);
      handle.removeEventListener('pointerup',up);
      handle.removeEventListener('pointercancel',up);
    };
  },[hostRef]);
  return <style>{`.cc-side-resize{position:absolute;left:-3px;top:0;bottom:0;width:6px;cursor:col-resize;z-index:6;touch-action:none;display:none;border-radius:3px}.cc-host-side:has(.cc-shell) .cc-side-resize{display:block}.cc-host-side:has(.cc-shell){flex:0 0 var(--cc-side-w,clamp(320px,39%,570px))!important;width:var(--cc-side-w,auto)!important}.cc-side-resize:hover,.cc-side-resize:active{background:color-mix(in srgb,var(--accent,currentColor) 30%,transparent)}`}</style>;
}

/** The host lives inside the existing Raft shell. It never takes over global navigation. */
export function CenterWorkspaceSlot({kind,children}:{kind:SlotKind;children?:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  const outer=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    if(!ref.current)return;
    const host={kind,node:ref.current};hosts.add(host);listeners.forEach(f=>f());
    return()=>{hosts.delete(host);listeners.forEach(f=>f());};
  },[kind]);
  return <div ref={outer} className={`cc-host cc-host-${kind}`} data-center-host={kind}>
    {children&&<div className="cc-host-base">{children}</div>}
    <div ref={ref} className="cc-host-mount"/>
    {kind==='side'&&<><SideResize hostRef={outer}/><div className="cc-side-resize" role="separator" aria-orientation="vertical" aria-label="调整任务进展面板宽度" data-testid="center-side-resize"/></>}
  </div>;
}
