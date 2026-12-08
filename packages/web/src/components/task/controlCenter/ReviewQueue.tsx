import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function ReviewQueue({ids,selected,onSelect,answered}:{
  ids:readonly string[];
  selected:string;
  onSelect:(id:string)=>void;
  answered:boolean;
}) {
  const index=ids.indexOf(selected);
  if(index<0)return null;
  return <nav aria-label="审阅队列" className="cc-review-nav">
    <Button type="button" variant="ghost" size="sm" disabled={index===0} onClick={()=>onSelect(ids[index-1])}><ChevronLeft aria-hidden="true"/>上一项</Button>
    <span role="status" className="text-caption text-foreground-muted">第 {index+1}/{ids.length} 项{answered?' · 已答':''}</span>
    <Button type="button" variant="ghost" size="sm" disabled={index+1>=ids.length} onClick={()=>onSelect(ids[index+1])}>下一项<ChevronRight aria-hidden="true"/></Button>
  </nav>;
}
