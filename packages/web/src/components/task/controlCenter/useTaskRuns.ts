import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../../api/client";
import { getSocket, onSocketCreated } from "../../../api/socket";
import { useAgentTypingStore } from "../../../store/agentTypingStore";
import { useAgentStore } from "../../../store/agentStore";
import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import {
  taskIdForRunningTurn,
  taskIdForTyping,
  newestRunObservation,
  type RunObservation,
  type TaskRunInput,
} from "./taskRunMatch";

export {
  taskIdForRunningTurn,
  taskIdForTyping,
  taskRunTarget,
} from "./taskRunMatch";
export type { TaskRunInput, TaskRunTarget } from "./taskRunMatch";
const POLL_MS = 30_000;
const EMPTY: ReadonlyMap<string, readonly string[]> = new Map();
type Observed = RunObservation & {
  agentId: string;
  name: string;
  until: number;
};

export function useTaskRuns(
  tasks: readonly TaskRunInput[],
  enabled: boolean,
): ReadonlyMap<string, readonly string[]> {
  const typing = useAgentTypingStore((s) => s.byChannel);
  const agents = useAgentStore((s) => s.agents);
  const global = useAgentStore((s) => s.agentActivities);
  const activitySeen = useAgentStore((s) => s.agentActivityObservedAt);
  const [observed, setObserved] = useState<Observed[]>([]);
  const [clock, setClock] = useState(Date.now);
  const nextRequest = useRef(0);
  const names = useMemo(
    () => new Map(agents.map((a) => [a.id, a.name])),
    [agents],
  );
  const candidates = useMemo(() => {
    const owners = new Map<string, string>();
    for (const t of tasks) {
      if (
        t.status !== "done" &&
        t.status !== "closed" &&
        t.claimedByType === "agent" &&
        t.claimedById
      )
        owners.set(
          t.claimedById,
          names.get(t.claimedById) || t.claimedByName || "",
        );
    }
    // A collaborator actively replying may be working on a task assigned to someone else.
    for (const a of agents) {
      const kind = global[a.id]?.activity;
      if ((kind === "working" || kind === "thinking") && a.status === "active")
        owners.set(a.id, a.name);
    }
    return [...owners]
      .filter(([, name]) => Boolean(name))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [tasks, agents, global, names]);
  // A new streamed row must not cancel all pending reads: compare the identifiers that affect attribution.
  const taskSignature = JSON.stringify(
    tasks.map((t) => [
      t.id,
      t.status,
      t.channelId,
      t.conversationChannelId,
      t.sourceRecorded,
      t.sourceMessageId,
      t.sourceThreadId,
    ]),
  );
  const candidateSignature = JSON.stringify(candidates);
  const input = useRef({ tasks, candidates });
  useEffect(() => {
    input.current = { tasks, candidates };
  }, [tasks, candidates]);
  useEffect(() => {
    if (!enabled) {
      setObserved([]);
      return;
    }
    const controller = new AbortController();
    const { tasks: readTargets, candidates: readers } = input.current;
    let busy = false,
      revision = 0;
    async function read() {
      if (busy || document.hidden || controller.signal.aborted) return;
      busy = true;
      const epoch = revision;
      const request = ++nextRequest.current;
      const result: Observed[] = [];
      try {
        for (
          let i = 0;
          i < readers.length && !controller.signal.aborted;
          i += 3
        ) {
          await Promise.all(
            readers.slice(i, i + 3).map(async ([agentId, name]) => {
              try {
                const { data } = await api.get<{ current?: RunningTurnView; summaries?: { endedAt: number }[] }>(
                  `/agents/${agentId}/activity-summaries`,
                  {
                    params: { limit: 1 },
                    signal: controller.signal,
                    timeout: 8000,
                  },
                );
                const taskId = taskIdForRunningTurn(
                  readTargets,
                  data.current,
                  Date.now(),
                  true,
                );
                const serverTime = data.current?.endedAt ?? data.summaries?.[0]?.endedAt;
                result.push({
                  request, serverTime: typeof serverTime === 'number' && Number.isFinite(serverTime) ? serverTime : null,
                  hasCurrent: Boolean(data.current?.running), taskId, agentId, name,
                  until: Date.now() + POLL_MS * 2,
                });
              } catch {
                /* No visible fresh run for this agent. */
              }
            }),
          );
        }
        if (!controller.signal.aborted && revision === epoch) {
          setClock(Date.now());
          setObserved(previous => {
            const byAgent = new Map(previous.map(sample => [sample.agentId, sample]));
            return result.map(sample => newestRunObservation(byAgent.get(sample.agentId), sample));
          });
        }
      } finally {
        busy = false;
      }
    }
    function disconnected() {
      revision++;
      setObserved([]);
    }
    let detach = () => {};
    function bind(s: ReturnType<typeof getSocket>) {
      detach();
      s.on("disconnect", disconnected);
      s.on("connect", read);
      detach = () => {
        s.off("disconnect", disconnected);
        s.off("connect", read);
      };
    }
    bind(getSocket());
    const stopSocket = onSocketCreated(bind);
    const poll = setInterval(read, POLL_MS),
      expiry = setInterval(() => setClock(Date.now()), 5000);
    document.addEventListener("visibilitychange", read);
    void read();
    return () => {
      controller.abort();
      clearInterval(poll);
      clearInterval(expiry);
      detach();
      stopSocket();
      document.removeEventListener("visibilitychange", read);
    };
  }, [enabled, taskSignature, candidateSignature]);
  return useMemo(() => {
    if (!enabled) return EMPTY;
    const result = new Map<string, string[]>();
    function add(id: string, name: string) {
      const people = result.get(id) ?? [];
      if (!people.includes(name)) result.set(id, [...people, name]);
    }
    const openIds = new Set(tasks.filter(t => t.status !== 'done' && t.status !== 'closed').map(t => t.id));
    for (const o of observed) {
      if (!o.taskId || !openIds.has(o.taskId)) continue;
      const activity = global[o.agentId]?.activity;
      const newerState = (activitySeen[o.agentId] ?? 0) >= o.until - POLL_MS * 2;
      const stopped = newerState && (activity === "error" || activity === "offline" || activity === "online");
      if (o.until > clock && !stopped) add(o.taskId, o.name);
    }
    for (const [channelId, entries] of Object.entries(typing)) {
      const id = taskIdForTyping(tasks, channelId);
      if (!id) continue;
      for (const entry of entries) {
        if (entry.deadline <= Date.now()) continue;
        const name =
          names.get(entry.agentId) ||
          tasks.find((t) => t.claimedById === entry.agentId)?.claimedByName;
        if (name) add(id, name);
      }
    }
    return result;
  }, [enabled, observed, clock, global, activitySeen, typing, tasks, names]);
}
