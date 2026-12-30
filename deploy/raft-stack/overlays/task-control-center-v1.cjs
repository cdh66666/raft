// Raft task control center. Run after floating-decisions-v2.cjs, from the source root.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const entries = [
  ["components/actions/FloatingDecisions.tsx", "f8f439b71331d143d7a0fe92c30f5a9b0e3feb05113ac9bf90d72c1391b60af6", `import { useMatch } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useServerStore } from "../../store/serverStore";
import { TaskControlCenter } from "../task/controlCenter/TaskControlCenter";

// One host for task progress and decision cards across routes; switch accounts/servers atomically.
export function FloatingDecisions() {
  const user = useAuthStore((s) => s.user);
  const server = useServerStore((s) => s.current);
  const route = useMatch("/s/:serverSlug/*");
  if (!user || !server || server.slug !== route?.params.serverSlug) return null;
  return (
    <TaskControlCenter
      key={\`\${server.id}:\${user.id}:\${user.name}\`}
      serverId={server.id}
      userId={user.id}
      handle={user.name}
    />
  );
}
`],
  ["components/actions/pendingDecisionQueue.ts", "5a14c18b8ee61c74c4c6e82364f467f78984b4dbf4bdc207e9c2e414d9ed8b86", `import type { ActionCardMetadata } from "@botiverse/raft-shared";
import { isActionCardReadOnlyInServer } from "@botiverse/raft-shared";
import api from "../../api/client";
import type { MessageSearchResult } from "../../features/search/searchResultTypes";
import { subscribeMessageUpdated } from "../../store/messageUpdatedApply";
import { getSocket, onSocketCreated } from "../../api/socket";

export interface Decision {
  id: string;
  channelId: string;
  parentChannelId: string;
  place: string;
  taskId?: string | null;
  parentMessageId?: string | null;
  createdAt: string;
  metadata: ActionCardMetadata;
}

export function pendingFor(meta: ActionCardMetadata | null | undefined, userId: string, serverId: string, now = Date.now()) {
  if (!meta || meta.kind !== "action-card" || meta.state !== "prepared" || meta.result || isActionCardReadOnlyInServer(meta.sourceServerId, serverId)) return false;
  const action = meta.action;
  if (action.type !== "question:ask" && action.type !== "request:prepare") return false;
  if (action.addressee?.kind !== "user" || action.addressee.userId.toLowerCase() !== userId.toLowerCase()) return false;
  const deadline = meta.expiresAt ?? ("expiresAt" in action && typeof action.expiresAt === 'string' ? action.expiresAt : undefined);
  return !deadline || Date.parse(deadline) > now;
}

// The carrier text is only a discovery hint. Read the card as this signed-in viewer
// and check the authoritative recipient, state and expiry before rendering anything.
function isCandidate(content: string, handle: string) {
  const target = handle.replace(/^@/, "").toLowerCase();
  const question = /^@([^,]+), .+? asked you (?:a question|\\d+ questions):/i.exec(content);
  const request = /^Request for @(.+?) to confirm:/i.exec(content);
  return (question?.[1] ?? request?.[1])?.toLowerCase() === target;
}

type Hit = MessageSearchResult;
interface SearchPage { results: Hit[]; hasMore?: boolean }
interface ReadResult { messages: Array<{ id: string; actionMetadata?: ActionCardMetadata }> }
const period = 30_000;
const maxAge = 30 * 24 * 60 * 60 * 1000;

export function watchPendingDecisions(userId: string, handle: string, serverId: string, publish: (items: Decision[]) => void, reports?: (hits: Hit[]) => void) {
  const controller = new AbortController();
  const opts = { signal: controller.signal, headers: { "X-Server-Id": serverId } };
  const active = new Map<string, Decision>();
  const pendingHits = new Map<string, Hit>();
  const revisions = new Map<string, number>();
  const reading = new Set<string>();
  const openedAt = Date.now();
  const historyEnd = openedAt - 60_000;
  let since = historyEnd;
  let historyOffset = 0;
  let historyDone = false;
  let lastCheck = 0;
  let historyTimer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  let again = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function emit() {
    if (controller.signal.aborted) return;
    publish([...active.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)));
  }
  function remove(id: string) {
    pendingHits.delete(id);
    if (active.delete(id)) emit();
  }
  async function resolve(hit: Hit) {
    reading.add(hit.id);
    const revision = revisions.get(hit.id);
    try {
      const { data } = await api.get<ReadResult>(\`/messages/context/\${encodeURIComponent(hit.id)}\`, { ...opts, params: { channelId: hit.channelId, before: 0, after: 0 } });
      if (controller.signal.aborted || revisions.get(hit.id) !== revision) return;
      const metadata = data.messages.find(item => item.id === hit.id)?.actionMetadata;
      if (!metadata || !pendingFor(metadata, userId, serverId)) { remove(hit.id); return; }
      active.set(hit.id, { id: hit.id, taskId: hit.taskId, parentMessageId: hit.parentMessageId, channelId: hit.channelId, parentChannelId: hit.parentChannelId || hit.channelId, place: hit.taskTitle || hit.parentChannelName || hit.channelName, createdAt: hit.createdAt, metadata });
      pendingHits.set(hit.id, hit);
      emit();
    } catch (error) {
      if (controller.signal.aborted || revisions.get(hit.id) !== revision) return;
      const status = (error as { response?: { status?: number } }).response?.status;
      if (status === 403 || status === 404) remove(hit.id);
      else pendingHits.set(hit.id, hit); // retry a failed read even after the discovery cursor advances
    } finally {
      reading.delete(hit.id);
      revisions.delete(hit.id);
    }
  }
  // Card carriers are readable chat rows, but their text and recipient do not
  // reliably enter the full-text or message_mentions indexes. Use the native
  // permission-filtered timeline with a fixed upper bound for each page walk.
  async function page(start: number, end: number, offset: number, found: Map<string, Hit>) {
    const { data } = await api.get<SearchPage>("/messages/search", { ...opts, params: {
      senderType: "agent", after: new Date(start).toISOString(), before: new Date(end).toISOString(),
      sort: "recent", limit: 50, offset,
    } });
    if (controller.signal.aborted) return 0;
    reports?.(data.results);
    for (const hit of data.results) {
      if (!hit.channelArchivedAt && !hit.parentChannelArchivedAt && isCandidate(hit.content, handle)) found.set(hit.id, hit);
    }
    return data.hasMore && data.results.length ? offset + data.results.length : 0;
  }
  async function refresh() {
    if (controller.signal.aborted || document.hidden) return;
    if (busy) { again = true; return; }
    busy = true;
    const end = Date.now();
    for (const item of active.values()) {
      if (!pendingFor(item.metadata, userId, serverId, end)) remove(item.id);
    }
    const found = new Map<string, Hit>();
    if (end - lastCheck >= period || lastCheck === 0) {
      for (const [id, hit] of pendingHits) found.set(id, hit);
      try {
        let offset = 0;
        do { offset = await page(since, end, offset, found); } while (offset && !controller.signal.aborted);
        since = Math.max(since, end - 5_000);
        lastCheck = end;
      } catch { /* Keep the time window to retry. Known cards still refresh. */ }
    }
    if (!historyDone && !controller.signal.aborted) {
      try {
        const next = await page(openedAt - maxAge - period, historyEnd, historyOffset, found);
        historyDone = next === 0;
        historyOffset = next;
      } catch { /* Resume at the same page after reconnect. */ }
    }
    try {
      const hits = [...found.values()];
      for (let i = 0; i < hits.length && !controller.signal.aborted; i += 4) {
        await Promise.all(hits.slice(i, i + 4).map(resolve));
      }
    } finally {
      busy = false;
      if (again) { again = false; schedule(); }
      clearTimeout(historyTimer);
      if (!historyDone && !controller.signal.aborted) historyTimer = setTimeout(schedule, 4_000);
    }
  }
  function wake() { lastCheck = 0; schedule(); }
  function schedule() {
    if (controller.signal.aborted || timer) return;
    timer = setTimeout(() => { timer = undefined; void refresh(); }, 200);
  }
  const offUpdate = subscribeMessageUpdated(message => {
    const meta = message.actionMetadata;
    if (!meta || meta.kind !== "action-card" || !(reading.has(message.id) || active.has(message.id))) return;
    if (reading.has(message.id)) revisions.set(message.id, (revisions.get(message.id) ?? 0) + 1);
    if (!pendingFor(meta as ActionCardMetadata, userId, serverId)) remove(message.id);
    else wake();
  });
  let detach = () => {};
  function bind(socket: ReturnType<typeof getSocket>) {
    detach();
    const card = (msg: { actionMetadata?: ActionCardMetadata; senderType?: string; conversationContext?: {channelType?:string} }) => {
      const kind=msg?.conversationContext?.channelType;
      if (pendingFor(msg?.actionMetadata, userId, serverId) || (reports && msg?.senderType==='agent' && (kind==='task'||kind==='thread'))) wake();
    };
    socket.on("message:new", card);
    socket.on("connect", wake);
    detach = () => { socket.off("message:new", card); socket.off("connect", wake); };
  }
  bind(getSocket());
  const offSocket = onSocketCreated(bind);
  const interval = setInterval(wake, period);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("focus", wake);
  schedule();
  return () => {
    controller.abort(); clearTimeout(timer); clearTimeout(historyTimer); clearInterval(interval); offUpdate(); offSocket(); detach();
    document.removeEventListener("visibilitychange", wake); window.removeEventListener("focus", wake);
  };
}
`],
  ["components/task/controlCenter/controlCenter.css", null, `.cc-shell,
.cc-launch {
  font-family: var(--font-sans, system-ui, sans-serif);
  color: var(--foreground);
  background: var(--layer-canvas);
}
.cc-launch {
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 38;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--line-seam);
  border-radius: 9px;
  padding: 9px 13px;
  font-weight: 600;
  font-size: 13px;
  box-shadow: 0 2px 10px #0002;
}
.cc-shell {
  position: fixed;
  inset: 0;
  z-index: 40;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  isolation: isolate;
  overflow: hidden;
}
.cc-shell button:not(:disabled),
.cc-launch {
  cursor: pointer;
}
.cc-shell button:focus-visible,
.cc-launch:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.cc-top,
.cc-boardhead,
.cc-brand,
.cc-top nav,
.cc-meta,
.cc-state,
.cc-actions,
.cc-group h2,
.cc-toggle {
  display: flex;
  align-items: center;
  gap: 9px;
}
.cc-top {
  flex: none;
  justify-content: space-between;
  min-height: 58px;
  padding: 7px clamp(14px, 3vw, 46px);
  border-bottom: 1px solid var(--line-seam);
}
.cc-brand strong {
  font-size: 18px;
  letter-spacing: -0.025em;
}
.cc-top nav button,
.cc-actions button,
.cc-toggle button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 36px;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 13px;
}
.cc-shell button:hover {
  background-color: color-mix(
    in srgb,
    var(--foreground) 5%,
    var(--layer-canvas)
  );
}
.cc-board,
.cc-work {
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  width: 100%;
}
.cc-board {
  padding: clamp(20px, 3.7vw, 52px)
    max(clamp(16px, 4vw, 60px), calc((100% - 1400px) / 2)) 50px;
}
.cc-work {
  padding: clamp(20px, 3.7vw, 48px)
    max(clamp(16px, 5vw, 64px), calc((100% - 920px) / 2)) 64px;
}
.cc-boardhead {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 28px;
}
.cc-shell h1 {
  font-size: clamp(25px, 3.2vw, 41px);
  line-height: 1.2;
  font-weight: 650;
  letter-spacing: -0.032em;
  overflow-wrap: anywhere;
}
.cc-work h1 {
  margin: 12px 0 24px;
}
.cc-toggle {
  gap: 2px;
  border: 1px solid var(--line-seam);
  padding: 2px;
  border-radius: 8px;
}
.cc-toggle button[aria-pressed="true"] {
  color: var(--layer-canvas);
  background: var(--foreground);
}
.cc-meta,
.cc-state,
.cc-section small,
.cc-empty {
  font-size: 13px;
  color: var(--foreground-muted);
}
.cc-meta {
  justify-content: space-between;
  gap: 12px;
}
.cc-state {
  line-height: 1.3;
  align-items: center;
  gap: 6px;
}
.cc-group {
  margin: 0 0 30px;
}
.cc-group h2,
.cc-section h2 {
  font-size: 17px;
  font-weight: 650;
  line-height: 1.4;
  margin: 0 0 12px;
}
.cc-group h2 small {
  font-weight: 450;
  color: var(--foreground-muted);
  font-size: 13px;
}
.cc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
  gap: 12px;
}
.cc-tile {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: stretch;
  text-align: left;
  border: 1px solid var(--line-seam);
  border-radius: 10px;
  padding: 16px;
  min-width: 0;
}
.cc-tile h3 {
  font-weight: 650;
  font-size: 17px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.cc-tile p {
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-size: 13px;
  line-height: 1.5;
  color: var(--foreground-muted);
  overflow-wrap: anywhere;
}
.cc-tile .cc-state {
  margin-top: auto;
}
.cc-section {
  padding: 19px 0;
  border-top: 1px solid var(--line-seam);
}
.cc-copy {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.65;
  font-size: 15px;
  margin: 0 0 8px;
}
.cc-actions {
  padding-top: 14px;
  gap: 12px;
  flex-wrap: wrap;
}
.cc-actions button {
  border: 1px solid var(--line-seam);
}
.cc-livemode {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--foreground-muted);
  margin: 0 0 20px;
}
.cc-work [data-testid="decision-evidence"] {
  display: grid;
  gap: 14px;
  padding: 18px 0;
  border-top: 1px solid var(--line-seam);
  overflow-wrap: anywhere;
}
.cc-work [data-testid="decision-evidence"] h3 {
  font-size: 15px;
  font-weight: 650;
  margin: 0 0 5px;
}
.cc-work [data-testid="decision-evidence"] p,
.cc-work [data-testid="decision-evidence-plan"] > div {
  line-height: 1.6;
  white-space: pre-wrap;
}
.cc-work [data-testid="decision-evidence"] [data-empty="true"] p {
  color: var(--foreground-muted);
  font-size: 13px;
}
.cc-work [data-testid="decision-evidence-image"],
.cc-context-img {
  display: block;
  max-width: 100%;
  max-height: 46dvh;
  object-fit: contain;
  margin: 10px 0;
  border-radius: 6px;
}
.cc-thread-context {
  margin: 12px 0 20px;
  font-size: 14px;
}
.cc-thread-context summary {
  cursor: pointer;
  color: var(--foreground-muted);
}
.cc-thread-context article {
  border-inline-start: 2px solid var(--line-seam);
  padding: 4px 12px;
  margin-top: 10px;
  overflow-wrap: anywhere;
}
.cc-thread-context small {
  color: var(--foreground-muted);
}
.cc-columns > div {
  min-width: 0;
}
.cc-allocation {
  padding: 14px 0;
  border-top: 1px solid var(--line-seam);
}
.cc-allocation > summary {
  font-weight: 550;
  cursor: pointer;
  font-size: 14px;
}
@media (min-width: 900px) {
  .cc-review {
    padding-inline: max(36px, calc((100% - 1260px) / 2));
  }
  .cc-review .cc-columns {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr);
    gap: clamp(28px, 5vw, 68px);
    align-items: start;
  }
  .cc-review .cc-command {
    position: sticky;
    top: 12px;
  }
  .cc-review .cc-doc img {
    max-height: 45dvh;
  }
}

@media (max-width: 600px) {
  .cc-shell {
    padding-top: env(safe-area-inset-top);
  }
  .cc-top {
    min-height: 48px;
  }
  .cc-top nav button {
    min-height: 40px;
  }
  .cc-work,
  .cc-board {
    padding-bottom: max(45px, env(safe-area-inset-bottom));
  }
  .cc-launch {
    bottom: calc(62px + env(safe-area-inset-bottom));
    right: 10px;
  }
  .cc-work .cc-meta {
    flex-wrap: wrap;
  }
  .cc-actions button {
    min-height: 42px;
  }
}
@media (forced-colors: active) {
  .cc-tile,
  .cc-launch,
  .cc-toggle,
  .cc-actions button {
    border: 1px solid ButtonText;
  }
  .cc-toggle button[aria-pressed="true"] {
    outline: 2px solid Highlight;
  }
}
`],
  ["components/task/controlCenter/controlCenterModel.ts", null, `import type { Task } from "../../../store/taskStore";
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
  return \`source:\${channel}:\${root}\`;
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
      /^@[^,]+, [^\\n]+? asked you (?:a question|\\d+ questions):|^Request for @.+? to confirm:/i.test(
        hit.content,
      )
    )
      continue;
    const key =
      hit.channelType === "task"
        ? hit.taskId
          ? \`task:\${hit.taskId}\`
          : \`conversation:\${hit.channelId}\`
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
      reports.get(\`task:\${task.id}\`),
      reports.get(\`conversation:\${task.conversationChannelId}\`),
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
      key: \`decision:\${d.id}\`,
      decision: d,
      task,
      report: task ? reportFor(task) : undefined,
      title: title || "待确认操作",
      place: task
        ? \`\${task.channelName ? "#" + task.channelName + " · " : ""}任务 #\${task.taskNumber}\`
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
      : task.claimedByType === "user"
        ? "human"
        : run
          ? "running"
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
          : \`等\${task.claimedByName || "负责人"}处理\`
        : state === "running"
          ? \`\${run} 正在推进\`
          : state === "unclaimed"
            ? "待认领"
            : "当前推进未确认";
    const changes = [
      { signal: report?.id ?? "", version: time(report?.createdAt) },
      {
        signal: mine ? \`handoff:\${task.claimedAt}\` : "",
        version: mine ? time(task.claimedAt) : 0,
      },
      {
        signal: terminal
          ? \`end:\${task.status}:\${task.completedAt ?? task.updatedAt}\`
          : "",
        version: terminal ? time(task.completedAt ?? task.updatedAt) : 0,
      },
    ];
    const latest = changes.sort((a, b) => b.version - a.version)[0]!;
    items.push({
      key: \`task:\${task.id}\`,
      task,
      report,
      title: task.title,
      place: task.channelName
        ? \`#\${task.channelName} · #\${task.taskNumber}\`
        : \`任务 #\${task.taskNumber}\`,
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
`],
  ["components/task/controlCenter/DecisionEvidence.tsx", null, `import { useEffect, useState } from "react";
import api from "../../../api/client";
import type { Decision } from "../../actions/pendingDecisionQueue";
import type { Task } from "../../../store/taskStore";
import { fetchInlineAttachmentUrl } from "../../message/inlineAttachmentUrlCache";
import { citedImage, parseCitation, type Citation } from "./evidenceCitation";

/**
 * What a person needs in order to answer one decision, shown above the options.
 *
 * The plan comes only from a message the card's author named explicitly in the
 * reason (\`方案 msg=<id>\`, or a Raft message link). That message is read through
 * the signed-in viewer's own permissions, and only an image attachment that
 * actually belongs to it is previewed. A later message in the same thread is
 * never substituted: a picture posted afterwards is a different version. When
 * the reason names nothing, the task description is shown and labelled as the
 * task's own text, not as a verified plan. Anything missing is named as an
 * empty item rather than guessed.
 */
export function DecisionEvidence({
  decision,
  task,
}: {
  decision: Decision;
  task?: Task;
}) {
  const action = decision.metadata.action;
  const reason =
    "reason" in action && typeof action.reason === "string"
      ? action.reason.trim()
      : "";
  // Parsed fresh each render, so the effect must depend on the ids, not on the
  // object: a new object every time would refetch on every render.
  const cited = parseCitation(reason);
  const citedMessage = useCitedMessage(
    cited?.messageId,
    cited?.attachmentId,
    decision.parentChannelId,
  );

  const explanation = reason
    .replace(/(?:方案\\s*)?msg=[0-9a-f-]+|attachment=[0-9a-f-]+/gi, "")
    .trim();
  return (
    <section data-testid="decision-evidence">
      <Plan
        cited={cited}
        message={citedMessage}
        fallback={task?.description?.trim() || undefined}
      />
      {explanation && (
        <EvidenceItem label="决策说明" testid="decision-evidence-reason">
          {explanation}
        </EvidenceItem>
      )}
      {task && (
        <small data-testid="decision-evidence-progress">
          {progressOf(task)}
        </small>
      )}
    </section>
  );
}

interface CitedMessage {
  content?: string;
  imageUrl?: string;
  missing: "none" | "unreadable" | "attachment";
}

function useCitedMessage(
  messageId: string | undefined,
  attachmentId: string | undefined,
  channelId: string,
): CitedMessage | undefined {
  const [result, setResult] = useState<CitedMessage | undefined>(undefined);
  useEffect(() => {
    if (!messageId) {
      setResult(undefined);
      return;
    }
    const cited: Citation = { messageId, attachmentId };
    let gone = false;
    setResult(undefined);
    void (async () => {
      try {
        const { data } = await api.get<{
          targetMessageId?: string;
          messages: Array<{
            id: string;
            content?: string;
            attachments?: Array<{ id: string; mimeType?: string }>;
          }>;
        }>(\`/messages/context/\${messageId}\`, {
          params: {
            ...(messageId.length === 8 ? { channelId } : {}),
            before: 0,
            after: 0,
          },
        });
        if (gone) return;
        const resolved = data.targetMessageId ?? messageId;
        const message = data.messages.find((item) => item.id === resolved);
        if (!message) {
          setResult({ missing: "unreadable" });
          return;
        }
        const owned = citedImage(cited, message.attachments);
        const imageUrl = owned
          ? await fetchInlineAttachmentUrl(owned.id)
          : undefined;
        if (gone) return;
        setResult({
          content: message.content,
          imageUrl: imageUrl ?? undefined,
          missing: cited.attachmentId && !imageUrl ? "attachment" : "none",
        });
      } catch {
        if (!gone) setResult({ missing: "unreadable" });
      }
    })();
    return () => {
      gone = true;
    };
  }, [messageId, attachmentId, channelId]);
  return result;
}

function Plan({
  cited,
  message,
  fallback,
}: {
  cited: Citation | undefined;
  message: CitedMessage | undefined;
  fallback?: string;
}) {
  if (!cited) {
    return (
      <EvidenceItem
        label="方案"
        testid="decision-evidence-plan"
        note="来自任务描述，不是核过的方案"
        empty="发起人没有写方案，也没有指明方案在哪条消息"
      >
        {fallback}
      </EvidenceItem>
    );
  }
  if (!message)
    return (
      <EvidenceItem label="方案" testid="decision-evidence-plan">
        读取方案中…
      </EvidenceItem>
    );
  if (message.missing === "unreadable")
    return (
      <EvidenceItem
        label="方案"
        testid="decision-evidence-plan"
        empty="指明的方案消息读不到（没有权限或不存在）"
      />
    );
  return (
    <EvidenceItem
      label="方案"
      testid="decision-evidence-plan"
      note={
        message.missing === "attachment"
          ? "指明的图片不属于这条消息，没有采用"
          : undefined
      }
      empty="指明的消息里没有方案文字"
    >
      {message.content?.trim() || undefined}
      {message.imageUrl ? (
        <img
          src={message.imageUrl}
          alt="本版方案图"
          data-testid="decision-evidence-image"
        />
      ) : undefined}
    </EvidenceItem>
  );
}

function EvidenceItem({
  label,
  testid,
  note,
  empty,
  children,
}: {
  label: string;
  testid: string;
  note?: string;
  empty?: string;
  children?: React.ReactNode;
}) {
  const hasContent = children !== undefined && children !== "";
  return (
    <div data-testid={testid} data-empty={hasContent ? undefined : "true"}>
      <h3>{label}</h3>
      {note ? <p data-testid={\`\${testid}-note\`}>{note}</p> : null}
      {hasContent ? <div>{children}</div> : <p>{empty}</p>}
    </div>
  );
}

function progressOf(task: Task): string {
  // The status a task carries is only a label: a task can read "in progress"
  // while nobody is actually on it. Report who holds it and when it last
  // moved; "正在做" belongs to run evidence that matched a live turn.
  const who = task.claimedByName ? \`\${task.claimedByName} 负责\` : "还没有人接";
  const moved = task.updatedAt ? \`，最近更新 \${task.updatedAt}\` : "";
  return \`\${who}\${moved}\`;
}
`],
  ["components/task/controlCenter/DecisionThreadContext.tsx", null, `import { useEffect, useState } from "react";
import api from "../../../api/client";
import type { Message } from "../../../store/messageStore";
import type { Decision } from "../../actions/pendingDecisionQueue";
import InlineMarkdownPreview from "../../markdown/InlineMarkdownPreview";
import { fetchInlineAttachmentUrl } from "../../message/inlineAttachmentUrlCache";

function DiscussionImage({ id, name }: { id: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchInlineAttachmentUrl(id)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img
        className="cc-context-img"
        src={url}
        alt={name || "原讨论中的图片"}
        loading="lazy"
      />
    </a>
  ) : null;
}

/** Context for older cards whose author did not attach a proposal reference. Only the same
 * task/thread, only messages before the card; distinguish discussion from version-bound evidence. */
export function DecisionThreadContext({ decision }: { decision: Decision }) {
  const scoped = Boolean(decision.taskId || decision.parentMessageId);
  const [rows, setRows] = useState<Message[]>([]);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setRows([]);
    setOpened(false);
    if (scoped)
      void api
        .get<{ messages: Message[] }>(
          \`/messages/context/\${encodeURIComponent(decision.id)}\`,
          {
            params: { channelId: decision.channelId, before: 8, after: 0 },
            signal: controller.signal,
          },
        )
        .then(({ data }) => {
          const at = data.messages.findIndex((m) => m.id === decision.id);
          if (at < 0 || controller.signal.aborted) return;
          const before = data.messages
            .slice(0, at)
            .filter(
              (m) =>
                m.channelId === decision.channelId &&
                (m.senderType === "user" || m.senderType === "agent") &&
                m.messageType === "chat" &&
                !m.actionMetadata &&
                (m.content?.trim() || m.attachments?.length),
            );
          setRows(before.slice(-3));
        })
        .catch(() => {});
    return () => controller.abort();
  }, [decision.id, decision.channelId, scoped]);
  if (!rows.length) return null;
  return (
    <details
      className="cc-thread-context"
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary>查看发卡前的讨论（{rows.length} 条）</summary>
      {opened &&
        rows.map((m) => (
          <article key={m.id}>
            <small>
              {m.senderName} ·{" "}
              {new Date(m.createdAt).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <p>
              <InlineMarkdownPreview markdown={m.content} />
            </p>
            {m.attachments
              ?.filter((a) => a.mimeType.startsWith("image/"))
              .map((a) => (
                <DiscussionImage key={a.id} id={a.id} name={a.filename} />
              ))}
          </article>
        ))}
    </details>
  );
}
`],
  ["components/task/controlCenter/evidenceCitation.ts", null, `/** The message, and optionally the one image, a decision card's author named
 *  explicitly. An attachment id on its own is not a citation: the message is
 *  what proves which version the picture belongs to. */
export interface Citation {
  messageId: string;
  attachmentId?: string;
}

const FULL = \`[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\`;
const SHORT = \`[0-9a-f]{8}\`;

export function parseCitation(reason: string): Citation | undefined {
  const message =
    new RegExp(\`msg=(\${FULL})\`, "i").exec(reason) ??
    new RegExp(\`messages/(\${FULL})\`, "i").exec(reason) ??
    new RegExp(\`msg=(\${SHORT})\\\\b\`, "i").exec(reason);
  if (!message) return undefined;
  const attachment = new RegExp(\`attachment(?:=|/)(\${FULL})\`, "i").exec(reason);
  return { messageId: message[1], attachmentId: attachment?.[1] };
}

export interface CitedAttachment {
  id: string;
  mimeType?: string;
}

/** The image named in the citation, but only when it is actually attached to
 *  the cited message and is an image. A picture posted later, or one that only
 *  shares the thread, does not qualify. A short id matches the start of the
 *  full one, the way message short ids do. */
export function citedImage(
  cited: Citation,
  attachments: readonly CitedAttachment[] | undefined,
): CitedAttachment | undefined {
  if (!cited.attachmentId) return undefined;
  const wanted = cited.attachmentId.toLowerCase();
  return attachments?.find(
    (item) =>
      item.id.toLowerCase().startsWith(wanted) &&
      item.mimeType?.startsWith("image/"),
  );
}
`],
  ["components/task/controlCenter/TaskAdvance.tsx", null, `import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import api from "../../../api/client";
import { useChannelStore } from "../../../store/channelStore";
import { findStoredChannel } from "../../../store/storedChannel";
import { useServerStore } from "../../../store/serverStore";
import type { Task } from "../../../store/taskStore";
import ReadOnlyComposer from "../../message/ReadOnlyComposer";
import { MessageInput } from "../../../features/composer/MessageInput";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { directTaskConversationChannelId } from "../../../utils/taskConversation";

/**
 * The control center's way to advance one task: the task conversation's own
 * composer, not a second send path.
 *
 * Permission, delivery, failure and drafts are MessageInput's, the same ones
 * the task dialog uses through ThreadPanelComposer: a person who can post in
 * the task's channel gets the composer; anyone else gets the read-only one.
 *
 * A joint channel's canonical conversation is not the local one, so it is
 * resolved through the same idempotent POST the task dialog uses. A task
 * whose conversation does not exist yet keeps the composer on a pending
 * draft and creates the conversation on the first send, exactly as the task
 * dialog does. A failed send restores the typed text into the same draft and
 * never calls onAdvanced. onAdvanced runs only after the server has accepted
 * the message: MessageInput reports that through onChannelResolved.
 */
export function TaskAdvance({
  task,
  onAdvanced,
}: {
  task: Task;
  onAdvanced: () => void;
}) {
  const { formatMessage } = useIntl();
  const channels = useChannelStore((state) => state.channels);
  const dmChannels = useChannelStore((state) => state.dmChannels);
  const loungeChannels = useChannelStore((state) => state.loungeChannels);
  const parent = useMemo(
    () =>
      findStoredChannel(
        { channels, dmChannels, loungeChannels },
        task.channelId,
      ) ?? null,
    [channels, dmChannels, loungeChannels, task.channelId],
  );
  const role = useServerStore((state) => state.current?.role);
  const canonicalConversationId = directTaskConversationChannelId(task);
  const joint = task.channelType === "joint" || parent?.type === "joint";
  const [resolvedChannelId, setResolvedChannelId] = useState<string | null>(
    canonicalConversationId,
  );
  const [resolving, setResolving] = useState(false);

  // The dialog binds a joint channel's local conversation before composing.
  // Opening does not create one: this only runs when the task already has one.
  useEffect(() => {
    if (!joint) {
      setResolvedChannelId(canonicalConversationId);
      return;
    }
    if (!canonicalConversationId) {
      setResolvedChannelId(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    api
      .post(\`/tasks/\${task.id}/conversation\`)
      .then(({ data }) => {
        const local = (data as { conversationChannelId?: unknown } | null)
          ?.conversationChannelId;
        if (!cancelled)
          setResolvedChannelId(
            typeof local === "string" && local ? local : null,
          );
      })
      .catch(() => {
        if (!cancelled) setResolvedChannelId(null);
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canonicalConversationId, joint, task.id]);

  const canReply = useMemo(() => {
    if (task.readOnlyReason || !parent || resolving) return false;
    if (parent.archivedAt || isJointChannelReadOnly(parent)) return false;
    if (parent.type === "dm") return true;
    if (parent.loungeAgentId) return parent.canPost !== false;
    // Same tri-state as the thread composer: unknown membership stays quiet
    // rather than flashing a composer the person cannot use.
    return parent.joined === true && role !== undefined;
  }, [parent, resolving, role, task.readOnlyReason]);

  // First durable send of a task that has no conversation yet. The answer is
  // this server's local conversation; the composer binds it once accepted.
  const ensureConversation = useCallback(async () => {
    if (resolvedChannelId) return resolvedChannelId;
    const { data } = await api.post(\`/tasks/\${task.id}/conversation\`);
    const created = (data as { conversationChannelId?: unknown } | null)
      ?.conversationChannelId;
    if (typeof created !== "string" || !created)
      throw new Error("Task conversation creation did not return a channel id");
    setResolvedChannelId(created);
    return created;
  }, [resolvedChannelId, task.id]);

  const advance = useCallback(() => {
    onAdvanced();
  }, [onAdvanced]);

  if (!canReply) {
    return (
      <div data-testid="task-advance-readonly">
        <ReadOnlyComposer />
      </div>
    );
  }

  return (
    <div data-testid="task-advance">
      <MessageInput
        channelId={resolvedChannelId ?? \`pending-task:\${task.id}\`}
        channelName={formatMessage({
          id: "message.composer.threadChannelName",
        })}
        placeholder={formatMessage({
          id: "message.threadPanel.taskComposerPlaceholder",
        })}
        mentionChannelId={task.channelId}
        isChannelThread={parent?.type !== "dm"}
        asTaskShortcutDisabled
        resolveChannelId={resolvedChannelId ? undefined : ensureConversation}
        onChannelResolved={advance}
        migrateDraftFromChannelId={
          resolvedChannelId ? \`pending-task:\${task.id}\` : undefined
        }
        autoFocus={false}
      />
    </div>
  );
}
`],
  ["components/task/controlCenter/TaskControlCenter.tsx", null, `import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Circle,
  Clock3,
  Inbox,
  LayoutGrid,
  Maximize2,
  X,
} from "lucide-react";
import { useMatch } from "react-router-dom";
import { subscribeMessageUpdated } from "../../../store/messageUpdatedApply";
import { ActionCard } from "../../actions/ActionCard";
import {
  watchPendingDecisions,
  type Decision,
} from "../../actions/pendingDecisionQueue";
import { useOpenTask } from "../useOpenTask";
import { useTaskConversationTask } from "../useTaskConversationTask";
import {
  collectReports,
  centerItems,
  sourceKey,
  type CenterItem,
  type ReportIndex,
} from "./controlCenterModel";
import { useControlCenterBoard } from "./useControlCenterBoard";
import { useTaskRuns } from "./useTaskRuns";
import { TaskAdvance } from "./TaskAdvance";
import {
  AgentCapacity,
  TaskResources,
  useTaskPriorities,
} from "./TaskResources";
import { DecisionEvidence } from "./DecisionEvidence";
import { DecisionThreadContext } from "./DecisionThreadContext";
import InlineMarkdownPreview from "../../markdown/InlineMarkdownPreview";
import "./controlCenter.css";

type View = { mode: "closed" | "board" } | { mode: "focus"; key: string };
type Seen = Record<string, { signal: string; version: number }>;
function readSeen(key: string): Seen {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([k, v]) =>
          /^(task|decision):/.test(k) &&
          v &&
          typeof v.signal === "string" &&
          typeof v.version === "number",
      ),
    );
  } catch {
    return {};
  }
}
function stamp(iso: string) {
  const date = new Date(iso);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString("zh-CN", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";
}
function iconFor(state: CenterItem["state"]) {
  return state === "running"
    ? Activity
    : state === "decision" || state === "human"
      ? Inbox
      : state === "done"
        ? Check
        : state === "unclaimed"
          ? Circle
          : Clock3;
}
function StateLabel({ item, label }: { item: CenterItem; label?: string }) {
  const Icon = iconFor(item.state);
  return (
    <span className="cc-state">
      <Icon size={14} aria-hidden="true" />
      {label ?? item.stateLabel}
    </span>
  );
}
function canInterrupt() {
  const el = document.activeElement;
  if (
    document.hidden ||
    document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not(.cc-shell)')
  )
    return false;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    return !el.value.trim();
  return !(
    el instanceof HTMLElement &&
    el.isContentEditable &&
    el.textContent?.trim()
  );
}
export function TaskControlCenter({
  serverId,
  userId,
  handle,
}: {
  serverId: string;
  userId: string;
  handle: string;
}) {
  const storageKey = \`raft.controlCenter.handled.v1.\${serverId}.\${userId}\`;
  const [seen, setSeen] = useState<Seen>(() => readSeen(storageKey));
  // New arrivals interrupt once. Previously reported work stays in the board; open decisions surface on first visit.
  const [initialSince] = useState(() => {
    const now = Date.now();
    try {
      const key = storageKey + ".start";
      const saved = Number(localStorage.getItem(key));
      if (saved > 0 && saved <= now) return saved;
      localStorage.setItem(key, String(now));
      return now;
    } catch {
      return now;
    }
  });
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [reports, setReports] = useState<ReportIndex>(() => new Map());
  const board = useControlCenterBoard(serverId);
  const priorities = useTaskPriorities(serverId, userId, board.tasks);
  const openTask = useOpenTask();
  const activity = Boolean(useMatch("/s/:serverSlug/activity/*"));
  const [view, setView] = useState<View>(
    activity ? { mode: "board" } : { mode: "closed" },
  );
  const runtimeTasks = useMemo(
    () =>
      board.tasks.map((t) =>
        t.sourceRecorded !== false && t.sourceMessageId
          ? {
              ...t,
              sourceThreadId: reports.get(
                sourceKey(t.channelId, t.sourceMessageId),
              )?.channelId,
            }
          : t,
      ),
    [board.tasks, reports],
  );
  const runs = useTaskRuns(
    runtimeTasks,
    view.mode !== "closed" && board.status === "ready",
  );
  const [all, setAll] = useState(false);
  const [pausedSignals, setPausedSignals] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [expandReports, setExpandReports] = useState(() => {
    try {
      return localStorage.getItem(storageKey + ".expandReports") === "true";
    } catch {
      return false;
    }
  });
  const [, wake] = useState(0);
  const wasActivity = useRef(activity);
  useEffect(
    () =>
      watchPendingDecisions(userId, handle, serverId, setDecisions, (hits) =>
        setReports((r) => collectReports(r, hits)),
      ),
    [userId, handle, serverId],
  );
  useEffect(() => {
    if (activity && !wasActivity.current)
      setView((v) => (v.mode === "closed" ? { mode: "board" } : v));
    wasActivity.current = activity;
  }, [activity]);
  useEffect(() => {
    const resume = () => wake((n) => n + 1);
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) setSeen(readSeen(storageKey));
    };
    window.addEventListener("storage", sync);
    document.addEventListener("focusout", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("focusout", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [storageKey]);
  const items = useMemo(
    () => centerItems(board.tasks, reports, decisions, runs, userId),
    [board.tasks, reports, decisions, runs, userId],
  );
  const autoItems = items.filter(
    (item) =>
      item.relevant &&
      item.signal &&
      (item.decision ||
        (board.status === "ready" && item.version >= initialSince)) &&
      (!seen[item.key] ||
        seen[item.key].version < item.version ||
        (seen[item.key].version === item.version &&
          seen[item.key].signal !== item.signal)),
  );
  autoItems.sort((a, b) => priorities.compare(a.task?.id, b.task?.id));
  const next = autoItems.find(
    (i) =>
      !pausedSignals.has(\`\${i.key}/\${i.signal}\`) &&
      (i.decision ||
        (i.state === "human" && i.task?.claimedById === userId) ||
        expandReports),
  );
  const current =
    view.mode === "focus" ? items.find((i) => i.key === view.key) : undefined;
  const byTask = new Map<string, CenterItem[]>();
  for (const i of items) {
    if (!i.task || !i.decision) continue;
    const siblings = byTask.get(i.task.id) ?? [];
    siblings.push(i);
    byTask.set(i.task.id, siblings);
  }
  const siblings = current?.task ? byTask.get(current.task.id) ?? [] : [];
  const full = useTaskConversationTask({
    taskId: current?.task?.id,
    parentChannelId: current?.task?.channelId,
  });
  const task =
    full?.id === current?.task?.id ? (full ?? current?.task) : current?.task;
  useEffect(() => {
    if (view.mode === "focus") {
      if (
        !current &&
        (view.key.startsWith("decision:") || board.status === "ready")
      )
        setView({ mode: "board" });
      return;
    }
    if (next && canInterrupt()) setView({ mode: "focus", key: next.key });
  });
  const acknowledge = useCallback(
    (item?: CenterItem) => {
      if (!item?.signal) return;
      setSeen((old) => {
        const merged = {...old};
        for (const [id, record] of Object.entries(readSeen(storageKey))) {
          if (!merged[id] || merged[id].version <= record.version) merged[id] = record;
        }
        if (!merged[item.key] || merged[item.key].version <= item.version) {
          merged[item.key] = {signal:item.signal,version:item.version};
        }
        const kept = Object.fromEntries(
          Object.entries(merged).filter(
            ([, v]) => v.version > Date.now() - 32 * 86400000,
          ),
        );
        try {
          localStorage.setItem(storageKey, JSON.stringify(kept));
        } catch {}
        return kept;
      });
    },
    [storageKey],
  );
  useEffect(
    () =>
      subscribeMessageUpdated((message) => {
        if (
          message.actionMetadata?.kind !== "action-card" ||
          message.actionMetadata.state !== "executed"
        )
          return;
        const item = items.find((i) => i.decision?.id === message.id);
        if (!item?.task) return;
        const key = \`task:\${item.task.id}\`,
          version = Date.now();
        acknowledge({ ...item, key, signal: "answered", version });
      }),
    [items, acknowledge],
  );
  function back(mode: "closed" | "board") {
    acknowledge(current);
    setPausedSignals(new Set(autoItems.map((i) => \`\${i.key}/\${i.signal}\`)));
    setView({ mode });
  }
  function advance(item: CenterItem) {
    acknowledge({...item,signal:'replied',version:Date.now()});
    setView({ mode: "board" });
  }
  const returnRef = useRef<HTMLElement | null>(null);
  const shell = useRef<HTMLElement>(null);
  const showing = view.mode !== "closed";
  useEffect(() => {
    if (!showing) return;
    const focus = document.activeElement;
    returnRef.current = focus instanceof HTMLElement ? focus : null;
    shell.current?.focus({ preventScroll: true });
    return () => {
      if (returnRef.current?.isConnected)
        returnRef.current.focus({ preventScroll: true });
    };
  }, [showing]);
  const filtered = items.filter((i) => all || i.relevant);
  function awaiting(i:CenterItem) {
    const receipt=seen[i.key];
    return Boolean(i.task && !i.decision && i.state!=='running' && i.state!=='done' && receipt && ['answered','replied'].includes(receipt.signal) && receipt.version>=i.version);
  }
  function stateText(i: CenterItem) { return awaiting(i) ? '已回复，等待新进展' : i.stateLabel; }
  if (!showing)
    return (
      <button
        className="cc-launch"
        type="button"
        onClick={() => setView({ mode: "board" })}
        aria-label="打开任务中控台"
      >
        <LayoutGrid size={15} />
        任务中控台{autoItems.length > 0 && <strong>{autoItems.length}</strong>}
      </button>
    );
  return (
    <section
      className="cc-shell"
      role="dialog" aria-modal="true" tabIndex={-1} ref={shell}
      aria-label="任务中控台"
      data-testid="task-control-center"
      onKeyDown={(e) => {
        if(e.defaultPrevented || document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not(.cc-shell)'))return;
        if(e.key==='Tab') {
          const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], summary, [tabindex="0"]')).filter(el=>el.getClientRects().length>0);
          const first=controls[0],last=controls.at(-1);
          if(e.shiftKey && (document.activeElement===first || document.activeElement===shell.current)){ e.preventDefault();last?.focus(); }
          else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus();}
        }
        if (e.key === 'Escape') {
          e.stopPropagation();
          back(view.mode === "focus" ? "board" : "closed");
        }
      }}
    >
      <header className="cc-top">
        <div className="cc-brand">
          <LayoutGrid size={21} />
          <strong>任务中控台</strong>
        </div>
        <nav>
          {view.mode === "focus" && (
            <button type="button" onClick={() => back("board")}>
              <ArrowLeft size={16} />
              返回队列
              {decisions.length > 1 && (
                <span>（{decisions.length} 项待拍板）</span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => back("closed")}
            aria-label="收起中控台"
          >
            <X size={18} />
          </button>
        </nav>
      </header>
      {view.mode === "focus" && current ? (
        <main
          className={\`cc-work\${current.decision ? " cc-review" : ""}\`}
          key={current.key}
          data-testid="center-focus"
        >
          <div className="cc-meta">
            {current.place}
            <StateLabel item={current} label={stateText(current)} />
          </div>
          <h1>{current.task?.title || current.title}</h1>
          <div className="cc-columns">
            <div className="cc-doc">
              {current.report && (
                <section className="cc-section">
                  <h2>最近进展</h2>
                  <div className="cc-copy">
                    <InlineMarkdownPreview markdown={current.report.content} />
                  </div>
                  <small>
                    {current.report.senderName} ·{" "}
                    {stamp(current.report.createdAt)}
                  </small>
                </section>
              )}
              {current.decision && (
                <>
                  <DecisionEvidence decision={current.decision} task={task} />
                  <DecisionThreadContext decision={current.decision} />
                </>
              )}
              {task && !current.decision && !current.report && (
                <p className="cc-empty">暂未取得这项任务的进展回复。</p>
              )}
            </div>
            <div className="cc-command">
              {current.decision && (
                <section className="cc-section cc-card">
                  <h2>现在要决定</h2>
                  {siblings.length > 1 && <label className="cc-questions">本任务的待拍板项<select value={current.key} onChange={event=>setView({mode:'focus',key:event.target.value})}>{siblings.map(i=><option key={i.key} value={i.key}>{i.title}</option>)}</select></label>}
                  <ActionCard
                    key={current.decision.id}
                    messageId={current.decision.id}
                    channelId={current.decision.channelId}
                    parentChannelId={current.decision.parentChannelId}
                    metadata={current.decision.metadata}
                  />
                </section>
              )}
              {task && !current.decision && (
                <section className="cc-section">
                  <h2>推进这件事</h2>
                  <TaskAdvance
                    task={task}
                    onAdvanced={() => advance(current)}
                  />
                </section>
              )}
              {task && (
                <details className="cc-allocation">
                  <summary>优先顺序与负责人</summary>
                  <TaskResources task={task} priorities={priorities} />
                </details>
              )}
            </div>
          </div>
          <footer className="cc-actions">
            {current.task && (
              <button
                type="button"
                onClick={() => {
                  back("closed");
                  openTask(current.task!);
                }}
              >
                打开原任务
                <ArrowUpRight size={15} />
              </button>
            )}
            <button type="button" onClick={() => back("board")}>
              {current.decision ? "稍后决定" : "已看，回到队列"}
            </button>
          </footer>
        </main>
      ) : (
        <main className="cc-board" data-testid="center-board">
          <div className="cc-boardhead">
            <h1>任务队列</h1>
            <div className="cc-toggle" aria-label="任务范围">
              <button
                type="button"
                aria-pressed={!all}
                onClick={() => setAll(false)}
              >
                与我相关
              </button>
              <button
                type="button"
                aria-pressed={all}
                onClick={() => setAll(true)}
              >
                全部可见
              </button>
            </div>
          </div>
          <label className="cc-livemode">
            <input
              type="checkbox"
              checked={expandReports}
              onChange={(e) => {
                setExpandReports(e.target.checked);
                try {
                  localStorage.setItem(
                    storageKey + ".expandReports",
                    String(e.target.checked),
                  );
                } catch {}
              }}
            />
            与我相关的新进展也自动展开
          </label>
          {board.status === "loading" && <p role="status">正在读取任务…</p>}
          {board.status === "stale" && (
            <p role="status">任务列表暂未同步，正在重试。</p>
          )}
          {(
            [
              [
                "待你推进",
                (i: CenterItem) =>
                  i.state === "decision" ||
                  (i.state==='human' && i.task?.claimedById === userId && !awaiting(i)),
              ],
              ["正在推进", (i: CenterItem) => i.state === "running"],
              [
                "等待与其他任务",
                (i: CenterItem) =>
                  i.state !== "decision" &&
                  i.state !== "running" &&
                  i.state !== "done" &&
                  !(i.state==='human' && i.task?.claimedById === userId && !awaiting(i)),
              ],
              ["最近完成", (i: CenterItem) => i.state === "done"],
            ] as const
          ).map(([name, test]) => {
            const rows = filtered
              .filter(i=>test(i) && (!i.decision || !i.task || byTask.get(i.task.id)?.[0].key===i.key))
              .sort((a, b) => priorities.compare(a.task?.id, b.task?.id));
            if (!rows.length) return null;
            return (
              <section className="cc-group" key={name}>
                <h2>
                  {name}
                  <small>{rows.length}</small>
                </h2>
                <div className="cc-grid">
                  {rows.map((i) => (
                    <button
                      type="button"
                      key={i.key}
                      className="cc-tile"
                      onClick={() => setView({ mode: "focus", key: i.key })}
                    >
                      <div className="cc-meta">
                        <span>
                          {i.place}
                          {priorities.rankOf(i.task?.id)
                            ? \` · 优先 \${priorities.rankOf(i.task?.id)}\`
                            : ""}
                        </span>
                        <Maximize2 size={14} />
                      </div>
                      <h3>{i.task?.title || i.title}</h3>
                      {i.decision && i.task && <p>{i.title}</p>}
                      {i.report && <p>{i.report.content}</p>}
                      <StateLabel item={i} label={stateText(i)} />
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          <AgentCapacity
            serverId={serverId}
            tasks={board.tasks}
            runs={runs}
            boardStatus={board.status}
          />
          {board.status === "ready" && !filtered.length && (
            <p className="cc-empty">
              {all
                ? "当前没有可见的任务或拍板项。"
                : "当前没有与你相关的任务或拍板项。"}
            </p>
          )}
        </main>
      )}
    </section>
  );
}
`],
  ["components/task/controlCenter/taskResourceModel.ts", null, `import type {
  Agent,
  AgentActivityState,
  AgentDisplayState,
} from "../../../store/agentStore";
import type { Task } from "../../../store/taskStore";

export type PriorityMove = "first" | "up" | "down" | "remove";

export function openTask(task: Pick<Task, "status">): boolean {
  return task.status !== "done" && task.status !== "closed";
}

export function readPriorityIds(raw: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(ids)
      ? [
          ...new Set(
            ids.filter(
              (id): id is string => typeof id === "string" && id.length > 0,
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}

/** Preserve saved positions for tasks absent from the current board, e.g. during a refresh. */
export function movePriority(
  ids: string[],
  openIds: ReadonlySet<string>,
  id: string,
  move: PriorityMove,
): string[] {
  if (!openIds.has(id)) return ids;
  const rest = ids.filter((other) => other !== id);
  if (move === "remove") return rest;
  if (move === "first") return [id, ...rest];
  const visible = ids.filter((other) => openIds.has(other));
  const index = visible.indexOf(id);
  const neighbor = visible[index + (move === "up" ? -1 : 1)];
  if (index < 0 || !neighbor) return ids;
  const next = [...ids];
  next[ids.indexOf(id)] = neighbor;
  next[ids.indexOf(neighbor)] = id;
  return next;
}

export type AgentWork = { assigned: number; running: Task[] };

/** The run map names the reporting agent by handle, which may differ from the assignee. */
export function mapAgentWork(
  agents: readonly Pick<Agent, "id" | "name">[],
  tasks: readonly Task[],
  runs: ReadonlyMap<string, readonly string[]>,
) {
  const work = new Map<string, AgentWork>();
  const byHandle = new Map<string, string | null>();
  function recordHandle(handle: string, id: string) {
    const prior = byHandle.get(handle);
    byHandle.set(handle, prior === undefined || prior === id ? id : null);
  }
  for (const agent of agents) {
    work.set(agent.id, { assigned: 0, running: [] });
    recordHandle(agent.name, agent.id);
  }
  // A joint task can name a peer missing from this server's agent directory.
  for (const task of tasks) {
    if (
      task.claimedByType === "agent" &&
      task.claimedById &&
      task.claimedByName &&
      byHandle.has(task.claimedByName)
    ) {
      recordHandle(task.claimedByName, task.claimedById);
    }
  }
  for (const task of tasks) {
    if (!openTask(task)) continue;
    const owner =
      task.claimedByType === "agent" && task.claimedById
        ? work.get(task.claimedById)
        : undefined;
    if (owner) owner.assigned++;
    for (const handle of runs.get(task.id) ?? []) {
      const runner = byHandle.get(handle);
      if (runner) work.get(runner)?.running.push(task);
    }
  }
  return work;
}

/** Two directory refresh periods, also the freshness window for a confirmed task run. */
const FRESH_ACTIVITY_MS = 120_000;
export function capacityState(input: {
  connected: boolean;
  now: number;
  observedAt: number | undefined;
  agent: Pick<Agent, "status">;
  held: boolean;
  activity: AgentActivityState | undefined;
  display: Pick<
    AgentDisplayState,
    "activity" | "isOnline" | "blocked" | "paused" | "likelyOnline"
  >;
  mappedRuns: number;
}): "unknown" | "busy" | "idle" | "unavailable" {
  const {
    connected,
    now,
    observedAt,
    agent,
    held,
    activity,
    display,
    mappedRuns,
  } = input;
  if (
    !connected ||
    !observedAt ||
    Math.abs(now - observedAt) > FRESH_ACTIVITY_MS
  )
    return "unknown";
  if (
    held ||
    display.blocked ||
    display.paused ||
    agent.status === "stopped" ||
    activity?.credentialHold
  )
    return "unavailable";
  if (!activity || display.likelyOnline) return "unknown";
  if (!display.isOnline || display.activity === "error") return "unavailable";
  if (display.activity === "thinking" || display.activity === "working")
    return "busy";
  if (
    display.activity === "online" &&
    activity.detailKind === "idle" &&
    agent.status === "active" &&
    !mappedRuns
  )
    return "idle";
  return "unknown";
}
`],
  ["components/task/controlCenter/TaskResources.tsx", null, `import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import api from "../../../api/client";
import {
  connectedSocketServerId,
  getSocket,
  onSocketCreated,
} from "../../../api/socket";
import { isSendAlreadyEchoed } from "../../../features/composer/echoedSend";
import { useServerPermissions } from "../../../hooks/useServerPermissions";
import { useAgentActivitySubscription } from "../../../store/agentActivitySubscriptions";
import {
  isAgentInMemberLists,
  useAgentCurrentActivityState,
  useAgentDisplayState,
  useAgentStore,
  type Agent,
} from "../../../store/agentStore";
import { useAuthStore } from "../../../store/authStore";
import { useMessageStore } from "../../../store/messageStore";
import {
  getPresenceClockNowMs,
  subscribePresenceClock,
} from "../../../store/presenceClock";
import {
  TASK_V2_CONVERSATIONS_FLAG_KEY,
  useServerFeatureFlag,
} from "../../../store/serverFeatureFlags";
import { useServerStore } from "../../../store/serverStore";
import type { Task } from "../../../store/taskStore";
import { useStoredChannel } from "../../../store/useStoredChannel";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { readinessHolds } from "../../../utils/readinessCopy";
import {
  directTaskConversationChannelId,
  opensAsTaskConversation,
} from "../../../utils/taskConversation";
import { canWriteTasksInChannel } from "../taskChannelWrite";
import TaskProperties from "../TaskProperties";
import {
  capacityState,
  mapAgentWork,
  movePriority,
  openTask,
  readPriorityIds,
  type AgentWork,
  type PriorityMove,
} from "./taskResourceModel";

const PRIORITIES_CHANGED = "raft:control-center-priorities";
const emptySnapshot = () => null;

/** A one-based rank for explicitly prioritised, visible open tasks. Equal ranks retain the caller's order. */
export function useTaskPriorities(
  serverId: string,
  userId: string,
  tasks: readonly Task[],
) {
  const key = \`raft.controlCenter.priorities.v1.\${JSON.stringify([serverId, userId])}\`;
  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);
  const subscribe = useCallback(
    (changed: () => void) => {
      const storage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) changed();
      };
      window.addEventListener("storage", storage);
      window.addEventListener(PRIORITIES_CHANGED, changed);
      return () => {
        window.removeEventListener("storage", storage);
        window.removeEventListener(PRIORITIES_CHANGED, changed);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(subscribe, getSnapshot, emptySnapshot);
  const openIds = useMemo(
    () => new Set(tasks.filter(openTask).map((t) => t.id)),
    [tasks],
  );
  const ranks = useMemo(
    () =>
      new Map(
        readPriorityIds(raw)
          .filter((id) => openIds.has(id))
          .map((id, i) => [id, i + 1]),
      ),
    [raw, openIds],
  );
  const rankOf = (id?: string): number | null =>
    id ? (ranks.get(id) ?? null) : null;
  function compare(a?: string, b?: string): number {
    return (rankOf(a) ?? ranks.size + 1) - (rankOf(b) ?? ranks.size + 1);
  }
  function move(id: string, direction: PriorityMove): boolean {
    if (!serverId || !userId || !openIds.has(id)) return false;
    try {
      const latest = readPriorityIds(window.localStorage.getItem(key));
      window.localStorage.setItem(
        key,
        JSON.stringify(movePriority(latest, openIds, id, direction)),
      );
      window.dispatchEvent(new Event(PRIORITIES_CHANGED));
      return true;
    } catch {
      return false;
    }
  }
  return { serverId, userId, rankOf, compare, count: ranks.size, move };
}
export type TaskPriorities = ReturnType<typeof useTaskPriorities>;

/** Resolve the same local destination as the original task dialog, only on explicit send. */
async function priorityNoteDestination(
  task: Task,
  joint: boolean,
  taskV2: boolean,
): Promise<string> {
  if (opensAsTaskConversation(task, taskV2)) {
    const direct = !joint && directTaskConversationChannelId(task);
    if (direct) return direct;
    const { data } = await api.post(\`/tasks/\${task.id}/conversation\`);
    if (
      typeof data?.conversationChannelId === "string" &&
      data.conversationChannelId
    )
      return data.conversationChannelId;
  } else if (!task.isLegacy && task.messageId) {
    const { data } = await api.post(\`/channels/\${task.channelId}/threads\`, {
      parentMessageId: task.messageId,
    });
    if (typeof data?.threadChannelId === "string" && data.threadChannelId)
      return data.threadChannelId;
  }
  throw new Error("Task discussion unavailable");
}

function PriorityNote({
  task,
  rank,
  serverId,
  userId,
  joint,
}: {
  task: Task;
  rank: number | null;
  serverId: string;
  userId: string;
  joint: boolean;
}) {
  const taskV2 = useServerFeatureFlag(TASK_V2_CONVERSATIONS_FLAG_KEY).enabled;
  const message =
    rank === null
      ? "这项任务目前未列入我的优先队列。"
      : \`我把这项任务列在我的优先队列第 \${rank} 位，请按这个顺序安排。\`;
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    message: string;
    posted: boolean;
  } | null>(null);
  const pending = useRef(false);
  const lastAttempt = useRef<{ message: string; randomId: string } | null>(
    null,
  );
  const posted = receipt?.message === message && receipt.posted;
  async function send() {
    if (pending.current || posted) return;
    pending.current = true;
    setBusy(true);
    setReceipt(null);
    let destination: string | undefined;
    try {
      const epoch = useServerStore.getState().serverEpoch;
      const sameViewer = () =>
        useAuthStore.getState().user?.id === userId &&
        useServerStore.getState().current?.id === serverId &&
        useServerStore.getState().serverEpoch === epoch;
      if (!sameViewer()) throw new Error("Task viewer changed");
      destination = await priorityNoteDestination(task, joint, taskV2);
      if (!sameViewer()) throw new Error("Task viewer changed");
      const attempt =
        lastAttempt.current?.message === message
          ? lastAttempt.current
          : { message, randomId: crypto.randomUUID() };
      lastAttempt.current = attempt;
      await useMessageStore
        .getState()
        .sendMessage(
          destination,
          message,
          undefined,
          undefined,
          undefined,
          attempt.randomId,
        );
      setReceipt({ message, posted: true });
    } catch {
      const attempt = lastAttempt.current;
      const echoed =
        !!destination &&
        attempt?.message === message &&
        isSendAlreadyEchoed(destination, attempt.randomId);
      setReceipt({ message, posted: echoed });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-callout">
        向原任务说明优先级
      </summary>
      <blockquote className="cc-copy mt-2 border-l-2 border-line-seam pl-3">
        {message}
      </blockquote>
      <div className="cc-actions">
        <button type="button" disabled={busy || posted} onClick={send}>
          {busy ? "正在发送…" : "将这条消息发到原任务"}
        </button>
      </div>
      {receipt?.message === message && (
        <p role="status" className="cc-state mt-2">
          {receipt.posted ? "已发到原任务讨论。" : "未能确认发送，请重试。"}
        </p>
      )}
    </details>
  );
}

/** Focus view for a task or a task-backed decision. Mount outside a clickable board tile. */
export function TaskResources({
  task,
  priorities,
}: {
  task: Task;
  priorities: TaskPriorities;
}) {
  const currentServer = useServerStore((s) => s.current?.id);
  const currentUser = useAuthStore((s) => s.user?.id);
  const parent = useStoredChannel(task.channelId);
  const { capabilities, role } = useServerPermissions();
  const [saveError, setSaveError] = useState<string | null>(null);
  if (
    currentServer !== priorities.serverId ||
    currentUser !== priorities.userId
  )
    return null;
  const active = openTask(task);
  const rank = priorities.rankOf(task.id);
  const writable =
    !task.isLegacy &&
    !task.readOnlyReason &&
    !!parent &&
    canWriteTasksInChannel(parent) &&
    !isJointChannelReadOnly(parent) &&
    (parent.type === "dm" || !!parent.loungeAgentId || parent.joined === true);
  const canAssign =
    writable &&
    task.status !== "done" &&
    (capabilities.assignTasks || role === "guest");
  function change(move: PriorityMove) {
    setSaveError(priorities.move(task.id, move) ? null : task.id);
  }
  return (
    <>
      {active && (
        <section className="cc-section" aria-label="我的优先顺序">
          <h2>我的优先顺序</h2>
          <p className="cc-state" aria-live="polite">
            {rank === null ? "未列入优先队列" : \`优先队列第 \${rank} 位\`} ·
            仅保存在这台设备
          </p>
          <div className="cc-actions">
            {rank !== 1 && (
              <button type="button" onClick={() => change("first")}>
                排到第一位
              </button>
            )}
            {rank !== null && (
              <>
                <button
                  type="button"
                  disabled={rank === 1}
                  onClick={() => change("up")}
                >
                  上移一位
                </button>
                <button
                  type="button"
                  disabled={rank === priorities.count}
                  onClick={() => change("down")}
                >
                  下移一位
                </button>
                <button type="button" onClick={() => change("remove")}>
                  移出优先队列
                </button>
              </>
            )}
          </div>
          {saveError === task.id && (
            <p role="alert" className="cc-state">
              无法保存顺序，请检查浏览器存储权限。
            </p>
          )}
          {writable && (
            <PriorityNote
              key={JSON.stringify([
                priorities.serverId,
                priorities.userId,
                task.id,
              ])}
              task={task}
              rank={rank}
              joint={parent?.type === "joint"}
              serverId={priorities.serverId}
              userId={priorities.userId}
            />
          )}
        </section>
      )}
      <section className="cc-section" aria-label="任务负责人">
        <h2>任务负责人</h2>
        {canAssign ? (
          <TaskProperties key={task.id} task={task} />
        ) : (
          <p className="cc-state">
            {task.claimedById
              ? \`\${task.claimedByType === "agent" ? "Agent" : task.claimedByType === "user" ? "成员" : "负责人"} · \${task.claimedByName || task.claimedById}\`
              : "尚未分配"}
          </p>
        )}
      </section>
    </>
  );
}

function subscribeConnection(changed: () => void) {
  let socket = getSocket();
  const detach = () => {
    socket.off("connect", changed);
    socket.off("disconnect", changed);
  };
  const attach = () => {
    socket.on("connect", changed);
    socket.on("disconnect", changed);
  };
  attach();
  const stop = onSocketCreated((next) => {
    detach();
    socket = next;
    attach();
    changed();
  });
  return () => {
    stop();
    detach();
  };
}

const CAPACITY_TEXT = {
  busy: "运行中",
  idle: "运行时报告空闲",
  unavailable: "当前不可用",
  unknown: "可用性未确认",
};
function AgentCapacityRow({
  agent,
  work,
  connected,
  now,
  boardReady,
}: {
  agent: Agent;
  work: AgentWork;
  connected: boolean;
  now: number;
  boardReady: boolean;
}) {
  const display = useAgentDisplayState(agent.id, agent);
  const activity = useAgentCurrentActivityState(agent.id);
  const observedAt = useAgentStore((s) => s.agentActivityObservedAt[agent.id]);
  const state = capacityState({
    agent,
    activity,
    display,
    connected,
    now,
    observedAt,
    held: readinessHolds(agent.readiness),
    mappedRuns: work.running.length,
  });
  return (
    <li className="border-b border-line-seam py-2">
      <div className="cc-meta flex-wrap">
        <strong className="text-foreground">
          {agent.displayName || agent.name}
        </strong>
        <span>{CAPACITY_TEXT[state]}</span>
      </div>
      <p className="cc-state mt-1">
        {boardReady
          ? \`负责的可见未结任务 \${work.assigned} 项\`
          : "任务分配待同步"}
      </p>
      {boardReady && state === "busy" && (
        <p className="mt-1 break-words text-callout">
          {work.running.length
            ? \`正在推进 \${work.running.map((task) => \`#\${task.taskNumber} \${task.title}\`).join("、")}\`
            : "当前工作尚未关联到可见任务。"}
        </p>
      )}
    </li>
  );
}

export interface AgentCapacityProps {
  serverId: string;
  tasks: readonly Task[];
  /** The existing useTaskRuns result, keyed by task id, with agent handles as values. */
  runs: ReadonlyMap<string, readonly string[]>;
  boardStatus: "loading" | "stale" | "ready";
}
function AgentCapacityList({
  serverId,
  tasks,
  runs,
  boardStatus,
}: AgentCapacityProps) {
  const agents = useAgentStore((s) => s.agents);
  const loading = useAgentStore((s) => s.loading);
  const server = useServerStore((s) => s.current?.id);
  const socketServer = useSyncExternalStore(
    subscribeConnection,
    connectedSocketServerId,
    emptySnapshot,
  );
  const now = useSyncExternalStore(
    subscribePresenceClock,
    getPresenceClockNowMs,
    getPresenceClockNowMs,
  );
  const roster = useMemo(
    () =>
      agents.filter(
        (a) =>
          server === serverId &&
          (!a.serverId || a.serverId === serverId) &&
          isAgentInMemberLists(a) &&
          !a.raftbenchService,
      ),
    [agents, serverId, server],
  );
  useAgentActivitySubscription(roster.map((a) => a.id).join(","));
  const work = useMemo(
    () => mapAgentWork(agents, tasks, runs),
    [agents, tasks, runs],
  );
  if (!roster.length)
    return (
      <p className="cc-empty" role="status">
        {loading ? "正在读取 Agent…" : "暂无可显示的 Agent 状态。"}
      </p>
    );
  return (
    <ul aria-label="Agent 工作状态">
      {roster.map((agent) => (
        <AgentCapacityRow
          key={agent.id}
          agent={agent}
          work={work.get(agent.id)!}
          connected={socketServer === serverId}
          now={now}
          boardReady={boardStatus === "ready"}
        />
      ))}
    </ul>
  );
}

/** Board disclosure. Detailed activity is subscribed only while the roster is visible. */
export function AgentCapacity(props: AgentCapacityProps) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details
      className="cc-section"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Agent 工作状态与任务分配
      </summary>
      {expanded && <AgentCapacityList {...props} />}
    </details>
  );
}
`],
  ["components/task/controlCenter/taskRunMatch.ts", null, `import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import type { Task } from "../../../store/taskStore";

const FRESH_MS = 2 * 60 * 1000;

export interface TaskRunTarget {
  conversationId: string | null;
  sourceThreadId: string | null;
  sourceMessageId: string | null;
}

export type TaskRunInput = Task & { sourceThreadId?: string | null };

/** The task conversation, or the one recorded source thread. A missing id matches nothing. */
export function taskRunTarget(task: TaskRunInput): TaskRunTarget {
  return {
    conversationId: task.conversationChannelId ?? null,
    sourceThreadId:
      task.sourceRecorded === false ? null : (task.sourceThreadId ?? null),
    sourceMessageId:
      task.sourceRecorded === false ? null : (task.sourceMessageId ?? null),
  };
}

/**
 * Names the one task a running turn belongs to. A hidden, unresolved, stale,
 * disconnected, or ambiguous trigger matches nothing.
 */
export function taskIdForRunningTurn(
  tasks: readonly TaskRunInput[],
  turn: RunningTurnView | undefined,
  now: number,
  connected: boolean,
): string | null {
  if (!connected || !turn?.running) return null;
  // endedAt on a running turn is when the server read it, not when it finished.
  if (!Number.isFinite(turn.endedAt) || Math.abs(now - turn.endedAt) > FRESH_MS)
    return null;
  const trigger = turn.trigger;
  if (!trigger || trigger.hidden || trigger.unresolved || !trigger.channelId)
    return null;
  const matches = tasks.filter((task) => {
    const target = taskRunTarget(task);
    if (trigger.channelId === target.conversationId) return true;
    if (target.sourceThreadId && trigger.channelId === target.sourceThreadId)
      return true;
    return Boolean(
      target.sourceMessageId &&
        trigger.channelId === task.channelId &&
        trigger.messageId === target.sourceMessageId,
    );
  });
  return matches.length === 1 ? matches[0].id : null;
}

/** A live typing signal names a task only when it is in that task's own conversation. */
export function taskIdForTyping(
  tasks: readonly TaskRunInput[],
  channelId: string,
): string | null {
  const matches = tasks.filter(
    (task) => task.conversationChannelId === channelId,
  );
  return matches.length === 1 ? matches[0].id : null;
}
`],
  ["components/task/controlCenter/useControlCenterBoard.ts", null, `import { useEffect, useState } from "react";
import api from "../../../api/client";
import { useTaskStore, type Task } from "../../../store/taskStore";
import {
  serverTaskPageParams,
  type ServerTaskBoardFilters,
} from "../tasksPage/tasksPageApi";

type Board = { tasks: Task[]; status: "loading" | "ready" | "stale" };
export function useControlCenterBoard(serverId: string): Board {
  const [board, setBoard] = useState<Board>({ tasks: [], status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    const options = {
      signal: controller.signal,
      headers: { "X-Server-Id": serverId },
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let busy = false,
      again = false;
    async function list(filters: ServerTaskBoardFilters) {
      const result: Task[] = [];
      let cursor: string | null = null;
      do {
        const params = serverTaskPageParams({
          filters,
          sort: "activity",
          detail: "summary",
          limit: 100,
          cursor,
        });
        const { data } = await api.get<{
          tasks: Task[];
          next_cursor?: string | null;
        }>(\`/tasks/server?\${params}\`, options);
        if (!Array.isArray(data.tasks)) throw new Error("Invalid task board");
        result.push(...data.tasks);
        const next = data.next_cursor ?? null;
        if (next && next === cursor) throw new Error("Repeated task page");
        cursor = next;
      } while (cursor && !controller.signal.aborted);
      return result;
    }
    async function refresh() {
      if (controller.signal.aborted || document.hidden) return;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const [open, done] = await Promise.all([
          list({ statuses: ["todo", "in_progress", "backlog"] }),
          list({
            statuses: ["done", "closed"],
            completedSince: new Date(Date.now() - 7 * 86400000).toISOString(),
          }),
        ]);
        if (!controller.signal.aborted)
          setBoard({
            tasks: [
              ...new Map([...open, ...done].map((t) => [t.id, t])).values(),
            ],
            status: "ready",
          });
      } catch (e) {
        if (!controller.signal.aborted) {
          const status = (e as { response?: { status?: number } }).response
            ?.status;
          setBoard((b) => ({
            tasks: status === 403 || status === 401 ? [] : b.tasks,
            status: "stale",
          }));
        }
      } finally {
        busy = false;
        if (again) {
          again = false;
          schedule();
        }
      }
    }
    function schedule() {
      if (!controller.signal.aborted && !timer)
        timer = setTimeout(() => {
          timer = undefined;
          void refresh();
        }, 450);
    }
    const unsub = useTaskStore.subscribe((s, p) => {
      if (
        s.liveRevision !== p.liveRevision ||
        s.serverTasksGeneration !== p.serverTasksGeneration
      )
        schedule();
    });
    const interval = setInterval(schedule, 30000);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("focus", schedule);
    void refresh();
    return () => {
      controller.abort();
      unsub();
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("focus", schedule);
    };
  }, [serverId]);
  return board;
}
`],
  ["components/task/controlCenter/useTaskRuns.ts", null, `import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../../api/client";
import { getSocket, onSocketCreated } from "../../../api/socket";
import { useAgentTypingStore } from "../../../store/agentTypingStore";
import { useAgentStore } from "../../../store/agentStore";
import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import {
  taskIdForRunningTurn,
  taskIdForTyping,
  type TaskRunInput,
} from "./taskRunMatch";

export {
  taskIdForRunningTurn,
  taskIdForTyping,
  taskRunTarget,
} from "./taskRunMatch";
export type { TaskRunInput, TaskRunTarget } from "./taskRunMatch";
const POLL_MS = 30_000;
const EMPTY: ReadonlyMap<string, readonly string[]> = new Map();
type Observed = {
  taskId: string;
  agentId: string;
  name: string;
  until: number;
};

export function useTaskRuns(
  tasks: readonly TaskRunInput[],
  enabled: boolean,
): ReadonlyMap<string, readonly string[]> {
  const typing = useAgentTypingStore((s) => s.byChannel);
  const agents = useAgentStore((s) => s.agents);
  const global = useAgentStore((s) => s.agentActivities);
  const activitySeen = useAgentStore((s) => s.agentActivityObservedAt);
  const [observed, setObserved] = useState<Observed[]>([]);
  const [clock, setClock] = useState(Date.now);
  const names = useMemo(
    () => new Map(agents.map((a) => [a.id, a.name])),
    [agents],
  );
  const candidates = useMemo(() => {
    const owners = new Map<string, string>();
    for (const t of tasks) {
      if (
        t.status !== "done" &&
        t.status !== "closed" &&
        t.claimedByType === "agent" &&
        t.claimedById
      )
        owners.set(
          t.claimedById,
          names.get(t.claimedById) || t.claimedByName || "",
        );
    }
    // A collaborator actively replying may be working on a task assigned to someone else.
    for (const a of agents) {
      const kind = global[a.id]?.activity;
      if ((kind === "working" || kind === "thinking") && a.status === "active")
        owners.set(a.id, a.name);
    }
    return [...owners]
      .filter(([, name]) => Boolean(name))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [tasks, agents, global, names]);
  // A new streamed row must not cancel all pending reads: compare the identifiers that affect attribution.
  const taskSignature = JSON.stringify(
    tasks.map((t) => [
      t.id,
      t.channelId,
      t.conversationChannelId,
      t.sourceRecorded,
      t.sourceMessageId,
      t.sourceThreadId,
    ]),
  );
  const candidateSignature = JSON.stringify(candidates);
  const input = useRef({ tasks, candidates });
  useEffect(() => {
    input.current = { tasks, candidates };
  }, [tasks, candidates]);
  useEffect(() => {
    if (!enabled) {
      setObserved([]);
      return;
    }
    const controller = new AbortController();
    const { tasks: readTargets, candidates: readers } = input.current;
    let busy = false,
      revision = 0;
    async function read() {
      if (busy || document.hidden || controller.signal.aborted) return;
      busy = true;
      const epoch = revision;
      const result: Observed[] = [];
      try {
        for (
          let i = 0;
          i < readers.length && !controller.signal.aborted;
          i += 3
        ) {
          await Promise.all(
            readers.slice(i, i + 3).map(async ([agentId, name]) => {
              try {
                const { data } = await api.get<{ current?: RunningTurnView }>(
                  \`/agents/\${agentId}/activity-summaries\`,
                  {
                    params: { limit: 1 },
                    signal: controller.signal,
                    timeout: 8000,
                  },
                );
                const taskId = taskIdForRunningTurn(
                  readTargets,
                  data.current,
                  Date.now(),
                  true,
                );
                if (taskId)
                  result.push({
                    taskId,
                    agentId,
                    name,
                    until: Date.now() + POLL_MS * 2,
                  });
              } catch {
                /* No visible fresh run for this agent. */
              }
            }),
          );
        }
        if (!controller.signal.aborted && revision === epoch) {
          setClock(Date.now());
          setObserved(result);
        }
      } finally {
        busy = false;
      }
    }
    function disconnected() {
      revision++;
      setObserved([]);
    }
    let detach = () => {};
    function bind(s: ReturnType<typeof getSocket>) {
      detach();
      s.on("disconnect", disconnected);
      s.on("connect", read);
      detach = () => {
        s.off("disconnect", disconnected);
        s.off("connect", read);
      };
    }
    bind(getSocket());
    const stopSocket = onSocketCreated(bind);
    const poll = setInterval(read, POLL_MS),
      expiry = setInterval(() => setClock(Date.now()), 5000);
    document.addEventListener("visibilitychange", read);
    void read();
    return () => {
      controller.abort();
      clearInterval(poll);
      clearInterval(expiry);
      detach();
      stopSocket();
      document.removeEventListener("visibilitychange", read);
    };
  }, [enabled, taskSignature, candidateSignature]);
  return useMemo(() => {
    if (!enabled) return EMPTY;
    const result = new Map<string, string[]>();
    function add(id: string, name: string) {
      const people = result.get(id) ?? [];
      if (!people.includes(name)) result.set(id, [...people, name]);
    }
    for (const o of observed) {
      const activity = global[o.agentId]?.activity;
      const newerState = (activitySeen[o.agentId] ?? 0) >= o.until - POLL_MS * 2;
      const stopped = newerState && (activity === "error" || activity === "offline" || activity === "online");
      if (o.until > clock && !stopped) add(o.taskId, o.name);
    }
    for (const [channelId, entries] of Object.entries(typing)) {
      const id = taskIdForTyping(tasks, channelId);
      if (!id) continue;
      for (const entry of entries) {
        if (entry.deadline <= Date.now()) continue;
        const name =
          names.get(entry.agentId) ||
          tasks.find((t) => t.claimedById === entry.agentId)?.claimedByName;
        if (name) add(id, name);
      }
    }
    return result;
  }, [enabled, observed, clock, global, activitySeen, typing, tasks, names]);
}
`],
];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const target = name => path.join('packages/web/src', name);
for (const [name, before, content] of entries) {
  const file = target(name);
  if (!fs.existsSync(file)) {
    if (before) throw new Error('Missing prerequisite: ' + name);
    continue;
  }
  const current = fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if (current !== content && sha(current) !== before) throw new Error('Incompatible existing overlay: ' + name);
}
for (const [name, , content] of entries) {
  const file=target(name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,content);
}
console.log('Applied task control center overlay');
