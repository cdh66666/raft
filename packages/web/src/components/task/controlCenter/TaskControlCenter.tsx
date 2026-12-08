import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Circle,
  Clock3,
  Inbox,
  LayoutGrid,
  X,
} from "lucide-react";
import { useMatch, useLocation, useNavigate } from "react-router-dom";
import {createPortal} from 'react-dom';
import {OPEN_CENTER_EVENT,setCenterAttention,useCenterWorkspaceSlot} from './CenterWorkspaceSlot';
import { Badge, Button, Checkbox, PanelAction, PanelActions, PanelHeaderContent, PanelSectionHeader, PanelTitle, SegmentedControl, SegmentedControlItem, SegmentedControlLabel } from "@botiverse/raft-ui";
import { subscribeMessageUpdated } from "../../../store/messageUpdatedApply";
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { Suspense as ActionCardSuspense } from "react";
import { lazyPanel } from "../../../boot/deferredUi";
const ActionCard = lazyPanel(() => import("../../actions/ActionCard").then((mod) => ({ default: mod.ActionCard })));
import {
  watchPendingDecisions,
  type Decision,
} from "../../actions/pendingDecisionQueue";
import { useOpenTask } from "../useOpenTask";
import { useTaskConversationTask } from "../useTaskConversationTask";
import {
  collectReports,
  centerItems,
  sourceKey,
  type CenterItem,
  type ReportIndex,
} from "./controlCenterModel";
import { useControlCenterBoard } from "./useControlCenterBoard";
import { useTaskRuns } from "./useTaskRuns";
import { TaskAdvance } from "./TaskAdvance";
import {
  AgentCapacity,
  TaskResources,
  useTaskPriorities,
  useOwnerStates,
} from "./TaskResources";
import { DecisionEvidence } from "./DecisionEvidence";
import { DecisionThreadContext } from "./DecisionThreadContext";
import { CenterThumbnail } from './CenterThumbnail';
import MarkdownContent from '../../markdown/MarkdownContent';
import { briefMarkdown, taskBrief } from './TaskBrief';
import { TaskOriginalMessages } from './TaskOriginalMessages';
import { TaskLoadMeter } from './TaskLoadMeter';
import { TaskStudio } from './TaskStudio';
import { useNativeTimeHost } from './TaskTimeSlot';
import { ProjectReposPage } from './ProjectReposPage';
import { timelineRows } from './timelineRows';
import { TaskStageStrip } from './TaskStageStrip';
import { stageReportsFor } from './stageReportsFor';
import { ReviewQueue } from './ReviewQueue';
import { useHorizontalBrowse } from './useHorizontalBrowse';
import { CenterQuestionContext } from './DecisionPager';
import { CenterSourceLink } from './CenterSourceLinks';
import { useDecisionTrail } from './useDecisionTrail';
import { displayCardMetadata, shortUpdate } from './centerDisplayText';
import "./controlCenter.css";

type View = { mode: "closed" | "board" } | { mode: "focus"; key: string };
type Seen = Record<string, { signal: string; version: number }>;
function readSeen(key: string): Seen {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([k, v]) =>
          /^(task|decision):/.test(k) &&
          v &&
          typeof v.signal === "string" &&
          typeof v.version === "number",
      ),
    );
  } catch {
    return {};
  }
}
function stamp(iso: string) {
  const date = new Date(iso);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString("zh-CN", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";
}
function iconFor(state: CenterItem["state"]) {
  return state === "running"
    ? Activity
    : state === "decision" || state === "human"
      ? Inbox
      : state === "done"
        ? Check
        : state === "unclaimed"
          ? Circle
          : Clock3;
}
function StateLabel({ item, label }: { item: CenterItem; label?: string }) {
  const Icon = iconFor(item.state);
  return (
    <Badge appearance="soft" variant={item.state==='running'?'busy':item.state==='decision'||item.state==='human'?'warning':item.state==='done'?'success':'muted'}>
      <Icon size={12} aria-hidden="true" />
      {label ?? item.stateLabel}
    </Badge>
  );
}
function canInterrupt() {
  const el = document.activeElement;
  if (
    document.hidden ||
    document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not(.cc-shell)')
  )
    return false;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    return !el.value.trim();
  return !(
    el instanceof HTMLElement &&
    el.isContentEditable &&
    el.textContent?.trim()
  );
}
export function TaskControlCenter({
  serverId,
  userId,
  handle,
}: {
  serverId: string;
  userId: string;
  handle: string;
}) {
  const storageKey = `raft.controlCenter.handled.v1.${serverId}.${userId}`;
  const [seen, setSeen] = useState<Seen>(() => readSeen(storageKey));
  // New arrivals interrupt once. Previously reported work stays in the board; open decisions surface on first visit.
  const [initialSince] = useState(() => {
    const now = Date.now();
    try {
      const key = storageKey + ".start";
      const saved = Number(localStorage.getItem(key));
      if (saved > 0 && saved <= now) return saved;
      localStorage.setItem(key, String(now));
      return now;
    } catch {
      return now;
    }
  });
  const [sessionStartedAt]=useState(Date.now);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const trail = useDecisionTrail(serverId,userId,decisions);
  const [reports, setReports] = useState<ReportIndex>(() => new Map());
  const nativeTimeHost=useNativeTimeHost();
  const [boardTab,setBoardTab]=useState<'projects'|'tasks'|'people'|'history'>('tasks');
  const openTask = useOpenTask();
  const host=useCenterWorkspaceSlot();
  const location=useLocation();
  const navigate=useNavigate();
  const onActivity=Boolean(useMatch('/s/:serverSlug/activity/*'));
  const params=new URLSearchParams(location.search);
  const focusLink=onActivity&&params.get('center')==='focus'&&!['open','thread','task','msg'].some(k=>params.has(k));
  const [fullScreen,setFullScreen]=useState(focusLink);
  useEffect(()=>{
    setCenterAttention(serverId,userId,decisions.length);
    return ()=>setCenterAttention(serverId,userId,0);
  },[serverId,userId,decisions.length]);
  const fullTrigger=useRef<HTMLElement|null>(null);
  function enterFullScreen(){if(!fullScreen)fullTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setFullScreen(true);}
  const [view, setView] = useState<View>(
    focusLink ? { mode: "board" } : { mode: "closed" },
  );
  const board=useControlCenterBoard(serverId,false,!onActivity||fullScreen||Boolean(nativeTimeHost));
  const priorities=useTaskPriorities(serverId,userId,board.tasks);
  const runtimeTasks = useMemo(
    () =>
      board.tasks.map((t) =>
        t.sourceRecorded !== false && t.sourceMessageId
          ? {
              ...t,
              sourceThreadId: reports.get(
                sourceKey(t.channelId, t.sourceMessageId),
              )?.channelId,
            }
          : t,
      ),
    [board.tasks, reports],
  );
  const ownerStates=useOwnerStates(serverId,(view.mode!=='closed'||Boolean(nativeTimeHost))&&board.status==='ready');
  function ownerUnavailable(t: CenterItem['task']) {
    return Boolean(t && t.status!=='done' && t.status!=='closed' && t.claimedByType==='agent' && t.claimedById && ownerStates.get(t.claimedById)==='unavailable');
  }
  const runs = useTaskRuns(
    runtimeTasks,
    (view.mode !== "closed"||Boolean(nativeTimeHost)) && board.status === "ready",
  );
  const [all, setAll] = useState(()=>{try{return localStorage.getItem(storageKey+'.scope')!=='mine';}catch{return true;}});
  const [pendingOnly,setPendingOnly]=useState(false);
  const [detailTab,setDetailTab]=useState<'work'|'source'>('work');
  const [pausedSignals, setPausedSignals] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [expandReports, setExpandReports] = useState(() => {
    try {
      return localStorage.getItem(storageKey + ".expandReports") === "true";
    } catch {
      return false;
    }
  });
  const [, wake] = useState(0);
  const routeKey=location.pathname+location.search;
  const previousRoute=useRef(routeKey);
  const openCenter=useCallback(()=>{
    enterFullScreen();
    if(trail.lastId && trail.ids.includes(trail.lastId) && (!decisions.length || decisions.some(d=>d.id===trail.lastId)))setView({mode:'focus',key:`decision:${trail.lastId}`});
    else if(decisions.length)setView({mode:'focus',key:`decision:${decisions[0].id}`});
    else setView({mode:'board'});
  },[trail.lastId,trail.ids,fullScreen,decisions]);
  useEffect(()=>{window.addEventListener(OPEN_CENTER_EVENT,openCenter);return()=>window.removeEventListener(OPEN_CENTER_EVENT,openCenter);},[openCenter]);
  useEffect(
    () =>
      watchPendingDecisions(userId, handle, serverId, setDecisions, (hits) =>
        setReports((r) => collectReports(r, hits)),
      ),
    [userId, handle, serverId],
  );
  useEffect(() => {
    const resume = () => wake((n) => n + 1);
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) setSeen(readSeen(storageKey));
    };
    window.addEventListener("storage", sync);
    document.addEventListener("focusout", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("focusout", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [storageKey]);
  const items = useMemo(
    () => centerItems(board.tasks, reports, decisions, runs, userId),
    [board.tasks, reports, decisions, runs, userId],
  );
  const autoItems = items.filter(
    (item) =>
      item.relevant &&
      item.signal &&
      (item.decision ||
        (board.status === "ready" && item.version >= initialSince)) &&
      (!seen[item.key] ||
        seen[item.key].version < item.version ||
        (seen[item.key].version === item.version &&
          seen[item.key].signal !== item.signal)),
  );
  autoItems.sort((a, b) => priorities.compare(a.task?.id, b.task?.id));
  // A pending decision interrupts (#65: 拍板 must jump out); ordinary task
  // progress and reports wait for someone to open the center.
  const next = autoItems.find((i) => i.decision && !pausedSignals.has(`${i.key}/${i.signal}`));
  const historyItems=useMemo(()=>centerItems(board.tasks,reports,[...trail.reviewed.values()],runs,userId).filter(i=>i.decision),[board.tasks,reports,trail.reviewed,runs,userId]);
  const current = view.mode==='focus' ? items.find(i=>i.key===view.key) ?? historyItems.find(i=>i.key===view.key) : undefined;
  const answered=Boolean(current?.decision && trail.reviewed.has(current.decision.id));
  const focusDecision=useCallback((id:string)=>setView({mode:'focus',key:`decision:${id}`}),[]);
  const activeId=current?.decision?.id;
  useEffect(()=>setDetailTab('work'),[current?.key]);
  useEffect(()=>{if(activeId && trail.lastId!==activeId)trail.remember(activeId);},[activeId,trail.lastId,trail.remember]);
  const cardMetadata=useMemo(()=>current?.decision ? displayCardMetadata(current.decision.metadata) : undefined,[current?.decision?.metadata]);
  const byTask = new Map<string, CenterItem[]>();
  for (const i of items) {
    if (!i.task || !i.decision) continue;
    const siblings = byTask.get(i.task.id) ?? [];
    siblings.push(i);
    byTask.set(i.task.id, siblings);
  }
  const siblings = current?.task ? byTask.get(current.task.id) ?? [] : [];
  const full = useTaskConversationTask({
    taskId: current?.task?.id,
    parentChannelId: current?.task?.channelId,
  });
  const task =
    full?.id === current?.task?.id ? (full ?? current?.task) : current?.task;
  useEffect(() => {
    if (view.mode === "focus") {
      if (
        !current &&
        (view.key.startsWith("decision:") || board.status === "ready")
      )
        setView({ mode: "board" });
      return;
    }
    const inConversation=/^\/s\/[^/]+\/(?:channel|dm)\/[^/]+\/?$/.test(location.pathname);
    // Existing work belongs on its explicit entry. A genuinely new event can
    // interrupt a conversation; visiting Home, Activity or another tab cannot.
    const allowAuto=(sessionStartedAt<0) && (fullScreen || (inConversation && next && next.version>=sessionStartedAt));
    if (host && allowAuto && previousRoute.current===routeKey && next && canInterrupt()) {
      const resume=autoItems.find(i=>i.decision?.id===trail.lastId && !pausedSignals.has(`${i.key}/${i.signal}`));
      setView({mode:'focus',key:resume?.key??next.key});
    }
  });
  useLayoutEffect(()=>{
    if(previousRoute.current===routeKey)return;
    previousRoute.current=routeKey;
    setFullScreen(focusLink);
    setPausedSignals(new Set(autoItems.map(i=>`${i.key}/${i.signal}`)));
    setView({mode:focusLink?'board':'closed'});
  },[routeKey,focusLink,autoItems]);
  const acknowledge = useCallback(
    (item?: CenterItem) => {
      if (!item?.signal) return;
      setSeen((old) => {
        const merged = {...old};
        for (const [id, record] of Object.entries(readSeen(storageKey))) {
          if (!merged[id] || merged[id].version <= record.version) merged[id] = record;
        }
        if (!merged[item.key] || merged[item.key].version <= item.version) {
          merged[item.key] = {signal:item.signal,version:item.version};
        }
        const kept = Object.fromEntries(
          Object.entries(merged).filter(
            ([, v]) => v.version > Date.now() - 32 * 86400000,
          ),
        );
        try {
          localStorage.setItem(storageKey, JSON.stringify(kept));
        } catch {}
        return kept;
      });
    },
    [storageKey],
  );
  useEffect(
    () =>
      subscribeMessageUpdated((message) => {
        if (
          message.actionMetadata?.kind !== "action-card" ||
          message.actionMetadata.state !== "executed"
        )
          return;
        const item = items.find((i) => i.decision?.id === message.id);
        if(item && view.mode==='focus' && view.key===item.key){
          const at=trail.ids.indexOf(message.id);
          const after=[...trail.ids.slice(at+1),...trail.ids.slice(0,Math.max(0,at))];
          const following=after.find(id=>decisions.some(d=>d.id===id));
          if(following)focusDecision(following); else setView({mode:'board'});
        }
        if (!item?.task) return;
        const key = `task:${item.task.id}`,
          version = Date.now();
        acknowledge({ ...item, key, signal: "answered", version });
      }),
    [items, acknowledge, view, trail.ids, decisions,focusDecision],
  );
  function back(mode: "closed" | "board") {
    if(mode==='closed'){
      setFullScreen(false);
      if(focusLink){const search=new URLSearchParams(location.search);search.delete('center');navigate({pathname:location.pathname,search:search.toString(),hash:location.hash},{replace:true,state:location.state});}
    }
    acknowledge(current);
    setPausedSignals(new Set(autoItems.map((i) => `${i.key}/${i.signal}`)));
    setView({ mode });
  }
  function advance(item: CenterItem) {
    acknowledge({...item,signal:'replied',version:Date.now()});
    setView({ mode: "board" });
  }
  const returnRef = useRef<HTMLElement | null>(null);
  const shell = useRef<HTMLElement>(null);
  const browse=useHorizontalBrowse(stepReview);
  function stepReview(direction:number){if(!activeId)return;const pos=trail.ids.indexOf(activeId);const id=pos>=0?trail.ids[pos+direction]:null;if(id)focusDecision(id);}
  const showing = view.mode !== "closed";
  useEffect(() => {
    if (!showing) return;
    const focus = document.activeElement;
    returnRef.current = focus instanceof HTMLElement ? focus : null;
    shell.current?.focus({ preventScroll: true });
    return () => {
      if (returnRef.current?.isConnected)
        returnRef.current.focus({ preventScroll: true });
    };
  }, [showing]);
  useLayoutEffect(()=>{
    const el=shell.current;
    if(!el||!showing||fullScreen)return;
    const nav=el.ownerDocument.querySelector<HTMLElement>('[data-testid="mobile-tab-bar"]');
    const measure=()=>{
      const box=el.getBoundingClientRect(),bar=nav?.getBoundingClientRect();
      const overlap=bar&&bar.width>0&&bar.height>0&&bar.right>box.left&&bar.left<box.right?Math.max(0,Math.min(box.bottom,bar.bottom)-Math.max(box.top,bar.top)):0;
      el.style.setProperty('--cc-nav-overlap',`${Math.ceil(overlap)}px`);
    };
    measure();const observer=new ResizeObserver(measure);observer.observe(el);if(nav)observer.observe(nav);
    window.addEventListener('resize',measure);
    return()=>{observer.disconnect();window.removeEventListener('resize',measure);el.style.removeProperty('--cc-nav-overlap');};
  },[showing,fullScreen,host,routeKey]);
  const fullHost=host?.node.closest<HTMLElement>('[role="dialog"],dialog[open]')??host?.node.closest<HTMLElement>('[data-testid="task-thread-modal"]')??document.body;
  useLayoutEffect(()=>{
    if(!fullScreen||!showing||!host)return;
    const workspace=document.querySelector<HTMLElement>('[data-slot="app-shell-root"]');
    const previousInert=workspace?.inert;
    const translate=fullHost.style.getPropertyValue('translate');
    const priority=fullHost.style.getPropertyPriority('translate');
    if(fullHost===document.body && workspace)workspace.inert=true;
    else if(fullHost!==document.body){
      fullHost.dataset.centerFullParent='true';
      // The native dialog's layered !important translate normally centers it.
      // Full focus uses the viewport origin, then restores the original positioning.
      fullHost.style.setProperty('translate','none','important');
    }
    shell.current?.focus({preventScroll:true});
    return()=>{
      if(fullHost===document.body && workspace)workspace.inert=previousInert??false;
      else if(fullHost!==document.body){
        delete fullHost.dataset.centerFullParent;
        if(translate)fullHost.style.setProperty('translate',translate,priority);else fullHost.style.removeProperty('translate');
      }
      if(fullTrigger.current?.isConnected)fullTrigger.current.focus({preventScroll:true});
    };
  },[fullScreen,showing,fullHost,host]);
  const uniqueSource=(item:CenterItem)=>{const task=item.task;const source=task?.sourceMessageId??task?.hostMessageId;return Boolean(source && task && task.sourceRecorded!==false && board.status==='ready' && board.tasks.filter(t=>t.channelId===task.channelId&&t.sourceRecorded!==false&&(t.sourceMessageId??t.hostMessageId)===source).length===1);};
  const taskLoad=(item:CenterItem)=>{
    const t=item.task,workers=t?runs.get(t.id):undefined;
    const activeRuns=workers?.length??0;
    const owner=t?.claimedByType==='agent'&&t.claimedById?ownerStates.get(t.claimedById):undefined;
    return {activeRuns,confirmed:activeRuns>0||owner==='idle'||item.state==='done',availability:!activeRuns&&owner==='unavailable'?'offline' as const:undefined};
  };
  const filtered = items.filter((i) => all || i.relevant);
  function awaiting(i:CenterItem) {
    const receipt=seen[i.key];
    return Boolean(i.task && !i.decision && i.state!=='running' && i.state!=='done' && receipt && (['answered','replied'].includes(receipt.signal) || (i.state==='human' && receipt.signal===i.signal && Boolean(i.signal))) && receipt.version>=i.version);
  }
  function stateText(i: CenterItem) { return awaiting(i) ? (seen[i.key]?.signal==='replied'||seen[i.key]?.signal==='answered'?'已回复，等待新进展':'已看，等待新进展') : i.stateLabel; }
  const minute=Math.floor(Date.now()/60000);
  const timeRows=useMemo(()=>timelineRows(items,minute*60000),[items,minute]);
  const timeOrder=new Map(timeRows.map((t,index)=>[t.id,index]));
  const rows=filtered.filter(i=>!i.decision||!i.task||byTask.get(i.task.id)?.[0].key===i.key).sort((a,b)=>Number(Boolean(b.decision))-Number(Boolean(a.decision)) || priorities.compare(a.task?.id,b.task?.id) || (timeOrder.get(a.task?.id??'')??Infinity)-(timeOrder.get(b.task?.id??'')??Infinity));
  const nativeTimeline=nativeTimeHost?createPortal(<ProjectReposPage/>,nativeTimeHost.node):null;
  const lane=(i:CenterItem)=>i.decision||(i.state==='human'&&i.task?.claimedById===userId&&!awaiting(i))?'待你处理':i.state==='done'?'已完成':i.state==='running'?'正在推进':'其余在办';
  const studioRows=pendingOnly?rows.filter(i=>lane(i)==='待你处理'):rows;
  if(!host || (onActivity&&!fullScreen) || (previousRoute.current!==routeKey&&!focusLink))return nativeTimeline;
  if(!showing && host.kind==='task-detail')return nativeTimeline;
  if(!showing && host.kind==='side' && /\/(?:channel|dm)\//.test(location.pathname))return nativeTimeline;
  if (!showing) return <>{nativeTimeline}</>;
  return <>{nativeTimeline}{createPortal(
    <section
      className="cc-shell"
      role={fullScreen?'dialog':'region'} aria-modal={fullScreen||undefined} data-fullscreen={fullScreen||undefined} tabIndex={-1} ref={shell}
      aria-label="任务中控台"
      data-testid="task-control-center"
      {...(activeId?browse:{})}
      onKeyDown={(e) => {
        if(e.defaultPrevented||useImageLightboxStore.getState().isOpen||Array.from(document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"]')).some(dialog=>!dialog.contains(shell.current)))return;
        if(activeId && !e.altKey&&!e.ctrlKey&&!e.metaKey && (e.key==='ArrowLeft'||e.key==='ArrowRight')&&!(e.target as HTMLElement).closest('input,textarea,select,form,[role=radio],[contenteditable=true]')){e.preventDefault();stepReview(e.key==='ArrowLeft'?-1:1);return;}
        if (e.key === 'Escape') {
          e.stopPropagation();
          back(fullScreen?'closed':view.mode==='focus'?'board':'closed');
        }
      }}
    >
      <PanelSectionHeader data-tab-root-bar="" className={fullScreen?"cc-panel-head frame-decor-top":"cc-panel-head"}>
        <PanelHeaderContent><PanelTitle render={<h1>{view.mode==='focus'?'任务进展':fullScreen?'中控台':'任务图板'}</h1>} />{view.mode==='board'&&<span className="font-mono text-mono-meta text-foreground-hint">{rows.length} 项</span>}</PanelHeaderContent>
        <PanelActions>
          {!fullScreen&&<Button type="button" variant="ghost" size="sm" onClick={enterFullScreen} aria-label="进入全屏中控台">全屏</Button>}
          {view.mode==='focus' && <Button type="button" variant="ghost" size="sm" onClick={()=>setDetailTab(t=>t==='work'?'source':'work')}>{detailTab==='work'?'详情':'返回任务'}</Button>}
          {view.mode === "focus" && (
            <Button type="button" variant="ghost" size="md" onClick={() => back("board")}>
              <ArrowLeft aria-hidden="true" />返回队列
              {decisions.length > 1 && <span className="font-mono text-mono-meta">{decisions.length}</span>}
            </Button>
          )}
          {fullScreen?<Button type="button" variant="ghost" size="sm" aria-label="收起中控台" onClick={()=>back('closed')}><X aria-hidden="true"/>退出专注</Button>:<PanelAction onClick={()=>back('closed')} aria-label="收起中控台"><X aria-hidden="true"/></PanelAction>}
        </PanelActions>
      </PanelSectionHeader>
      {view.mode==='focus' && activeId && <ReviewQueue ids={trail.ids} selected={activeId} onSelect={focusDecision} answered={answered}/>}
      {view.mode === "focus" && current && (
        <main
          className={`cc-work${current.decision ? " cc-review" : ""}`}
          key={current.key}
          data-testid="center-focus" data-pane={detailTab}
        >
          <div className="cc-meta">
            {current.task?.channelName || shortUpdate(current.place)}
            {current.decision?<StateLabel item={current} label={answered?'已答 · 可回看':stateText(current)} />:<TaskLoadMeter input={taskLoad(current)} inspect/>}
          </div>
          <h2 className="cc-task-title text-headline font-bold text-foreground">{shortUpdate(current.decision?current.title:current.task?.title || current.title)}</h2>
          <div className="cc-columns">
            <div className="cc-doc">
              {current.decision ? <DecisionEvidence decision={current.decision} task={task}/> : <CenterThumbnail item={current} expanded/>}
              {task && detailTab==='source'&&<TaskStageStrip task={task} reports={stageReportsFor(current)} variant="detail"/>}
              {task&&!current.decision&&<TaskOriginalMessages task={task} report={current.report} uniqueSource={uniqueSource(current)}/>}
              {current.report && (current.decision||detailTab==='source') && (
                <section className="cc-section">
                  <h2>最近进展</h2>
                  <div className="cc-rich-text"><MarkdownContent source={detailTab==='source'?briefMarkdown(current.report.content):taskBrief(current.report.content,'').progress}/></div>
                  <CenterSourceLink item={{channelId:current.report.channelId,messageId:current.report.id,label:"查看这条进展"}}/>
                  <small>
                    {current.report.senderName} ·{" "}
                    {stamp(current.report.createdAt)}
                  </small>
                </section>
              )}
              {detailTab==='source' && current.decision && <DecisionThreadContext decision={current.decision}/>}
              {task && !current.decision && !current.report && (
                <p className="cc-empty">暂未取得这项任务的进展回复。</p>
              )}
            </div>
            <div className="cc-command">
              {current.decision && (
                <section className="cc-section cc-card">
                  <h2>{answered?'已答记录':'现在要决定'}</h2>
                  {siblings.length > 1 && <label className="cc-questions">本任务的待拍板项<select value={current.key} onChange={event=>setView({mode:'focus',key:event.target.value})}>{siblings.map(i=><option key={i.key} value={i.key}>{i.title}</option>)}</select></label>}
                  <CenterQuestionContext.Provider value={detailTab==='work'}><ActionCard
                    key={current.decision.id}
                    messageId={current.decision.id}
                    channelId={current.decision.channelId}
                    parentChannelId={current.decision.parentChannelId}
                    metadata={cardMetadata ?? current.decision.metadata}
                  /></CenterQuestionContext.Provider>
                </section>
              )}
              {task && !current.decision && (
                <section className="cc-section">
                  <h2>推进这件事</h2>
                  <TaskAdvance
                    task={task}
                    onAdvanced={() => advance(current)}
                  />
                </section>
              )}
              {task && (
                <details className="cc-allocation">
                  <summary>{ownerUnavailable(task) ? '负责人暂不可用 · 查看交接' : '优先顺序与负责人'}</summary>
                  <TaskResources task={task} report={current.report} priorities={priorities} />
                </details>
              )}
            </div>
          </div>
          <footer className="cc-actions">
            {current.task && (
              <Button variant="outline" size="md" type="button" onClick={() => { back("closed"); openTask(current.task!); }}>
                打开原任务<ArrowUpRight aria-hidden="true" />
              </Button>
            )}
            <Button type="button" variant="ghost" size="md" onClick={() => back("board")}>
              {current.decision && !answered ? "稍后决定" : "已看，回到队列"}
            </Button>
          </footer>
        </main>
      )}
        <main className="cc-board" hidden={view.mode==='focus' && !!current} data-testid="center-board">
          <div className="cc-boardhead">
            <SegmentedControl value={boardTab} onValueChange={v=>setBoardTab(v as typeof boardTab)} aria-label="中控台视图">
              <SegmentedControlItem value="projects"><SegmentedControlLabel>项目</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="tasks"><SegmentedControlLabel>任务</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="people"><SegmentedControlLabel>人员</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="history"><SegmentedControlLabel>已答</SegmentedControlLabel></SegmentedControlItem>
            </SegmentedControl>
            {boardTab==='tasks' && <select aria-label="任务范围" className="cc-scope" value={pendingOnly?'pending':all?'all':'mine'} onChange={e=>{const v=e.target.value;setPendingOnly(v==='pending');if(v!=='pending'){setAll(v==='all');try{localStorage.setItem(storageKey+'.scope',v);}catch{}}}}><option value="all">全部可见</option><option value="mine">与我相关</option><option value="pending">待你处理</option></select>}
          </div>
          {board.status === 'loading' && <p role="status">正在读取任务…</p>}
          {board.status === 'stale' && <p role="status">任务列表暂未同步，正在重试。</p>}
          {boardTab==='projects'&&<div className="cc-secondary"><ProjectReposPage/></div>}
          {boardTab==='tasks'&&<TaskStudio workersOf={i=>i.task?runs.get(i.task.id)??[]:[]} uniqueSource={uniqueSource} taskLoad={taskLoad} initialKey={null} openDecisionOnPick={fullScreen} items={studioRows} storageKey={storageKey+'.selected'} open={i=>setView({mode:'focus',key:i.key})} stateText={stateText} rankOf={priorities.rankOf}/>}
          {boardTab==='people'&&<div className="cc-secondary"><AgentCapacity serverId={serverId} tasks={board.tasks} runs={runs} boardStatus={board.status}/>
            <label className="cc-livemode text-caption text-foreground-muted"><Checkbox checked={expandReports} onCheckedChange={v=>{setExpandReports(v);try{localStorage.setItem(storageKey+'.expandReports',String(v));}catch{}}}/>与我相关的新进展也自动展开</label></div>}
          {boardTab==='history'&&(historyItems.length?<TaskStudio workersOf={i=>i.task?runs.get(i.task.id)??[]:[]} uniqueSource={uniqueSource} taskLoad={taskLoad} openDecisionOnPick={fullScreen} items={historyItems} storageKey={storageKey+'.history'} open={i=>focusDecision(i.decision!.id)} stateText={()=> '已答 · 可回看'} rankOf={()=>null}/>:<p className="cc-empty">还没有可回看的已答记录。</p>)}
          {board.status === "ready" && !filtered.length && (
            <p className="cc-empty">
              {all
                ? "当前没有可见的任务或拍板项。"
                : "当前没有与你相关的任务或拍板项。"}
            </p>
          )}
        </main>
    </section>,fullScreen?fullHost:host.node
  )}</>;
}
