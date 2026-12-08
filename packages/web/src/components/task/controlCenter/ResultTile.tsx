import { Activity, Check, Clock3, Inbox, UserRoundSearch } from 'lucide-react';
import { TaskCard, TaskCardTitle, Badge } from '@botiverse/raft-ui';
import { TaskAssignee } from '../TaskAssignee';
import type { CenterItem } from './controlCenterModel';
import { CenterThumbnail } from './CenterThumbnail';
import { CenterArtifactCover } from './CenterArtifactCover';
import { parseCitation } from './evidenceCitation';
import { shortUpdate } from './centerDisplayText';

const icons = {decision:Inbox,human:Inbox,running:Activity,done:Check,unknown:Clock3,unclaimed:UserRoundSearch};
export function ResultTile({item,label,needsViewer,ownerUnavailable,rank,open}:{item:CenterItem;label:string;needsViewer:boolean;ownerUnavailable:boolean;rank:number|null;open:()=>void}) {
  const Icon=icons[item.state];
  const action=item.decision?.metadata.action;
  const links=action ? ('reason' in action && typeof action.reason==='string'?action.reason:'') : item.report?.content??'';
  const title=shortUpdate(item.task?.title||item.title)||'任务';
  return <TaskCard className="cc-result-tile" data-flow={item.state} data-needs-viewer={needsViewer || undefined} data-ranked={rank!==null?'yes':undefined}>
    <button type="button" onClick={open} className="cc-result-open" aria-label={`${title}，${label}${rank?`，优先 ${rank}`:''}`}>
      <span className="cc-cover"><CenterThumbnail item={item}/>{links.includes('/artifacts/')&&!parseCitation(links)?.attachmentId&&<CenterArtifactCover text={links}/>}</span>
      <span className="cc-result-content">
        <span className="cc-result-state"><span className="cc-state-mark"><Icon size={12} aria-hidden="true"/>{label}</span>{rank!==null&&<Badge variant="warning" appearance="soft">优先 {rank}</Badge>}</span>
        <TaskCardTitle render={<span/>}>{title}</TaskCardTitle>
        <span className="cc-result-sub">{shortUpdate(item.decision?.metadata.action.type==='question:ask'?item.title:item.report?.content||'')}</span>
        {item.task?.claimedById&&<span className="cc-tile-owner"><TaskAssignee task={item.task}/>{ownerUnavailable&&<Badge variant="warning" appearance="soft">负责人暂不可用</Badge>}</span>}
      </span>
    </button>
  </TaskCard>;
}
