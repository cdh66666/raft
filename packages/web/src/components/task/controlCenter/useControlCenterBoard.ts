import { useEffect, useState } from "react";
import api from "../../../api/client";
import { useTaskStore, type Task } from "../../../store/taskStore";
import {
  serverTaskPageParams,
  type ServerTaskBoardFilters,
} from "../tasksPage/tasksPageApi";

type Board = { tasks: Task[]; status: "loading" | "ready" | "stale" };
export function useControlCenterBoard(serverId: string, includeAllCompleted=false, enabled=true): Board {
  const [board, setBoard] = useState<Board>({ tasks: [], status: "loading" });
  useEffect(() => {
    if(!enabled)return;
    const controller = new AbortController();
    const options = {
      signal: controller.signal,
      headers: { "X-Server-Id": serverId },
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let busy = false,
      again = false;
    async function list(filters: ServerTaskBoardFilters) {
      const result: Task[] = [];
      let cursor: string | null = null;
      do {
        const params = serverTaskPageParams({
          filters,
          sort: "activity",
          detail: "full",
          limit: 100,
          cursor,
        });
        const { data } = await api.get<{
          tasks: Task[];
          next_cursor?: string | null;
        }>(`/tasks/server?${params}`, options);
        if (!Array.isArray(data.tasks)) throw new Error("Invalid task board");
        result.push(...data.tasks);
        const next = data.next_cursor ?? null;
        if (next && next === cursor) throw new Error("Repeated task page");
        cursor = next;
      } while (cursor && !controller.signal.aborted);
      return result;
    }
    async function refresh() {
      if (controller.signal.aborted || document.hidden) return;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const [open, done] = await Promise.all([
          list({ statuses: ["todo", "in_progress", "backlog"] }),
          list({
            statuses: ["done", "closed"],
            ...(includeAllCompleted?{}:{completedSince:new Date(Date.now()-7*86400000).toISOString()}),
          }),
        ]);
        if (!controller.signal.aborted)
          setBoard({
            tasks: [
              ...new Map([...open, ...done].map((t) => [t.id, t])).values(),
            ],
            status: "ready",
          });
      } catch (e) {
        if (!controller.signal.aborted) {
          const status = (e as { response?: { status?: number } }).response
            ?.status;
          setBoard((b) => ({
            tasks: status === 403 || status === 401 ? [] : b.tasks,
            status: "stale",
          }));
        }
      } finally {
        busy = false;
        if (again) {
          again = false;
          schedule();
        }
      }
    }
    function schedule() {
      if (!controller.signal.aborted && !timer)
        timer = setTimeout(() => {
          timer = undefined;
          void refresh();
        }, 450);
    }
    const unsub = useTaskStore.subscribe((s, p) => {
      if (
        s.liveRevision !== p.liveRevision ||
        s.serverTasksGeneration !== p.serverTasksGeneration
      )
        schedule();
    });
    const interval = setInterval(schedule, 30000);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("focus", schedule);
    void refresh();
    return () => {
      controller.abort();
      unsub();
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("focus", schedule);
    };
  }, [serverId,includeAllCompleted,enabled]);
  return board;
}
