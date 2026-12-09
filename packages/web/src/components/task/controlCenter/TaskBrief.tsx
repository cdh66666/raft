import MarkdownContent from '../../markdown/MarkdownContent';
import { CenterSourceLink } from './CenterSourceLinks';
import type { CenterItem } from './controlCenterModel';

/** Keep full identifiers, link destinations, and code spans. Discard machine
 * citations only in prose: their actual destination is available as a named source. */
export function briefMarkdown(text:string){
  const chunks=text.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`|\[[^\]\n]+\]\([^\s)]+\))/g);
  return chunks.map((chunk,i)=>i%2?chunk:chunk.replace(/\b(?:msg|attachment)=[a-f\d]{8}(?:-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})?\b/gi,'').replace(/[（(]\s*[）)]/g,'')).join('').trim();
}
const nextLine=/^\s*(?:[-*+]\s+|#{1,6}\s+)?(?:\*\*)?(?:下一步|下一关|接下来|尚需|待办)(?:\*\*)?\s*[:：·-]?\s*(?:\*\*)?\s*/u;
export function taskBrief(report:string,description:string){
  const material=(report||description).trim();
  const lines=material.split(/\r?\n/);const all=[...lines,...(report?description.split(/\r?\n/):[])];
  let next='';for(let i=0;i<all.length;i++){if(nextLine.test(all[i])){next=all[i].replace(nextLine,'').trim()||all.slice(i+1).find(l=>l.trim())?.trim()||'';if(next)break;}}
  if(!next){
    const phrasing=/(?:^|[。；;\n])\s*((?:接下来|继续(?:核对|验证|测试|完成|排查)|还需|尚需|待(?:实测|布线|验证|交付|复核))[^。；;\n]*[。]?)/u;
    next=phrasing.exec(report)?.[1]?.trim()||phrasing.exec(description)?.[1]?.trim()||'';
  }
  // Report text is authored content. Show its first substantive paragraph along
  // with any heading and keep code intact. Do not cut through a long model id.
  const paragraphs=lines.join('\n').split(/\n\s*\n/).filter(p=>p.trim()&&!nextLine.test(p));
  const leading=paragraphs[0]??'';
  const snippet=/^\s*#{1,6}[^\n]*$/.test(leading)&&paragraphs[1]?leading+'\n\n'+paragraphs[1]:leading;
  const progress=snippet.split(/\r?\n/).filter(l=>!nextLine.test(l)).join('\n').trim();
  return {progress:briefMarkdown(progress),next:briefMarkdown(next)};
}
export function TaskBrief({item}:{item:Pick<CenterItem,'task'|'report'>}){
  const {progress,next}=taskBrief(item.report?.content??'',item.task?.description??'');
  if(!progress&&!next)return null;
  return <section className="cc-task-brief" aria-label="任务摘要" data-testid="task-brief">
    {progress&&<div><h3>{item.report?'最新进展':'任务说明'}</h3><MarkdownContent source={progress}/></div>}
    {next&&<div><h3>下一步</h3><MarkdownContent source={next}/></div>}
    {item.report&&<CenterSourceLink item={{channelId:item.report.channelId,messageId:item.report.id,label:'查看这条进展的原文'}}/>}
  </section>;
}
