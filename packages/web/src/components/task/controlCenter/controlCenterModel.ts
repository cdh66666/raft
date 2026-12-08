import type { Task } from "../../../store/taskStore";
import type { MessageSearchResult } from "../../../features/search/searchResultTypes";
import type { Decision } from "../../actions/pendingDecisionQueue";

export type Report = Pick<
  MessageSearchResult,
  "id" | "content" | "createdAt" | "senderName" | "channelId"
>;
export type ReportIndex = ReadonlyMap<string, Report>;
export type Source = {
  taskId?: string | null;
  channelId: string;
  parentChannelId?: string;
  parentMessageId?: string | null;
};
export type CenterItem = {
  key: string;
  task?: Task;
  decision?: Decision;
  report?: Report;
  title: string;
  place: string;
  state: "decision" | "running" | "human" | "unclaimed" | "unknown" | "done";
  stateLabel: string;
  signal: string;
  version: number;
  relevant: boolean;
};
export function sourceKey(channel: string, root: string) {
  return `source:${channel}:${root}`;
}
function time(value?: string | null) {
  return value ? Date.parse(value) || 0 : 0;
}
export function collectReports(
  previous: ReportIndex,
  hits: readonly MessageSearchResult[],
): ReportIndex {
  let result: Map<string, Report> | undefined;
  for (const hit of hits) {
    if (
      hit.senderType !== "agent" ||
      hit.delegatedBy ||
      hit.retracted ||
      !hit.content?.trim() ||
      hit.channelArchivedAt ||
      hit.parentChannelArchivedAt
    )
      continue;
    // A decision is carried by an agent chat row. Its authoritative card has its own queue and permissions.
    if (
      /^@[^,]+, [^\n]+? asked you (?:a question|\d+ questions):|^Request for @.+? to confirm:/i.test(
        hit.content,
      )
    )
      continue;
    const key =
      hit.channelType === "task"
        ? hit.taskId
          ? `task:${hit.taskId}`
          : `conversation:${hit.channelId}`
        : hit.channelType === "thread" &&
            hit.parentChannelId &&
            hit.parentMessageId
          ? sourceKey(hit.parentChannelId, hit.parentMessageId)
          : null;
    if (!key) continue;
    const prior = (result ?? previous).get(key);
    if (
      prior &&
      (time(prior.createdAt) > time(hit.createdAt) ||
        (prior.createdAt === hit.createdAt && prior.id >= hit.id))
    )
      continue;
    result ??= new Map(previous);
    result.set(key, {
      id: hit.id,
      content: hit.content,
      createdAt: hit.createdAt,
      senderName: hit.senderName,
      channelId: hit.channelId,
    });
  }
  return result ?? previous;
}
export function centerItems(
  tasks: readonly Task[],
  reports: ReportIndex,
  decisions: readonly Decision[],
  runs: ReadonlyMap<string, string | readonly string[]>,
  userId: string,
): CenterItem[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const byConversation = new Map(
    tasks
      .filter((t) => t.conversationChannelId)
      .map((t) => [t.conversationChannelId!, t]),
  );
  const roots = new Map<string, Task | null>();
  for (const task of tasks) {
    const root = task.sourceRecorded === false ? null : task.sourceMessageId || task.hostMessageId;
    if (!root) continue;
    const key = sourceKey(task.channelId, root);
    roots.set(key, roots.has(key) ? null : task);
  }
  function reportFor(task: Task) {
    const root = task.sourceRecorded === false ? null : task.sourceMessageId || task.hostMessageId;
    const key = root ? sourceKey(task.channelId, root) : "";
    return [
      reports.get(`task:${task.id}`),
      reports.get(`conversation:${task.conversationChannelId}`),
      roots.get(key)?.id === task.id ? reports.get(key) : undefined,
    ]
      .filter((r): r is Report => Boolean(r))
      .sort((a, b) => time(b.createdAt) - time(a.createdAt))[0];
  }
  const cardsByTask = new Set<string>();
  const items: CenterItem[] = decisions.map((d) => {
    const task =
      (d.taskId && byId.get(d.taskId)) ||
      byConversation.get(d.channelId) ||
      (d.parentMessageId
        ? roots.get(sourceKey(d.parentChannelId, d.parentMessageId))
        : undefined) ||
      undefined;
    if (task) cardsByTask.add(task.id);
    const a = d.metadata.action;
    const title =
      a.type === "question:ask"
        ? a.questions[0]?.text
        : a.type === "request:prepare"
          ? a.operation
          : undefined;
    return {
      key: `decision:${d.id}`,
      decision: d,
      task,
      report: task ? reportFor(task) : undefined,
      title: title || "待确认操作",
      place: task
        ? `${task.channelName ? "#" + task.channelName + " · " : ""}任务 #${task.taskNumber}`
        : d.place,
      state: "decision",
      stateLabel: "待你拍板",
      version: time(d.createdAt),
      signal: d.id,
      relevant: true,
    };
  });
  for (const task of tasks) {
    if (cardsByTask.has(task.id)) continue;
    const report = reportFor(task);
    const mine = task.claimedByType === "user" && task.claimedById === userId;
    const relevant =
      mine ||
      (task.createdByType === "user" && task.createdById === userId) ||
      (task.sourceSenderType === "user" && task.sourceSenderId === userId) ||
      task.conversationFollowed === true;
    const terminal = task.status === "done" || task.status === "closed";
    const workers = runs.get(task.id);
    const run = typeof workers === 'string' ? workers : workers?.join('、');
    const state = terminal
      ? "done"
      : run
        ? "running"
        : task.claimedByType === "user"
          ? "human"
          : !task.claimedById
            ? "unclaimed"
            : "unknown";
    const stateLabel = terminal
      ? task.status === "closed"
        ? "已关闭"
        : "已完成"
      : state === "human"
        ? mine
          ? "等你处理"
          : `等${task.claimedByName || "负责人"}处理`
        : state === "running"
          ? `${run} 正在推进`
          : state === "unclaimed"
            ? "待认领"
            : "当前推进未确认";
    const changes = [
      { signal: report?.id ?? "", version: time(report?.createdAt) },
      {
        signal: mine ? `handoff:${task.claimedAt}` : "",
        version: mine ? time(task.claimedAt) : 0,
      },
      {
        signal: terminal
          ? `end:${task.status}:${task.completedAt ?? task.updatedAt}`
          : "",
        version: terminal ? time(task.completedAt ?? task.updatedAt) : 0,
      },
    ];
    const latest = changes.sort((a, b) => b.version - a.version)[0]!;
    items.push({
      key: `task:${task.id}`,
      task,
      report,
      title: task.title,
      place: task.channelName
        ? `#${task.channelName} · #${task.taskNumber}`
        : `任务 #${task.taskNumber}`,
      state,
      stateLabel,
      relevant,
      ...latest,
    });
  }
  const rank = {
    decision: 0,
    human: 1,
    running: 2,
    unknown: 3,
    unclaimed: 4,
    done: 5,
  };
  return items.sort(
    (a, b) =>
      rank[a.state] - rank[b.state] ||
      b.version - a.version ||
      a.key.localeCompare(b.key),
  );
}
