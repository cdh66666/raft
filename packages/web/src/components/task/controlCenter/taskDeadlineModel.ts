// Pure deadline model. No network, wall clock, storage, or notification side effects.
const TOOL_LINE = /^任务交期（人工设置）：(不设期限|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)$/u;
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/u;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export type DeadlineSource = "human" | "commitment" | "suggested" | "unset";
export type DeadlineUrgency = "overdue" | "near" | "normal" | "none";
export type DeadlineOverride = { dueAt: string | null };

/** Already-resolved explicit user/owner promise, not an inferred time in casual chat. */
export interface DeadlineCommitment {
  dueAt: string;
  evidence: { id: string; quote: string };
}

/** Remaining steps and durations supplied by a known stage/template, anchored to a stable observation. */
export interface DeadlineEstimate {
  asOf: string;
  stage: string;
  remaining: readonly { label: string; minutes: number }[];
  evidenceId: string;
}

export interface TaskDeadlineFacts {
  description?: string | null;
  commitment?: DeadlineCommitment | null;
  estimate?: DeadlineEstimate | null;
  /** Independently reported forecast or calculated from the supplied estimate. */
  forecastAt?: string | null;
  /** This belongs to a decision card, not the task's delivery. */
  cardExpiresAt?: string | null;
  /** A known original lead time, never the time since the page opened. */
  originalLeadMinutes?: number | null;
  status: string;
  ownerId?: string | null;
  nowMs: number;
}

/** Strict timestamp with an explicit zone. JS's Date accepts impossible dates by rolling over. */
export function normalizeDeadline(value?: string | null): string | null {
  const parts = typeof value === "string" ? ISO.exec(value) : null;
  if (!parts) return null;
  const [, year, month, day, hour, minute, second = "0", , zone] = parts;
  const y = Number(year), m = Number(month), d = Number(day);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()
      || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
  if (zone !== "Z" && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59)) return null;
  const instant = new Date(value!);
  return Number.isFinite(instant.getTime())
    && instant.getUTCFullYear() >= 1900 && instant.getUTCFullYear() <= 9999 ? instant.toISOString() : null;
}

function parseOverrideLine(line: string): DeadlineOverride | null {
  const match = TOOL_LINE.exec(line.trimEnd());
  if (!match) return null;
  if (match[1] === "不设期限") return { dueAt: null };
  const dueAt = normalizeDeadline(match[1]);
  return dueAt ? { dueAt } : null;
}

function overrideLines(lines: readonly string[]): { index: number; value: DeadlineOverride }[] {
  const matches: { index: number; value: DeadlineOverride }[] = [];
  let fence: string | null = null;
  for (const [index, line] of lines.entries()) {
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line.trimEnd());
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length && !open[2].trim()) fence = null;
      continue;
    }
    if (open) { fence = open[1]; continue; }
    const value = parseOverrideLine(line);
    if (value) matches.push({ index, value });
  }
  return matches;
}

/** Recognize the ledger line outside code fences, even if a later edit adds prose below it. */
export function readDeadlineOverride(description?: string | null): DeadlineOverride | null {
  return overrideLines((description ?? "").split("\n")).at(-1)?.value ?? null;
}

/** undefined restores auto; null explicitly disables the deadline. Preserves unrelated description text. */
export function withDeadlineOverride(description: string | null, value?: DeadlineOverride): string {
  const lines = (description ?? "").split("\n");
  const indexes = new Set(overrideLines(lines).map(({ index }) => index));
  const body = lines.filter((_, index) => !indexes.has(index)).join("\n").trimEnd();
  if (value === undefined) return body;
  const dueAt = value.dueAt === null ? "不设期限" : normalizeDeadline(value.dueAt);
  if (!dueAt) throw new Error("交期格式不正确。");
  const line = `任务交期（人工设置）：${dueAt}`;
  const suffix = body ? `${body}\n\n${line}` : line;
  // An unclosed code fence would hide a new suffix from the reader. Put the
  // metadata before that body rather than changing how the person's text renders.
  return readDeadlineOverride(suffix) ? suffix : `${line}\n\n${body}`;
}

export function estimateTaskFinish(estimate?: DeadlineEstimate | null): string | null {
  if (!estimate?.stage.trim() || !estimate.evidenceId.trim() || !estimate.remaining.length) return null;
  const anchor = normalizeDeadline(estimate.asOf);
  if (!anchor) return null;
  let minutes = 0;
  for (const step of estimate.remaining) {
    if (!step.label.trim() || !Number.isSafeInteger(step.minutes) || step.minutes <= 0) return null;
    minutes += step.minutes;
  }
  if (minutes > 365 * 24 * 60) return null;
  return normalizeDeadline(new Date(Date.parse(anchor) + minutes * MINUTE).toISOString());
}

export function isTerminalTask(status: string): boolean {
  return status === "done" || status === "closed";
}

export function resolveTaskDeadline(facts: TaskDeadlineFacts) {
  const manual = readDeadlineOverride(facts.description);
  const explicit = facts.commitment?.evidence.id.trim() && facts.commitment.evidence.quote.trim()
    ? normalizeDeadline(facts.commitment.dueAt) : null;
  const terminal = isTerminalTask(facts.status);
  const estimateAt = terminal ? null : estimateTaskFinish(facts.estimate);
  const forecastAt = normalizeDeadline(facts.forecastAt) ?? estimateAt;
  const source: DeadlineSource = manual ? "human" : explicit ? "commitment" : estimateAt ? "suggested" : "unset";
  const dueAt = manual ? manual.dueAt : explicit ?? estimateAt;
  const firm = source === "human" || source === "commitment";
  const remainingMs = dueAt && Number.isFinite(facts.nowMs) ? Date.parse(dueAt) - facts.nowMs : null;
  const originalLead = facts.originalLeadMinutes;
  const nearByLead = typeof originalLead === "number" && Number.isFinite(originalLead) && originalLead > 0
    && remainingMs !== null && remainingMs <= originalLead * MINUTE * 0.25;
  const urgency: DeadlineUrgency = terminal || remainingMs === null ? "none"
    : remainingMs <= 0 ? "overdue" : remainingMs <= DAY || nearByLead ? "near" : "normal";
  const atRisk = !terminal && firm && dueAt !== null && forecastAt !== null && Date.parse(forecastAt) > Date.parse(dueAt);
  return {
    dueAt, source, urgency, atRisk, manual,
    confidence: source === "suggested" ? "low" as const : null,
    forecastAt,
    cardExpiresAt: normalizeDeadline(facts.cardExpiresAt),
    // Hints only; the owner is the recipient, never the workspace owner by default.
    // Suggestions, terminal tasks and normal/not-yet-due targets don't produce a reminder.
    reminderOwnerId: !terminal && firm && (atRisk || urgency === "overdue" || urgency === "near")
      ? facts.ownerId ?? null : null,
    evidence: source === "commitment" ? facts.commitment!.evidence : null,
    estimateEvidenceId: source === "suggested" ? facts.estimate!.evidenceId : null,
  };
}

export function displayLocalDeadline(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(value));
}

export function deadlineLocalInput(value: string | null): string {
  if (!value) return "";
  const instant = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}T${pad(instant.getHours())}:${pad(instant.getMinutes())}`;
}

/** Convert local form input into an absolute instant; reject DST gaps and ambiguous repeated times. */
export function parseDeadlineLocalInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u.test(value)) return null;
  const date = new Date(value);
  const t = date.getTime();
  if (!Number.isFinite(t) || deadlineLocalInput(date.toISOString()) !== value) return null;
  const otherOffsetSteps = [t - DAY, t + DAY].map((instant) => new Date(instant).getTimezoneOffset() - date.getTimezoneOffset());
  if (otherOffsetSteps.some((step) => step !== 0 && deadlineLocalInput(new Date(t + step * MINUTE).toISOString()) === value)) return null;
  return normalizeDeadline(date.toISOString());
}
