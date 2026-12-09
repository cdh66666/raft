import { useEffect, useRef, useState } from 'react';
import { useAgentActivitySubscription } from '../../../store/agentActivitySubscriptions';
import { useHorizontalBrowse } from './useHorizontalBrowse';
import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight, ClipboardList, MessageSquare } from 'lucide-react';
import { TaskOriginalMessages } from './TaskOriginalMessages';
import { TaskLoadMeter, type LoadInput } from './TaskLoadMeter';
import { briefMarkdown } from './TaskBrief';
import InlineMarkdownPreview from '../../markdown/InlineMarkdownPreview';
import { CenterThumbnail } from './CenterThumbnail';
import { CenterArtifactCover } from './CenterArtifactCover';
import { TaskDeadline } from './TaskDeadline';
import { deadlineFactsFor } from './deadlineFactsFor';
import { shortUpdate } from './centerDisplayText';
import { reportVersions } from './reportVersion';
import { TaskStageStrip } from './TaskStageStrip';
import { stageReportsFor } from './stageReportsFor';
import type { CenterItem } from './controlCenterModel';

export function TaskStudio({items,storageKey,open,stateText,rankOf,taskLoad,workersOf,uniqueSource,openDecisionOnPick=false,initialKey}:{
  items:readonly CenterItem[];storageKey:string;workersOf:(i:CenterItem)=>readonly string[];uniqueSource:(i:CenterItem)=>boolean;taskLoad:(item:CenterItem)=>LoadInput;openDecisionOnPick?:boolean;initialKey?:string|null;open:(i:CenterItem)=>void;stateText:(i:CenterItem)=>string;rankOf:(id:string|undefined)=>number|null;
}){
  const [selected,setSelected]=useState<string|null>(()=>{if(initialKey)return initialKey;try{return sessionStorage.getItem(storageKey);}catch{return null;}});
  const container=useRef<HTMLDivElement>(null);const [pageSize,setPageSize]=useState(4);
  useEffect(()=>{const el=container.current;if(!el)return;const measure=()=>{if(el.clientWidth>0)setPageSize(Math.min(8,Math.max(2,Math.floor((el.clientWidth-76)/78))));};measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[]);
  const index=Math.max(0,items.findIndex(i=>i.key===selected));const item=items[index];
  useAgentActivitySubscription(item?.task?.claimedByType==='agent'?(item.task.claimedById??''):'');
  const pages=Math.ceil(items.length/pageSize),page=Math.floor(index/pageSize);
  function select(i:CenterItem){setSelected(i.key);try{sessionStorage.setItem(storageKey,i.key);}catch{}}
  const browse=useHorizontalBrowse(by=>{const target=items[index+by];if(target)select(target);});
  if(!item)return <p className="cc-empty">当前没有符合条件的任务。</p>;
  const title=briefMarkdown(item.decision?item.title:item.task?.title||item.title);
  const workers=workersOf(item);
  const personLabel=workers.length?workers.slice(0,2).join('、')+(workers.length>2?` +${workers.length-2}`:''):item.task?.claimedByName??'';
  const report=shortUpdate(item.report?.content||item.task?.description||'');
  const versions=reportVersions(item.decision?'':item.report?.content??'');
  const artifact=!item.decision&&!versions.pending&&!versions.ambiguousReview&&item.report?.content.includes('/artifacts/')?item.report.content:null;
  return <div className="cc-studio" ref={container} data-testid="task-studio">
    <section {...browse} className="cc-spotlight" aria-label="当前任务" key={item.key}>
      <div className="cc-studio-art">
        <CenterThumbnail item={item} expanded/>{artifact&&<CenterArtifactCover text={artifact}/>}
        <div className="cc-studio-no-image"><ClipboardList size={36} aria-hidden="true"/><p>{report||title}</p></div>
      </div>
      <div className="cc-studio-caption">
        <div className="cc-meta">{!item.decision&&item.task?<span className="cc-work-identity"><span title={workers.length?workers.join('、'):`负责人 ${personLabel}`}>{personLabel}</span><TaskLoadMeter input={taskLoad(item)} inspect name={item.task.title}/></span>:<span>{stateText(item)}</span>}{rankOf(item.task?.id) && <span>优先 {rankOf(item.task?.id)}</span>}</div>
        <h2 className="text-headline font-bold text-foreground"><InlineMarkdownPreview markdown={title}/></h2>
        {item.task&&!item.decision&&<TaskOriginalMessages task={item.task} report={item.report} uniqueSource={uniqueSource(item)}/>}
        {versions.published&&<span className="cc-version-status text-caption text-foreground-muted">线上 {versions.published}</span>}
        {item.task&&<TaskStageStrip task={item.task} reports={stageReportsFor(item)} variant="compact"/>}
        {item.task&&<TaskDeadline compact task={item.task} {...deadlineFactsFor(item)} nowMs={Date.now()}/>}
        <div className="cc-studio-controls"><span className="text-caption text-foreground-muted">{item.decision?.place}</span><Button type="button" variant={item.decision?'default':'outline'} size="sm" onClick={()=>open(item)}><MessageSquare size={14}/>{item.decision?'查看并决定':'回复与分配'}</Button></div>
      </div>
    </section>
    <nav className="cc-task-rail" aria-label="选择任务">
      <Button type="button" size="sm" variant="ghost" disabled={page===0} aria-label="上一组任务" onClick={()=>select(items[(page-1)*pageSize])}><ChevronLeft/></Button>
      <div className="cc-task-portraits" style={{gridTemplateColumns:`repeat(${Math.min(pageSize,items.length)},minmax(0,1fr))`}}>
        {items.slice(page*pageSize,(page+1)*pageSize).map(i=><button type="button" key={i.key} className="cc-portrait" aria-current={i.key===item.key?'true':undefined} aria-label={shortUpdate(i.decision?i.title:i.task?.title||i.title)} onClick={()=>{select(i);if(openDecisionOnPick&&i.decision)open(i);}}>
          <span className="cc-portrait-art"><ClipboardList aria-hidden="true"/><CenterThumbnail item={i}/></span><span>{shortUpdate(i.task?.title||i.title)}</span>
        </button>)}
      </div>
      <Button type="button" size="sm" variant="ghost" disabled={page+1>=pages} aria-label="下一组任务" onClick={()=>select(items[(page+1)*pageSize])}><ChevronRight/></Button>
    </nav>
    <p className="cc-studio-position text-caption text-foreground-muted" aria-live="polite">第 {index+1}/{items.length} 项</p>
  </div>;
}
