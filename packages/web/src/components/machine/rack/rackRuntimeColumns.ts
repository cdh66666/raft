import { allModelsUsageAccount, isModelScopedUsageWindow, isRuntimeUsageModelGroupWindow, runtimeUsageModelGroupOf } from "@botiverse/raft-shared";
import type { RuntimeAccountUsageAccount, RuntimeAccountUsageProvider, RuntimeAccountUsageSnapshot, RuntimeAccountUsageWindow } from "@botiverse/raft-shared";
import type { Machine } from "../../../store/machineStore";
import type { RuntimeAccountUsageReadResult } from "../../../utils/runtimeAccountUsageClient";
import { runtimeUsagePercentUsed, summarizeRuntimeUsage } from "../bulkChangeModelPlan";
import type { BulkRuntimeUsageSummary } from "../bulkChangeModelPlan";
import { usageProviderForRuntime } from "../../../utils/runtimeUsageProvider";
import { compareRuntimeCatalogOrder } from "../../../utils/runtimeCatalogOrder";

/** A nearly used allowance: this much used or more (raft-ui Meter's default `warnAt`, 0.8). */
export const RACK_USAGE_WARN_PERCENT = 80;

export type RackUsageResults = Partial<Record<RuntimeAccountUsageProvider, RuntimeAccountUsageReadResult>>;

/** A usage column: one provider's account, whichever of its runtimes a computer has. */
export interface RackUsageColumn {
  provider: RuntimeAccountUsageProvider;
  /** The runtime that names the column: the provider's first in the catalog among the computers'. */
  runtimeId: string;
}

export interface RackRuntimeColumns {
  /** One column per usage provider, in catalog order (at most one per provider). */
  usage: RackUsageColumn[];
  /** Every runtime that reports no usage, in catalog order. */
  other: string[];
}

const catalogOrder = compareRuntimeCatalogOrder;

/**
 * The runtime columns for these computers, the same on every row: one per
 * usage provider any of them has (Kimi Code and Kimi CLI share Kimi's
 * account, so its column), in catalog order; every runtime that reports no
 * usage is in Other. A card passes its own computer alone.
 */
export function rackRuntimeColumns(machines: readonly Machine[]): RackRuntimeColumns {
  const present = [...new Set(machines.flatMap((machine) => machine.runtimes))].sort(catalogOrder);
  const usage: RackUsageColumn[] = [];
  const other: string[] = [];
  for (const runtimeId of present) {
    const provider = usageProviderForRuntime(runtimeId);
    if (!provider) other.push(runtimeId);
    // The Computers page shows one allowance only: Gemini (Antigravity).
    else if (/antigravity/i.test(String(provider)) && !usage.some((column) => column.provider === provider)) usage.push({ provider, runtimeId });
  }
  return { usage, other };
}

/** The computer's runtime for a provider (the usage card's subject), or null when it has none. */
export function rackProviderRuntime(machine: Machine, provider: RuntimeAccountUsageProvider): string | null {
  return [...machine.runtimes].sort(catalogOrder).find((runtimeId) => usageProviderForRuntime(runtimeId) === provider) ?? null;
}

/**
 * The cell's second line: the tightest window the account reports as one
 * model's or a group of models' (OAR's `scope`), e.g. "Opus · 40%",
 * "Gemini · 100%"; for a group, the group the computer's agents' models
 * count against when Raft can tell (`rackAgentModelGroups`). Display only:
 * whether an agent is blocked is the account's health, never this.
 */
export interface RackModelLine {
  /** The runtime's own name for the model ("Opus", "Fable") or its group, without a trailing "models" ("Gemini"). */
  name: string;
  /** Whole percent used; 100 once its limit is reached. */
  used: number;
  usedUp: boolean;
  resetsAt: string | null;
}

/** One usage provider on one computer, as its cell draws it. */
export type RackRuntimeCell =
  /** None of the provider's runtimes installed: an empty cell. */
  | { kind: "absent" }
  /**
   * Installed and read, its usage not answered yet: a placeholder in the
   * value's shape, never "—", which says there is nothing to read.
   */
  | { kind: "pending"; provider: RuntimeAccountUsageProvider; runtimeId: string }
  /**
   * Installed, but no share used to read (not allowed, a failed read, nothing
   * readable, or every account needs attention): "—".
   */
  | { kind: "unavailable"; provider: RuntimeAccountUsageProvider; runtimeId: string; attention: BulkRuntimeUsageSummary | null }
  /**
   * The tightest account's share used; `warn` from 80% used, `usedUp` when
   * its limit is reached (not when it runs on credits past it: a full bar,
   * `summary.kind === "credits"`); `attention` when another account needs it.
   */
  | {
    kind: "value";
    provider: RuntimeAccountUsageProvider;
    runtimeId: string;
    used: number;
    warn: boolean;
    usedUp: boolean;
    stale: boolean;
    summary: BulkRuntimeUsageSummary;
    attention: BulkRuntimeUsageSummary | null;
    /** The account reports a model's own window: the cell's second line. */
    model: RackModelLine | null;
    /**
     * Antigravity's two Gemini windows as two lines (5 hours, then the week):
     * the Computers page names them, so each reads its own number instead of
     * a maximum drawn twice (#92).
     */
    quotaLines: [RackQuotaLine, RackQuotaLine] | null;
  };

/** One of the two Gemini windows a Computer's Antigravity account reports. */
export interface RackQuotaLine {
  key: "session" | "week";
  /** Whole percent used; 100 once its limit is reached. */
  used: number;
  usedUp: boolean;
  resetsAt: string | null;
}

function usedOf(summary: BulkRuntimeUsageSummary | null): number | null {
  if (summary?.kind === "used") return summary.percent;
  if (summary?.kind === "limit" || summary?.kind === "credits") return 100;
  return null;
}

/**
 * The model groups (a `models` scope's name) these agents' models count
 * against, as Raft reads their model ids (Antigravity's "Gemini Models",
 * "Claude and GPT models"); empty when it cannot tell for any of them.
 */
export function rackAgentModelGroups(agents: readonly { runtime: string; model?: string | null }[]): string[] {
  const groups = new Set<string>();
  for (const agent of agents) {
    const group = runtimeUsageModelGroupOf(agent.runtime, agent.model);
    if (group) groups.add(group);
  }
  return [...groups].sort();
}

/** A scope's name on the cell's line: a group's without its trailing "models" ("Claude and GPT models" → "Claude and GPT"). */
function modelLineName(scope: NonNullable<RuntimeAccountUsageWindow["scope"]>): string {
  if (scope.kind === "account") return "";
  return scope.kind === "models" ? scope.name.replace(/\s+models$/iu, "") || scope.name : scope.name;
}

/**
 * The account's tightest model (or model group) window, or null when it
 * reports none it can read, or nothing but model windows (its first line
 * already counts them: `allModelsUsageAccount`). With `groups` (the
 * computer's agents' model groups), the tightest of those groups' windows
 * when the account reports any.
 */
function modelLineOf(account: RuntimeAccountUsageAccount, groups: readonly string[] = []): RackModelLine | null {
  if (!allModelsUsageAccount(account).modelLine) return null;
  const scoped = account.windows.filter(isModelScopedUsageWindow);
  const agents = scoped.filter((window) => groups.some((group) => isRuntimeUsageModelGroupWindow(window, group)));
  let tightest: RackModelLine | null = null;
  for (const window of agents.length > 0 ? agents : scoped) {
    if (!window.scope || window.status === "parse_unavailable") continue;
    const usedUp = window.status === "limit_reached";
    if (!usedUp && typeof window.usedRatio !== "number") continue;
    const line: RackModelLine = {
      name: modelLineName(window.scope),
      used: usedUp ? 100 : runtimeUsagePercentUsed(window.usedRatio!),
      usedUp,
      resetsAt: window.resetsAt ?? null,
    };
    if (tightest === null || line.used > tightest.used || (line.used === tightest.used && usedUp && !tightest.usedUp)) tightest = line;
  }
  return tightest;
}

/** One account's summary, on the all-models basis (`summarizeRuntimeUsage`). */
function summarizeAccount(snapshot: RuntimeAccountUsageSnapshot, account: RuntimeAccountUsageAccount): BulkRuntimeUsageSummary | null {
  return summarizeRuntimeUsage({ ...snapshot, accounts: [account] });
}

/** The labels OAR gives the two windows the Computers page shows: English as runtimeUsageText's sets name them, and the same words in Chinese. */
const FIVE_HOUR_LABEL = /^(?:Current session|5 hours|Codex · 5 hours)$/i;
const WEEK_LABEL = /^(?:Current week \(all models\)|1 week|Codex · 1 week|Weekly included usage)$/i;
const SESSION_WORDS = /session|five\s*[- ]?hours?|5\s*[-–]?\s*h(?:ours?|r)?\b|5\s*小时|五\s*小时/i;
const WEEK_WORDS = /week|7\s*[- ]?day|本周|每周|一周|周额度/i;

/** Whether a window's label names the 5-hour window, the weekly one, or neither. */
function quotaWindowKind(label: string): "session" | "week" | null {
  if (FIVE_HOUR_LABEL.test(label) || SESSION_WORDS.test(label)) return "session";
  if (WEEK_LABEL.test(label) || WEEK_WORDS.test(label)) return "week";
  return null;
}

/**
 * One of the Gemini account's two windows (the 5-hour, or the weekly): among
 * the Gemini-scoped windows when it reports any (so Claude/GPT's groups never
 * stand in), else all of them; the tightest when several match. Null when the
 * account reports no such window.
 */
function quotaLineOf(account: RuntimeAccountUsageAccount, key: "session" | "week"): RackQuotaLine | null {
  const readable = account.windows.filter((window) => window.status !== "parse_unavailable");
  const gemini = readable.filter((window) => window.scope?.kind === "models" && /gemini/i.test(window.scope.name ?? ""));
  const pool = gemini.length > 0 ? gemini : readable;
  let tightest: RackQuotaLine | null = null;
  for (const window of pool) {
    if (quotaWindowKind(window.label ?? "") !== key) continue;
    const usedUp = window.status === "limit_reached";
    if (!usedUp && typeof window.usedRatio !== "number") continue;
    const line: RackQuotaLine = {
      key,
      used: usedUp ? 100 : runtimeUsagePercentUsed(window.usedRatio!),
      usedUp,
      resetsAt: window.resetsAt ?? null,
    };
    if (tightest === null || line.used > tightest.used || (line.used === tightest.used && usedUp && !tightest.usedUp)) tightest = line;
  }
  return tightest;
}

/** The two Gemini windows the Computers page draws, or null when the account reports either alone. */
export function antigravityQuotaLines(account: RuntimeAccountUsageAccount): [RackQuotaLine, RackQuotaLine] | null {
  const session = quotaLineOf(account, "session");
  const week = quotaLineOf(account, "week");
  return session && week ? [session, week] : null;
}

/** The tightest account with a share used to read, and the first needing attention. */
function readAccounts(snapshot: RuntimeAccountUsageSnapshot) {
  let tightest: { used: number; summary: BulkRuntimeUsageSummary; account: RuntimeAccountUsageAccount } | null = null;
  let attention: BulkRuntimeUsageSummary | null = null;
  for (const account of snapshot.accounts) {
    const summary = summarizeAccount(snapshot, account);
    if (summary?.kind === "attention") attention ??= summary;
    const used = usedOf(summary);
    if (!summary || used === null) continue;
    if (tightest === null || used > tightest.used || (used === tightest.used && summary.kind === "limit")) tightest = { used, summary, account };
  }
  return { tightest, attention };
}

/** Whether a provider's answer draws its cell in two lines: a value with a model line (rackRuntimeCell's `model`). */
export function rackUsageTwoLines(result: RuntimeAccountUsageReadResult): boolean {
  if (result.snapshot === null) return false;
  const { tightest } = readAccounts(result.snapshot);
  return tightest !== null && modelLineOf(tightest.account) !== null;
}

/**
 * What a provider's cell shows on a computer. `results` is null when the
 * viewer may not see that computer's usage; a provider missing from it is
 * not answered yet (pending). Several accounts: the tightest
 * one (its usage card lists them all); at a tie, a reached limit, which
 * says when it resets. `modelGroups`: the computer's agents' model groups,
 * for the model line (`rackAgentModelGroups`).
 */
export function rackRuntimeCell(machine: Machine, provider: RuntimeAccountUsageProvider, results: RackUsageResults | null, modelGroups: readonly string[] = []): RackRuntimeCell {
  const runtimeId = rackProviderRuntime(machine, provider);
  if (!runtimeId) return { kind: "absent" };
  const result = results?.[provider];
  // Read (results), but not answered yet: a failed read is answered as missing (useRackRuntimeUsages).
  if (results && !result) return { kind: "pending", provider, runtimeId };
  // A Computer whose daemon does not read this provider's usage: as if it reported none.
  if (result?.state === "unsupported") return { kind: "absent" };
  if (!result || result.snapshot === null) return { kind: "unavailable", provider, runtimeId, attention: null };
  const { tightest, attention } = readAccounts(result.snapshot);
  if (!tightest) return { kind: "unavailable", provider, runtimeId, attention };
  const quotaLines = provider === "antigravity" ? antigravityQuotaLines(tightest.account) : null;
  const model = quotaLines ? null : modelLineOf(tightest.account, modelGroups);
  // Antigravity reports Gemini's 5-hour and weekly windows separately: the
  // Computers page shows those two, each its own line, so the two numbers can
  // no longer come out equal (#92). Any other account keeps the model line,
  // following the tighter of the account's and the model's reading.
  const used = quotaLines ? quotaLines[0].used : model ? Math.max(tightest.used, model.used) : tightest.used;
  const usedUp = quotaLines
    ? quotaLines.some((line) => line.usedUp)
    : tightest.summary.kind === "limit" || model?.usedUp === true;
  const warn = quotaLines ? quotaLines.some((line) => line.used >= RACK_USAGE_WARN_PERCENT) : used >= RACK_USAGE_WARN_PERCENT;
  return {
    kind: "value",
    provider,
    runtimeId,
    used,
    warn,
    usedUp,
    stale: result.state === "stale",
    summary: tightest.summary,
    attention,
    model,
    quotaLines,
  };
}

/** The computer's runtimes in Other, in the columns' order. */
export function rackOtherRuntimes(machine: Machine, other: readonly string[]): string[] {
  return other.filter((runtimeId) => machine.runtimes.includes(runtimeId));
}

/** The step a usage cell shows instead of the bar when the Computer's login for that provider holds agents. */
export type RackLoginStep = "verify_account" | "sign_in";

/**
 * The step on a provider's cell (designer Jasper, #14587 follow-up): when the
 * Computer's machine login of one of the provider's runtimes (`shared:<runtime>`)
 * is blocked and holds at least one agent there (an item of the server's
 * needs-attention summary), "Verify" or "Sign in" instead of the bar. Only a
 * viewer who may see the reason gets the item's code and resource; anyone else
 * keeps "—". Null when nothing on that login needs a step.
 */
export function rackLoginStep(machine: Machine, provider: RuntimeAccountUsageProvider): RackLoginStep | null {
  for (const item of machine.attention?.items ?? []) {
    if (!item.code || item.agentCount === 0 || item.resource?.kind !== "login" || !item.resource.key.startsWith("shared:")) continue;
    const runtimeId = item.resource.key.slice("shared:".length);
    if (!machine.runtimes.includes(runtimeId) || usageProviderForRuntime(runtimeId) !== provider) continue;
    if (item.action === "verify_account" || item.action === "sign_in") return item.action;
  }
  return null;
}
