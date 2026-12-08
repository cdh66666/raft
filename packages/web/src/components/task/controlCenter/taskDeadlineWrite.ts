import { isTerminalTask, withDeadlineOverride } from "./taskDeadlineModel.ts";
import type { DeadlineOverride } from "./taskDeadlineModel.ts";

export interface DeadlineTaskSnapshot {
  id: string;
  status: string;
  revision?: number;
  description?: string | null;
  hasDescription?: boolean;
  isLegacy?: boolean;
  readOnlyReason?: string | null;
}

export type DeadlineTaskPatch = { description: string } | { clearDescription: true };
export interface DeadlineEditBase { taskId: string; description: string | null; revision: number }
export type DeadlineWritePlan =
  | { kind: "write"; taskId: string; patch: DeadlineTaskPatch; expectedRevision: number }
  | { kind: "unchanged" | "denied" | "conflict" | "tooLong" };

/** A board's summary can omit the body; missing data is not an empty description. */
export function getDeadlineEditBase(task: DeadlineTaskSnapshot, canAmend: boolean): DeadlineEditBase | null {
  if (!canAmend || task.isLegacy || task.readOnlyReason || isTerminalTask(task.status)
      || typeof task.revision !== "number" || !Number.isSafeInteger(task.revision) || task.revision < 0
      || (task.description === undefined && task.hasDescription !== false)) return null;
  return { taskId: task.id, description: task.description ?? null, revision: task.revision };
}

/** Preserve the full description; only the reserved line changes. No automatic writes or stale retries. */
export function planDeadlineWrite(task: DeadlineTaskSnapshot, canAmend: boolean, base: DeadlineEditBase,
  value?: DeadlineOverride, descriptionLimit = 50_000): DeadlineWritePlan {
  const current = getDeadlineEditBase(task, canAmend);
  if (!current) return { kind: "denied" };
  if (current.taskId !== base.taskId || current.description !== base.description || current.revision < base.revision) {
    return { kind: "conflict" };
  }
  const next = withDeadlineOverride(current.description, value);
  if (next === (current.description ?? "")) return { kind: "unchanged" };
  if (next.length > descriptionLimit) return { kind: "tooLong" };
  return {
    kind: "write", taskId: current.taskId,
    patch: next ? { description: next } : { clearDescription: true },
    expectedRevision: current.revision,
  };
}
