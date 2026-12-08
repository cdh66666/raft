const RESOLVED_TASK_STATUSES = new Set(["done", "closed"]);

/** A channel message folds only when it has tasks and every one of them is finished. */
export function messageTasksAllResolved(
  tasks: readonly { status: string }[] | undefined,
): boolean {
  if (!tasks || tasks.length === 0) return false;
  return tasks.every((task) => RESOLVED_TASK_STATUSES.has(task.status));
}

/** One line for the folded row. Empty messages still leave a visible mark. */
export function resolvedMessageLine(content: string, limit = 72): string {
  const one = content.replace(/\s+/g, " ").trim();
  if (!one) return "…";
  if (one.length <= limit) return one;
  return `${one.slice(0, limit - 1)}…`;
}
