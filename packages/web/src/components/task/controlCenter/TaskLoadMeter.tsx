import { useId, useState } from 'react';

export interface LoadInput {
  confirmed:boolean;
  activeRuns:number;
  queued?:number;
  availability?:'active'|'busy'|'offline'|'error';
  lastActionAt?:string|number|Date|null;
}
export const LOAD_HOT_MS=120000;
const count=(n:number|undefined)=>Number.isFinite(n)?Math.max(0,Math.trunc(n!)):0;
export function deriveLoad(input:LoadInput,now=Date.now()){
  const runs=count(input.activeRuns),backlog=count(input.queued);
  const state=input.availability==='offline'||input.availability==='error'?'offline':!input.confirmed?(input.availability==='busy'?'unmapped':'unknown'):runs===0?'idle':runs===1?'light':runs===2?'busy':'critical';
  const filled=state==='critical'?5:state==='busy'?4:state==='light'?2:0;
  const last=input.lastActionAt==null?NaN:new Date(input.lastActionAt).getTime();
  return {state,filled,hot:state==='critical'&&last<=now&&now-last<=LOAD_HOT_MS,backlog,runs};
}
export function TaskLoadMeter({input,scope='task',inspect=false,name}:{input:LoadInput;scope?:'task'|'person';inspect?:boolean;name?:string}){
  const [open,setOpen]=useState(false),id=useId();const load=deriveLoad(input);
  const label=load.state==='unknown'?'当前执行情况未确认':load.state==='unmapped'?'已确认在忙，暂无法核实可见任务数量':load.state==='offline'?'当前不可用':load.state==='idle'?(scope==='task'?'当前无在途执行':'已确认空闲'):scope==='task'?`${load.runs} 位 Agent 正在推进这项任务`:`正在推进 ${load.runs} 项可见任务`;
  const text=(name?`${name} · `:'')+label+(load.backlog?`，另有 ${load.backlog} 项等待`:'');
  const bars=<span className="cc-load-meter" data-state={load.state} data-filled={load.filled} data-hot={load.hot||undefined} data-testid={`load-meter-${scope}`} role="img" aria-label={text} title={text}>
    {[0,1,2,3,4].map(i=><span className="cc-load-segment" key={i} data-on={i<load.filled||undefined} aria-hidden="true"/>)}
    {load.backlog>0&&<span className="cc-load-backlog" aria-hidden="true"/>}
  </span>;
  if(!inspect)return bars;
  return <span className="cc-load-control"><button type="button" aria-label={text} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}>{bars}</button>{open&&<span id={id} className="cc-load-explanation">{text}</span>}</span>;
}
