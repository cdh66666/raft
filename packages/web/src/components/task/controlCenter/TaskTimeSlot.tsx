import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { SegmentedControl, SegmentedControlItem, SegmentedControlLabel } from '@botiverse/raft-ui';
import type { Task } from '../../../store/taskStore';
import { useOpenTask } from '../useOpenTask';
import { useOpenTaskOnTasksPage } from '../tasksPage/tasksPageOpen';

type TimeHost={node:HTMLElement;mode:'project';open:(task:Task)=>void};
const hosts=new Set<TimeHost>(),listeners=new Set<()=>void>();
function subscribe(notify:()=>void){listeners.add(notify);return()=>{listeners.delete(notify);};}
function current(){return [...hosts].at(-1)??null;}
export const useNativeTimeHost=()=>useSyncExternalStore(subscribe,current,()=>null);

/** Both entries receive the same authorized task projections. The route's own
 * open handler keeps native task detail navigation and browser history intact. */
export function TaskTimeSlot({children,taskV2=false}:{children:ReactNode;taskV2?:boolean}){
  const [mode,setMode]=useState<'project'|'native'>('native');const [usedNative,setUsedNative]=useState(true);
  const ref=useRef<HTMLDivElement>(null);const openLegacy=useOpenTask(),openPage=useOpenTaskOnTasksPage();
  const open=useCallback((t:Task)=>(taskV2?openPage:openLegacy)(t),[taskV2,openPage,openLegacy]);
  useLayoutEffect(()=>{
    if(mode==='native'||!ref.current)return;
    const host={node:ref.current,mode,open};hosts.add(host);listeners.forEach(f=>f());
    return()=>{hosts.delete(host);listeners.forEach(f=>f());};
  },[mode,open]);
  return <div className="cc-tasks-route">
    <div className="cc-time-toolbar"><SegmentedControl aria-label="任务视图" value={mode} onValueChange={v=>{setMode(v as typeof mode);if(v==='native')setUsedNative(true);}}>
      <SegmentedControlItem value="project"><SegmentedControlLabel>项目</SegmentedControlLabel></SegmentedControlItem><SegmentedControlItem value="native"><SegmentedControlLabel>搜索与筛选</SegmentedControlLabel></SegmentedControlItem>
    </SegmentedControl></div>
    <div className={mode!=='native'?'cc-native-time':'hidden'} ref={ref} data-testid="native-task-time"/>
    {usedNative&&<div className={mode==='native'?'cc-original-task-view':'hidden'}>{children}</div>}
  </div>;
}
