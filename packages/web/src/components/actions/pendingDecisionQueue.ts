import type { ActionCardMetadata } from "@botiverse/raft-shared";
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
  const question = /^@([^,]+), .+? asked you (?:a question|\d+ questions):/i.exec(content);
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
      const { data } = await api.get<ReadResult>(`/messages/context/${encodeURIComponent(hit.id)}`, { ...opts, params: { channelId: hit.channelId, before: 0, after: 0 } });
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
