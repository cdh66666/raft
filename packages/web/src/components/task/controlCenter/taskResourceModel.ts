import type {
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
