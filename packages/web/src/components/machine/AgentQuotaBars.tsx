import { useEffect, useMemo, useSyncExternalStore } from "react";
import api from "../../api/client";
import { useAgentStore } from "../../store/agentStore";
import { useAuthStore } from "../../store/authStore";
import type { Agent } from "../../store/agentStore";
import { useMachineStore } from "../../store/machineStore";
import { useServerStore } from "../../store/serverStore";

// Quota follows the agent's avatar on every surface. Two readings — the
// 5-hour window and the week — each drawn as a thin strip above the avatar.
// Strip length is what is LEFT (full = untouched, empty = 0%). A real 0%
// keeps the empty track and says so in red; a window the Computer did not
// return gets no track at all, never a made-up number.
//
// One snapshot per server+machine+provider feeds every avatar that needs it,
// so a page with many agents sends one read, not one per face. The same
// client capabilities the Computer page uses keep account ownership and
// unsupported reasons in the answer.

const CAP = "X-Raft-Client-Capabilities";
const CAPV = "runtime-usage-window-scope@2,runtime-usage-account-folders@1,runtime-usage-credits@1,runtime-usage-unsupported-reason@1";

type Window = { label?: string; usedRatio?: number; status?: string; resetsAt?: string; scope?: { kind?: string; name?: string } };
type Account = { accountKey?: string; agentIds?: string[]; health?: string; unsupportedReason?: string; windows?: Window[] };
type Snapshot = { collectedAt?: string; accounts?: Account[] };
type Entry = { state: "loading" | "ready" | "empty" | "error"; snapshot: Snapshot | null; err?: string; at?: number; refreshing?: boolean; stale?: boolean };
const cache = new Map<string, Entry>();
const inflight = new Set<string>();
const listeners = new Set<() => void>();
const MEMBER_READ_INTERVAL_MS = 60_000;
const memberReads = new Map<string, { count: number; read: () => void }>();
let memberReadTimer: ReturnType<typeof setInterval> | undefined;
let viewerGeneration = 0;
let version = 0;
const emit = () => { version += 1; for (const listener of listeners) listener(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };
const getVersion = () => version;
// Discard replies from an earlier sign-in, including a sign-out and sign-in as the same viewer.
useAuthStore.subscribe((state, previous) => {
  if ((state.user?.id ?? "") === (previous.user?.id ?? "")) return;
  viewerGeneration += 1;
  cache.clear();
  inflight.clear();
  emit();
});

function readVisibleMemberQuotas() {
  if (document.visibilityState !== "visible") return;
  for (const { read } of memberReads.values()) read();
}

function watchMemberQuota(key: string, read: () => void) {
  const entry = memberReads.get(key) ?? { count: 0, read };
  entry.count += 1;
  memberReads.set(key, entry);
  if (memberReadTimer === undefined) {
    memberReadTimer = setInterval(readVisibleMemberQuotas, MEMBER_READ_INTERVAL_MS);
    document.addEventListener("visibilitychange", readVisibleMemberQuotas);
  }
  return () => {
    entry.count -= 1;
    if (entry.count === 0) memberReads.delete(key);
    if (memberReads.size !== 0) return;
    clearInterval(memberReadTimer);
    memberReadTimer = undefined;
    document.removeEventListener("visibilitychange", readVisibleMemberQuotas);
  };
}

function providerOf(runtime: string | undefined): string {
  if (/claude/i.test(runtime ?? "")) return "claude";
  if (/codex/i.test(runtime ?? "")) return "codex";
  if (/grok/i.test(runtime ?? "")) return "grok";
  if (/antigravity/i.test(runtime ?? "")) return "antigravity";
  if (/kimi/i.test(runtime ?? "")) return "kimi";
  return "";
}

function remainingOf(window: Window): number | null {
  if (window.status === "limit_reached") return 0;
  if (typeof window.usedRatio !== "number") return null;
  return Math.max(0, Math.min(100, Math.round((1 - window.usedRatio) * 100)));
}

function pickWindow(windows: Window[], kind: "session" | "week"): Window | null {
  const matches = windows.filter((window) => {
    const label = window.label ?? "";
    return window.status !== "parse_unavailable" && (kind === "session" ? /session|5\s*[-–]?\s*h/i.test(label) : /week|7\s*day/i.test(label));
  });
  if (matches.length === 0) return null;
  return matches.reduce((tightest, window) => ((remainingOf(window) ?? 101) < (remainingOf(tightest) ?? 101) ? window : tightest));
}

function windowsForAgent(account: Account, agent: Agent): Window[] {
  const all = (account.windows ?? []).filter((window) => window.label !== "Current week (OAuth apps)");
  const model = String(agent.model ?? "").toLowerCase();
  if (/antigravity/i.test(agent.runtime ?? "")) {
    const group = /gemini/i.test(model) ? "gemini models" : /(?:claude|gpt)/i.test(model) ? "claude and gpt models" : "";
    const scoped = group ? all.filter((window) => window.scope?.kind === "models" && (window.scope.name ?? "").toLowerCase() === group) : [];
    return scoped.length > 0 ? scoped : all;
  }
  if (/claude/i.test(agent.runtime ?? "")) {
    const accountWide = all.filter((window) => !window.scope || window.scope.kind === "account");
    if (accountWide.length > 0) return accountWide;
    const ownModel = all.filter((window) => window.scope?.kind === "model" && model.includes((window.scope.name ?? "").toLowerCase()));
    if (ownModel.length > 0) return ownModel;
  }
  return all;
}

function reasonOf(entry: Entry | undefined, account: Account | undefined): string {
  if (!entry || entry.state === "loading") return "读取额度中…";
  if (entry.err) return entry.err;
  if (!account) return "未绑定额度账号";
  if (account.health === "reauth_required") return "账号登录已失效，需重新登录";
  if (account.health === "unsupported") {
    return account.unsupportedReason === "quota_unavailable" ? "API Key，不报订阅额度" : "该账号不支持读取额度";
  }
  return "";
}

async function load(viewerId: string, serverId: string, machineId: string, provider: string, online: boolean) {
  const key = `${viewerId}:${serverId}:${machineId}:${provider}`;
  if (useAuthStore.getState().user?.id !== viewerId || inflight.has(key)) return;
  const generation = viewerGeneration;
  const at = Date.now();
  inflight.add(key);
  if (!cache.has(key)) { cache.set(key, { state: "loading", snapshot: null }); emit(); }
  const url = `/servers/${serverId}/machines/${machineId}/runtime-account-usage/${provider}`;
  const headers = { [CAP]: CAPV };
  try {
    const { data } = await api.get<{ state?: string; snapshot?: Snapshot | null }>(url, { headers });
    if (generation !== viewerGeneration) return;
    const snapshot = data?.snapshot ?? null;
    const empty = !snapshot?.accounts?.length;
    // A stale answer is not a current reading (#57): keep the numbers for their
    // collection time, but mark them stale so no surface draws them as now.
    const stale = data?.state === "stale";
    cache.set(key, { state: empty ? "empty" : "ready", snapshot, at, stale });
    emit();
    if (online && (empty || stale)) {
      const current = cache.get(key);
      if (!current) return;
      cache.set(key, { ...current, refreshing: true });
      emit();
      try {
        const reply = await api.post<{ state?: string; snapshot?: Snapshot | null }>(`${url}/refresh`, { reason: "stale_or_missing" }, { headers });
        if (generation !== viewerGeneration) return;
        if (reply.data?.state === "fresh" && reply.data.snapshot?.accounts?.length) {
          cache.set(key, { state: "ready", snapshot: reply.data.snapshot, at, stale: false });
        } else if (empty) {
          cache.set(key, { state: "error", snapshot: null, err: "额度查询未返回数据", at });
        } else {
          // The refresh had no new snapshot: the old numbers stay, explicitly stale.
          cache.set(key, { state: "ready", snapshot, at, stale: true });
        }
      } finally {
        if (generation === viewerGeneration) {
          const latest = cache.get(key);
          if (latest) cache.set(key, { ...latest, refreshing: false });
          emit();
        }
      }
    }
  } catch (error) {
    if (generation !== viewerGeneration) return;
    const status = (error as { response?: { status?: number } })?.response?.status;
    const previous = cache.get(key)?.snapshot ?? null;
    cache.set(key, status === 401 || status === 403
      ? { state: "empty", snapshot: null, at }
      : { state: "error", snapshot: previous, stale: previous !== null, err: "额度读取失败", at });
  } finally {
    if (generation === viewerGeneration) {
      inflight.delete(key);
      emit();
    }
  }
}

export function useAgentQuota(agentId: string | undefined, watchMember = false) {
  const agent = useAgentStore((state) => state.agents.find((item) => item.id === agentId));
  const viewerId = useAuthStore((state) => state.user?.id ?? "");
  const serverId = useServerStore((state) => state.current?.id ?? null);
  const online = useMachineStore((state) => state.machines.find((machine) => machine.id === agent?.machineId)?.status === "online");
  const provider = providerOf(agent?.runtime);
  const machineId = agent?.machineId;
  const key = viewerId && serverId && machineId && provider ? `${viewerId}:${serverId}:${machineId}:${provider}` : null;
  useSyncExternalStore(subscribe, getVersion, getVersion);
  useEffect(() => {
    if (!key || !serverId || !machineId) return;
    if (!cache.has(key)) void load(viewerId, serverId, machineId, provider, online);
    if (!watchMember) return;
    const reread = () => {
      const lastRead = cache.get(key)?.at ?? 0;
      if (Date.now() - lastRead >= MEMBER_READ_INTERVAL_MS) {
        // A periodic read only retrieves a snapshot the machine has already published.
        void load(viewerId, serverId, machineId, provider, false);
      }
    };
    if (document.visibilityState === "visible") reread();
    return watchMemberQuota(key, reread);
  }, [viewerId, serverId, machineId, provider, online, key, watchMember]);
  const entry = key ? cache.get(key) : undefined;
  return useMemo(() => {
    if (!agent || !provider) return null;
    if (!entry?.snapshot?.accounts?.length) return { agent, provider, account: null, session: null, week: null, shared: false, stale: false, collectedAt: undefined as string | undefined, reason: reasonOf(entry, undefined) };
    const accounts = entry.snapshot.accounts;
    const hasFolders = accounts.some((account) => Array.isArray(account.agentIds));
    const own = hasFolders ? accounts.find((account) => account.agentIds?.includes(agent.id)) : undefined;
    const fallback = hasFolders
      ? accounts.find((account) => account.agentIds === undefined)
      : accounts.length === 1 ? accounts[0] : accounts.find((account) => account.agentIds === undefined);
    const account = own ?? fallback;
    if (!account) return { agent, provider, account: null, session: null, week: null, shared: false, stale: false, collectedAt: undefined as string | undefined, reason: "未绑定额度账号" };
    const windows = windowsForAgent(account, agent);
    return {
      agent,
      provider,
      account,
      session: pickWindow(windows, "session"),
      week: pickWindow(windows, "week"),
      shared: (account.agentIds?.length ?? 0) > 1,
      stale: entry.stale === true,
      collectedAt: entry.snapshot?.collectedAt,
      reason: reasonOf(entry, account),
    };
  }, [agent, entry, provider]);
}

const colorOf = (remaining: number) => remaining <= 0 || remaining < 15
  ? "var(--status-danger, var(--destructive, #ef4444))"
  : remaining <= 35
    ? "var(--status-warning, #f59e0b)"
    : "var(--status-success, #10b981)";

function resetOf(window: Window | null) {
  const at = window?.resetsAt ? Date.parse(window.resetsAt) : NaN;
  if (!Number.isFinite(at)) return "";
  const minutes = Math.max(0, Math.ceil((at - Date.now()) / 60000));
  if (minutes < 60) return `${minutes} 分钟后重置`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} 小时后重置` : `${Math.round(hours / 24)} 天后重置`;
}

function collectedOf(at: string | undefined) {
  const parsed = at ? Date.parse(at) : NaN;
  if (!Number.isFinite(parsed)) return "";
  return new Date(parsed).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function staleLabel(at: string | undefined) {
  const time = collectedOf(at);
  return time ? `未更新 · 采集于 ${time}` : "未更新";
}

function titleOf(label: string, window: Window | null, shared: boolean) {
  const remaining = window ? remainingOf(window) : null;
  if (remaining === null) return `${label}：没有读数${shared ? "（共享池）" : ""}`;
  return `${label}：剩余 ${remaining}%${remaining === 0 ? " · 触限" : ""}${resetOf(window) ? ` · ${resetOf(window)}` : ""}${shared ? " · 共享池" : ""}`;
}

/** Two strips for an avatar's top edge: 5-hour above, week below. Renders
 *  nothing when the account has no readable window, so a no-data face is not
 *  given an empty rail. */
export function AgentQuotaBadge({ agentId }: { agentId: string }) {
  const quota = useAgentQuota(agentId);
  if (!quota || quota.stale) return null;
  if (!quota.session && !quota.week) return null;
  return (
    <span className="pointer-events-none flex w-full flex-col gap-px rounded-[2px] bg-black/40 p-[1px]" data-testid={`agent-quota-badge-${agentId}`}>
      {(["session", "week"] as const).map((kind) => {
        const window = quota[kind];
        const remaining = window ? remainingOf(window) : null;
        if (remaining === null) return null;
        return (
          <span key={kind} className="block h-[3px] w-full overflow-hidden rounded-full bg-white/80" title={titleOf(kind === "session" ? "5 小时" : "本周", window, quota.shared)}>
            <span className="block h-full rounded-full" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />
          </span>
        );
      })}
    </span>
  );
}

/** The Computer page's agent row: the same two readings with their names and
 *  values, plus one short reason when nothing is readable. */
export function AgentQuotaBars({ agent }: { agent: Agent }) {
  const quota = useAgentQuota(agent.id);
  if (!quota) return null;
  // The Computers page keeps only the Gemini (Antigravity) account
  // reading (5h and week); every other provider stays on the Members page.
  // Matches raft-20261207-111920. Antigravity also hosts Claude/GPT, so the
  // next build should drop the provider clause and keep the model-name test.
  if (quota.provider !== "antigravity" && !/gemini/i.test(String(agent.model ?? ""))) return null;
  const line = (label: string, window: Window | null) => {
    const remaining = window ? remainingOf(window) : null;
    return (
      <span className="flex min-w-0 items-center gap-1.5" title={titleOf(label, window, quota.shared)}>
        <span className="w-[3.4rem] shrink-0 text-[11px] leading-none text-foreground-muted">{label}</span>
        {remaining === null ? (
          <span className="w-16 shrink-0" aria-hidden />
        ) : (
          <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-fill-muted" aria-hidden>
            <span className="block h-full rounded-full" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />
          </span>
        )}
        <span className="shrink-0 text-[11px] font-bold leading-none tabular-nums" style={{ color: remaining === 0 ? "var(--status-danger, var(--destructive, #ef4444))" : remaining === null ? undefined : colorOf(remaining) }}>
          {remaining === null ? "—" : `${remaining}%`}{remaining === 0 ? " · 触限" : ""}
        </span>
      </span>
    );
  };
  if (quota.stale) {
    return <div className="mt-1 text-[11px] leading-none text-foreground-muted" data-testid={`agent-quota-${agent.id}`}>{staleLabel(quota.collectedAt)}</div>;
  }
  if (!quota.session && !quota.week) {
    return <div className="mt-1 text-[11px] leading-none text-foreground-muted" data-testid={`agent-quota-${agent.id}`}>{quota.reason || "没有额度数据"}</div>;
  }
  return (
    <div className="mt-1 flex flex-col gap-1" data-testid={`agent-quota-${agent.id}`}>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {line("5 小时", quota.session)}
        {quota.shared && <span className="rounded-full border border-line-hairline px-1.5 py-0.5 text-[10px] leading-none text-foreground-muted">共享</span>}
      </span>
      {line("本周", quota.week)}
      {quota.reason && <span className="text-[11px] leading-none text-foreground-muted">{quota.reason}</span>}
    </div>
  );
}

/** A compact one-line pair for dense lists (Members): `5h 17% · 周 24%` with
 *  tiny rails. Renders nothing when neither window is readable, so a dense
 *  list does not grow a line of reasons. */
export function AgentQuotaInline({ agent }: { agent: Agent }) {
  const quota = useAgentQuota(agent.id, true);
  if (!quota) return null;
  if (quota.stale) {
    return <span className="mt-1 flex min-w-0 items-center text-[10px] leading-none text-foreground-muted" data-testid={`agent-quota-inline-${agent.id}`}>{staleLabel(quota.collectedAt)}</span>;
  }
  if (!quota.session && !quota.week) return null;
  const item = (label: string, window: Window | null) => {
    const remaining = window ? remainingOf(window) : null;
    if (remaining === null) return null;
    return (
      <span className="inline-flex items-center gap-1" title={titleOf(label, window, quota.shared)}>
        <span className="text-foreground-muted">{label}</span>
        <span className="h-1 w-10 overflow-hidden rounded-full bg-fill-muted" aria-hidden>
          <span className="block h-full rounded-full" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />
        </span>
        <span className="font-bold tabular-nums" style={{ color: colorOf(remaining) }}>{remaining}%</span>
      </span>
    );
  };
  const session = item("5h", quota.session), week = item("周", quota.week);
  if (!session && !week) return null;
  return (
    <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] leading-none" data-testid={`agent-quota-inline-${agent.id}`}>
      {session}{week}{quota.shared && <span className="text-foreground-muted">共享</span>}
    </span>
  );
}
