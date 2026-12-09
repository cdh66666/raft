import type { CenterItem } from './controlCenterModel';
import { normalizeDeadline, type DeadlineCommitment, type DeadlineEstimate } from './taskDeadlineModel';

export function deadlineFactsFor({task,report,decision}:Partial<Pick<CenterItem,'task'|'report'|'decision'>>){
  let commitment:DeadlineCommitment|null=null;
  let estimate:DeadlineEstimate|null=null;
  let forecastAt:string|null=null;
  for(const source of [{id:task?.id,at:task?.updatedAt,text:task?.description},{id:report?.id,at:report?.createdAt,text:report?.content}]){
    if(!source.id||!source.text||!source.at)continue;
    for(const line of source.text.split('\n')){
      const due=/(?:交付期限|交期|截止(?:日期|时间)?)\s*[：:]\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))/.exec(line);
      if(due&&normalizeDeadline(due[1]))commitment={dueAt:due[1],evidence:{id:source.id,quote:line.trim()}};
      const stated=/^(?:预计完成|预计完工|预计交付)\s*[：:]\s*(\S+)/.exec(line.trim());
      if(stated){const instant=normalizeDeadline(stated[1].split(/[。；，]/)[0]);if(instant)forecastAt=instant;}
      const duration=/(?:预计|还需|还差)\s*(\d{1,4})\s*(小时|分钟)(?:内|后)?\s*(?:完成|交付|可交付|可交接)/.exec(line);
      if(duration)estimate={asOf:source.at,stage:'剩余工作',evidenceId:source.id,remaining:[{label:duration[0],minutes:Number(duration[1])*(duration[2]==='小时'?60:1)}]};
    }
  }
  // When a task has actually entered review the remaining review step can be
  // estimated as one working day. Keep the estimate anchored to its recorded
  // creation time if there is no newer review observation, never the page clock.
  if(!estimate && task?.status==='in_review' && report && /(?:进入|提交|开始)(?:独立)?(?:验证|复核|验收)/.test(report.content)){
    estimate={asOf:report.createdAt,stage:'验证',evidenceId:report.id,remaining:[{label:'复核交付物',minutes:8*60}]};
  }
  return {commitment,estimate,forecastAt,ownerId:task?.claimedById,cardExpiresAt:decision?.metadata.expiresAt};
}
