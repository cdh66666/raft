// Self-hosted web overlay for the signed-in user's cross-thread decision window.
// Apply from the raft-source root during the preview web build.
const fs = require('node:fs');
const path = require('node:path');
const root = 'packages/web/src';
const app = path.join(root, 'App.tsx');
let code = fs.readFileSync(app, 'utf8').replace(/\r\n/g, '\n');
function insertOnce(anchor, extra) {
  const target = anchor + '\n' + extra;
  if (code.includes(target)) return;
  if (code.split(anchor).length !== 2 || code.includes(extra)) throw new Error('Unexpected App.tsx layout at ' + anchor);
  code = code.replace(anchor, () => target);
}
insertOnce('import NotificationRuntime from "./notifications/NotificationRuntime";', 'import { FloatingDecisions } from "./components/actions/FloatingDecisions";');
insertOnce('      <DesktopNativeNotifications />', '      <FloatingDecisions />');
const sources = new Map([
  ["components/actions/FloatingDecisions.tsx", `import { useEffect, useState } from "react";
import { BellRing, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { useMatch } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useServerStore } from "../../store/serverStore";
import { ActionCard } from "./ActionCard";
import { watchPendingDecisions } from "./pendingDecisionQueue";
import type { Decision } from "./pendingDecisionQueue";

export function FloatingDecisions() {
  const user = useAuthStore(s => s.user);
  const server = useServerStore(s => s.current);
  const route = useMatch("/s/:serverSlug/*");
  if (!user || !server || server.slug !== route?.params.serverSlug) return null;
  return <DecisionWindow key={[server.id, user.id, user.name].join(":")} serverId={server.id} userId={user.id} handle={user.name} />;
}

function DecisionWindow({ userId, handle, serverId }: { userId: string; handle: string; serverId: string }) {
  const [items, setItems] = useState<Decision[]>([]);
  const [selected, setSelected] = useState<string>();
  const [folded, setFolded] = useState<Set<string>>(() => new Set());
  useEffect(() => watchPendingDecisions(userId, handle, serverId, setItems), [userId, handle, serverId]);
  const index = Math.max(0, items.findIndex(item => item.id === selected));
  const current = items[index];
  if (!current) return null;
  const collapsed = items.every(item => folded.has(item.id));
  const iconButton = "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline focus-visible:outline-2 disabled:opacity-30";
  return <aside aria-label="待你拍板" data-testid="floating-decisions" className="fixed right-3 top-[max(3.5rem,env(safe-area-inset-top))] z-40 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line-seam bg-layer-canvas text-foreground shadow-lg sm:right-5" style={{ width: collapsed ? 'auto' : '24rem' }}>
    <div className="flex items-center gap-2 px-3 py-2">
      <BellRing size={16} aria-hidden="true" />
      <span role="status" aria-live="polite" className="flex-1 text-sm font-semibold">待你拍板 · {items.length}</span>
      {items.length > 1 && !collapsed && <div className="flex items-center gap-1">
        <button type="button" className={iconButton} aria-label="上一项" disabled={index === 0} onClick={() => setSelected(items[index - 1]?.id)}><ChevronLeft size={16} /></button>
        <span className="text-xs text-muted-foreground">{index + 1}/{items.length}</span>
        <button type="button" className={iconButton} aria-label="下一项" disabled={index + 1 === items.length} onClick={() => setSelected(items[index + 1]?.id)}><ChevronRight size={16} /></button>
      </div>}
      <button type="button" className={iconButton} aria-label={collapsed ? '展开待拍板' : '收起待拍板'} aria-expanded={!collapsed} onClick={() => setFolded(collapsed ? new Set() : new Set(items.map(item => item.id)))}>{collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</button>
    </div>
    <div hidden={collapsed} className="overflow-y-auto overscroll-contain border-t border-line-seam px-3 pb-3" style={{ maxHeight: 'min(65dvh, 34rem)' }}>
      <p className="my-2 truncate text-xs text-muted-foreground" title={current.place}>{current.place}</p>
      <ActionCard key={current.id} messageId={current.id} channelId={current.channelId} parentChannelId={current.parentChannelId} metadata={current.metadata} />
    </div>
  </aside>;
}
`],
  ["components/actions/pendingDecisionQueue.ts", `import type { ActionCardMetadata } from "@botiverse/raft-shared";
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

type Hit = Pick<MessageSearchResult, "id" | "channelId" | "parentChannelId" | "parentChannelName" | "channelName" | "createdAt" | "content" | "channelArchivedAt" | "parentChannelArchivedAt" | "taskTitle">;
interface SearchPage { results: Hit[]; hasMore?: boolean }
interface ReadResult { messages: Array<{ id: string; actionMetadata?: ActionCardMetadata }> }
const period = 30_000;
const maxAge = 30 * 24 * 60 * 60 * 1000;

export function watchPendingDecisions(userId: string, handle: string, serverId: string, publish: (items: Decision[]) => void) {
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
      active.set(hit.id, { id: hit.id, channelId: hit.channelId, parentChannelId: hit.parentChannelId || hit.channelId, place: hit.taskTitle || hit.parentChannelName || hit.channelName, createdAt: hit.createdAt, metadata });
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
    const card = (msg: { actionMetadata?: ActionCardMetadata }) => {
      if (pendingFor(msg?.actionMetadata, userId, serverId)) wake();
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
]);
for (const [name, content] of sources) {
  const target = path.join(root, name);
  if (fs.existsSync(target) && fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== content) throw new Error('Conflicting local file: ' + name);
}
for (const [name, content] of sources) fs.writeFileSync(path.join(root, name), content);
fs.writeFileSync(app, code);
console.log('Applied floating decisions web overlay.');
