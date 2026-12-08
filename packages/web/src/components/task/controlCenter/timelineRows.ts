import type { CenterItem } from './controlCenterModel';
import { deadlineFactsFor } from './deadlineFactsFor';
import { normalizeDeadline, resolveTaskDeadline } from './taskDeadlineModel';
import { rankTimeRows, type TaskTimeRow } from './taskTimeData';
import { stageReportsFor } from './stageReportsFor';
const instant=String.raw`(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))`;
const actualStart=new RegExp(`(?:实际开工|实际开始|开工时间)\\s*[:：]\\s*${instant}`);

export function timelineRows(items:readonly CenterItem[],nowMs:number){
  const rows=new Map<string,TaskTimeRow>();
  for(const item of items){
    const {task,report}=item;if(!task||rows.has(task.id))continue;
    const content=[report?.content,task.description].filter(Boolean).join('\n');
    const startAt=normalizeDeadline(actualStart.exec(content)?.[1]);
    const completed=task.status==='done'?normalizeDeadline(task.completedAt):null;
    const stages=stageReportsFor(item);
    rows.set(task.id,{
      id:task.id,title:task.title,status:task.status,ownerLabel:task.claimedByName,
      stageLabel:stages.at(-1)?.note,
      deadline:resolveTaskDeadline({...deadlineFactsFor(item),description:task.description,status:task.status,nowMs}),
      started:startAt?{at:startAt,evidence:{id:report&&actualStart.test(report.content)?report.id:task.id,label:'记录的实际开工时间'}}:null,
      finished:completed?{at:completed,evidence:{id:task.id,label:'任务完成记录'}}:null,
    });
  }
  return rankTimeRows([...rows.values()]);
}
