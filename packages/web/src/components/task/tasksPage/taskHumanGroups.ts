import type { ServerMember } from "../../../store/serverStore";
import type { Task } from "../../../store/taskStore";

/**
 * The Tasks page's 按人 grouping: every task comes down to one human.
 *
 * A task's person, in this order (the one the page can know):
 * - its responsible person, when a person holds it (`claimedBy`, the same
 *   "负责人" the control centre's project and time views name);
 * - the person whose message it came from (task v2 summary rows carry the
 *   source message's sender), which is how work an agent opened under a
 *   person's message still belongs to that person;
 * - the person who created it, when a person did.
 * A task an agent created on its own (no person in that chain) belongs to
 * nobody the page can name: it is listed under 未归属 rather than guessed at.
 */
export interface HumanGroup {
  /** The person's user id, or `unassigned`. */
  key: string;
  name: string;
  avatarUrl: string | null;
  tasks: Task[];
  /** The group's newest activity (ms): the groups are ordered by it. */
  lastActivity: number;
}

export interface HumanGroups {
  groups: HumanGroup[];
  unassigned: Task[];
}

function activityMs(task: Task): number {
  const raw = task.activityAt ?? task.lastActivityAt ?? task.updatedAt;
  const at = raw ? Date.parse(raw) : Number.NaN;
  return Number.isFinite(at) ? at : 0;
}

/** The person a task belongs to, or null when the page cannot name one. */
export function taskOwnerId(task: Task): string | null {
  if (task.claimedByType === "user" && task.claimedById) return task.claimedById;
  if (task.sourceSenderType === "user" && task.sourceSenderId) return task.sourceSenderId;
  if (task.createdByType === "user" && task.createdById) return task.createdById;
  return null;
}

/**
 * The tasks grouped under the person each belongs to, the groups in the order
 * of their newest activity (the busiest first), each group in the list's own
 * order. Tasks no person can be named for are returned apart, in that same
 * order, for the 未归属 group.
 */
export function groupTasksByHuman(tasks: readonly Task[], members: readonly ServerMember[]): HumanGroups {
  const memberById = new Map(members.map((member) => [member.userId, member]));
  const groups = new Map<string, HumanGroup>();
  const unassigned: Task[] = [];
  for (const task of tasks) {
    const ownerId = taskOwnerId(task);
    if (!ownerId) {
      unassigned.push(task);
      continue;
    }
    let group = groups.get(ownerId);
    if (!group) {
      const member = memberById.get(ownerId);
      group = {
        key: ownerId,
        name: member?.displayName || member?.name || task.claimedByName || task.createdByName || "成员",
        avatarUrl: member?.avatarUrl ?? null,
        tasks: [],
        lastActivity: 0,
      };
      groups.set(ownerId, group);
    }
    group.tasks.push(task);
    group.lastActivity = Math.max(group.lastActivity, activityMs(task));
  }
  const ordered = [...groups.values()].sort((a, b) => b.lastActivity - a.lastActivity);
  return { groups: ordered, unassigned };
}
