import type { CenterItem } from './controlCenterModel';
import type { StageKey, TaskStageReport } from './TaskStageStrip';
const stages:Record<string,StageKey>={明确:'clarify',方案:'plan',设计:'plan',执行:'build',实施:'build',验证:'verify',交付:'deliver'};
/** Only a report already bound to this task with an explicit stage declaration
 * establishes a phase. A dated delivery receipt and native task status are separate facts. */
export function stageReportsFor(item:CenterItem):TaskStageReport[]{
  const report=item.report;if(!report)return [];
  const results:TaskStageReport[]=[];
  for(const line of report.content.split(/\n/)){
    const match=/^\s*(?:当前)?阶段[：:]\s*(明确|方案|设计|执行|实施|验证|交付)(?:阶段)?\s*[·，,、（(：:\s-]*\s*(已完成|进行中|待做|待验证)?/.exec(line);
    if(!match)continue;
    results.push({stage:stages[match[1]],state:match[2]==='已完成'?'done':match[2]?.startsWith('待')?'todo':'active',note:line.trim(),evidence:{kind:'message',id:report.id,at:report.createdAt,label:line.trim()}});
  }
  if(!results.length){
    // An explicit completed design deliverable establishes design work only.
    // Keep the author's exact milestone, including later work still outstanding.
    const design=report.content.match(/(?:原理图|布局图|元件布局|设计图)[^。！？\n]{0,30}(?:已完成|已出图)[^。！？\n]*/u);
    if(design && !/(?:如果|假如|是否|尚未|并非|没有)/u.test(report.content.slice(0,report.content.indexOf(design[0]))+design[0].split(/已完成|已出图/u)[0])){
      results.push({stage:'plan',state:'active',note:design[0],evidence:{kind:'message',id:report.id,at:report.createdAt,label:design[0]}});
    }
  }
  return results;
}
