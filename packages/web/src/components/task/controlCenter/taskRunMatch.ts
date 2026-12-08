import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import type { Task } from "../../../store/taskStore";

const FRESH_MS = 2 * 60 * 1000;

function uniqueOpenTaskId(matches: readonly Task[]): string | null {
  const task = matches.length === 1 ? matches[0] : null;
  return task && task.status !== 'done' && task.status !== 'closed' ? task.id : null;
}

export interface RunObservation {
  request: number;
  serverTime: number | null;
  hasCurrent: boolean;
  taskId: string | null;
}

/** Client-issued request order is per reader. A late reply must not replace a
 * more recent run or reopen an ended one. Only compare server times to each other. */
export function newestRunObservation<T extends RunObservation>(previous: T | undefined, next: T): T {
  if (!previous) return next;
  if (next.request <= previous.request) return previous;
  if (next.hasCurrent && next.serverTime !== null && previous.serverTime !== null && next.serverTime < previous.serverTime) {
    return { ...previous, request: next.request };
  }
  if (!next.taskId && previous.serverTime !== null && (next.serverTime === null || next.serverTime < previous.serverTime)) {
    return { ...next, serverTime: previous.serverTime };
  }
  return next;
}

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
  return uniqueOpenTaskId(matches);
}

/** A live typing signal names a task only when it is in that task's own conversation. */
export function taskIdForTyping(
  tasks: readonly TaskRunInput[],
  channelId: string,
): string | null {
  const matches = tasks.filter(
    (task) => task.conversationChannelId === channelId,
  );
  return uniqueOpenTaskId(matches);
}
