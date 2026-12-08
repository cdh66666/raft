import { createContext, useContext, useRef } from 'react';
import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCardChoiceValue, ActionCardSpecField } from '@botiverse/raft-shared';
import { useActionCardMsgTextResolver } from '../../actions/ActionCardSpecRenderer';

export const CenterQuestionContext=createContext(false);
export const useCenterQuestion=()=>useContext(CenterQuestionContext);
/** Browsing writes only to the native form draft. Only the native form's submit button sends. */
export function DecisionPager({field,value,setValue,disabled}:{field:Extract<ActionCardSpecField,{type:'Choice'}>;value:ActionCardChoiceValue;setValue:(v:ActionCardChoiceValue)=>void;disabled:boolean}){
  const textOf=useActionCardMsgTextResolver();const start=useRef<{x:number;y:number}|null>(null);
  const other=Boolean(field.other && value.other!==undefined);const at=other?field.options.length:field.options.findIndex(o=>value.selected.includes(o.value));const index=Math.max(at,0);
  const total=field.options.length+(field.other?1:0);
  const change=(i:number)=>{if(disabled||i<0||i>=total)return;if(i===field.options.length){setValue({selected:[],other:value.other??''});}else{setValue({selected:[field.options[i].value]});}};
  return <div className="cc-option-pager" aria-label="浏览方案" onPointerDown={e=>{if(!(e.target as HTMLElement).closest('input,button'))start.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const v=start.current;start.current=null;if(!v)return;const dx=e.clientX-v.x;if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(e.clientY-v.y)*1.5)change(index+(dx<0?1:-1));}} onKeyDown={e=>{if(e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();change(index+(e.key==='ArrowLeft'?-1:1));}}}>
    <div className="cc-option-names" role="group" aria-label="本题选项">{field.options.map((o,i)=><button key={o.value} type="button" disabled={disabled} aria-pressed={at===i} onClick={()=>change(i)}>{textOf(o.label)}</button>)}{field.other&&<button type="button" disabled={disabled} aria-pressed={other} onClick={()=>change(field.options.length)}>{textOf(field.other.label)}</button>}</div>
    <div className="cc-browse-option"><Button type="button" variant="ghost" size="sm" disabled={disabled||index<=0} aria-label="上一个方案" onClick={()=>change(index-1)}><ChevronLeft/></Button><span aria-live="polite">{other?'其他想法':textOf(field.options[index].description??field.options[index].label)}</span><Button type="button" variant="ghost" size="sm" disabled={disabled||index+1>=total} aria-label="下一个方案" onClick={()=>change(index+1)}><ChevronRight/></Button></div>
    {other&&field.other&&<input aria-label={textOf(field.other.label)} data-action-card-form-other="" placeholder="写下你的想法" maxLength={field.other.maxLength} disabled={disabled} value={value.other||''} onChange={e=>setValue({selected:[],other:e.target.value})}/>}
  </div>;
}
