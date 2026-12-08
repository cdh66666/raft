import { isTerminalTask, normalizeDeadline } from "./taskDeadlineModel.ts";
import type { resolveTaskDeadline } from "./taskDeadlineModel.ts";

export type TaskTimeDeadline = Pick<ReturnType<typeof resolveTaskDeadline>,
  "dueAt" | "forecastAt" | "source" | "urgency" | "atRisk">;

/** Do not pass task createdAt, assignment, or online/working status as a start. */
export interface ObservedTaskDate {
  at: string;
  evidence: { id: string; label: string };
}

export interface TaskTimeRow {
  id: string;
  title: string;
  status: string;
  /** Pass the same resolved facts used by the task deadline component. */
  deadline: TaskTimeDeadline;
  stageLabel?: string | null;
  ownerLabel?: string | null;
  started?: ObservedTaskDate | null;
  finished?: ObservedTaskDate | null;
}

export type TimeMarkKind = "start" | "forecast" | "due" | "finish";
export interface TimeMark { kind: TimeMarkKind; at: string; label: string; evidence?: ObservedTaskDate["evidence"] }
export interface TimeSpan { from: string; to: string; kind: "observed" | "forecast" }
export interface ResolvedTimeRow extends TaskTimeRow {
  marks: TimeMark[];
  span: TimeSpan | null;
  timeConflict: boolean;
  rank: number;
  orderDueAt: number;
  urgencyLabel: string;
}

export interface TimeAxis { startMs: number; endMs: number; ticksMs: readonly number[]; stepMs: number }
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const AXIS_STEPS = [HOUR, 2*HOUR, 4*HOUR, 6*HOUR, 12*HOUR, DAY, 2*DAY, 4*DAY, 7*DAY, 14*DAY, 28*DAY, 56*DAY, 112*DAY, 365*DAY];

function observation(kind: "start" | "finish", record?: ObservedTaskDate | null): TimeMark | null {
  if (!record?.evidence.id.trim() || !record.evidence.label.trim()) return null;
  const at = normalizeDeadline(record.at);
  return at ? { kind, at, label: kind === "start" ? "已知开始" : "实际完成", evidence: record.evidence } : null;
}

/** Chronology at each row is independent of urgency ordering. No synthesized dates. */
export function resolveTimeRow(task: TaskTimeRow): ResolvedTimeRow {
  const terminal = isTerminalTask(task.status);
  const start = observation("start", task.started);
  const finish = observation("finish", task.finished);
  const forecastAt = normalizeDeadline(task.deadline.forecastAt);
  const dueAt = task.deadline.source === "unset" ? null : normalizeDeadline(task.deadline.dueAt);
  const suggested = task.deadline.source === "suggested";
  const forecast: TimeMark | null = forecastAt ? { kind: "forecast", at: forecastAt, label: "预计完成" } : null;
  const due: TimeMark | null = dueAt ? { kind: "due", at: dueAt,
    label: suggested ? "建议交期" : task.deadline.source === "human" ? "交期（人工）" : task.deadline.source === "commitment" ? "交期（承诺）" : "交期" } : null;
  // A due date is not a work endpoint. No elapsed work is inferred from the current clock.
  // Don't carry a projected interval past closing the task or a confirmed actual finish.
  const end = finish ?? (terminal ? null : forecast);
  const timeConflict = Boolean(start && end && Date.parse(end.at) < Date.parse(start.at));
  const span: TimeSpan | null = start && end && Date.parse(end.at) > Date.parse(start.at)
    ? { from: start.at, to: end.at, kind: finish ? "observed" : "forecast" } : null;

  let rank: number;
  let urgencyLabel: string;
  if (terminal) { rank = 6; urgencyLabel = task.status === "done" ? "已完成" : "已关闭"; }
  else if (!due) { rank = 5; urgencyLabel = "交期未定"; }
  else if (!suggested && task.deadline.urgency === "overdue") { rank = 0; urgencyLabel = "已逾期"; }
  else if (!suggested && task.deadline.atRisk) { rank = 1; urgencyLabel = "预计误期"; }
  else if (!suggested && task.deadline.urgency === "near") { rank = 2; urgencyLabel = "临近交期"; }
  else if (suggested && (task.deadline.urgency === "overdue" || task.deadline.urgency === "near")) {
    rank = 3; urgencyLabel = task.deadline.urgency === "overdue" ? "建议时间已过" : "临近建议时间";
  } else { rank = 4; urgencyLabel = suggested ? "建议时间" : "交期已定"; }
  return { ...task, marks: [start, forecast, due, finish].filter((mark): mark is TimeMark => mark !== null), span,
    timeConflict, rank, urgencyLabel, orderDueAt: dueAt ? Date.parse(dueAt) : Number.POSITIVE_INFINITY };
}

/** Actual urgency first, then an earlier due date, then input order (stable sort). */
export function rankTimeRows(tasks: readonly TaskTimeRow[]): ResolvedTimeRow[] {
  return tasks.map(resolveTimeRow).sort((a, b) => a.rank - b.rank || (a.orderDueAt === b.orderDueAt ? 0 : a.orderDueAt - b.orderDueAt));
}

/** Shared linear time domain across pages and table/plot views; ticks are absolute instants. */
export function buildTimeAxis(rows: readonly ResolvedTimeRow[], maxTicks = 5): TimeAxis | null {
  const count = Number.isFinite(maxTicks) ? Math.min(12, Math.max(3, Math.floor(maxTicks))) : 5;
  let min = Number.POSITIVE_INFINITY, max = Number.NEGATIVE_INFINITY;
  for (const row of rows) for (const { at } of row.marks) {
    const instant = Date.parse(at);
    if (instant < min) min = instant;
    if (instant > max) max = instant;
  }
  if (!Number.isFinite(min)) return null;
  const steps = [...AXIS_STEPS];
  for (let step = steps.at(-1)!; step < (max - min) * 2; step *= 2) steps.push(step * 2);
  for (const stepMs of steps) {
    let startMs = Math.floor(min / stepMs) * stepMs;
    let endMs = Math.ceil(max / stepMs) * stepMs;
    if (startMs === endMs) { startMs -= stepMs; endMs += stepMs; }
    const intervals = (endMs - startMs) / stepMs;
    if (intervals + 1 > count) continue;
    return { startMs, endMs, stepMs, ticksMs: Array.from({ length: intervals + 1 }, (_, i) => startMs + i * stepMs) };
  }
  return null;
}

/** Plot endpoints use the same linear scale as the tick grid. */
export function timeAxisPercent(axis: TimeAxis, value: string | number): number {
  const t = typeof value === "number" ? value : Date.parse(value);
  return 100 * ((t - axis.startMs) / (axis.endMs - axis.startMs));
}

export function timePageBounds(count: number, requestedPage: number, requestedSize: number) {
  const size = Number.isFinite(requestedSize) ? Math.min(8, Math.max(1, Math.floor(requestedSize))) : 1;
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Number.isFinite(requestedPage) ? Math.max(0, Math.min(pages - 1, Math.floor(requestedPage))) : 0;
  return { page, pages, from: page * size, to: Math.min(count, (page + 1) * size) };
}
