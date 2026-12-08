import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@botiverse/raft-ui";
import { AgentAvatar } from "../../agent/PixelAvatar";
import api from "../../../api/client";
import {
  connectedSocketServerId,
  getSocket,
  onSocketCreated,
} from "../../../api/socket";
import { isSendAlreadyEchoed } from "../../../features/composer/echoedSend";
import { useServerPermissions } from "../../../hooks/useServerPermissions";
import { useAgentActivitySubscription } from "../../../store/agentActivitySubscriptions";
import {
  isAgentInMemberLists,
  selectAgentDisplayState,
  useAgentCurrentActivityState,
  useAgentDisplayState,
  useAgentStore,
  type Agent,
} from "../../../store/agentStore";
import { useAuthStore } from "../../../store/authStore";
import { useMessageStore } from "../../../store/messageStore";
import {
  getPresenceClockNowMs,
  subscribePresenceClock,
} from "../../../store/presenceClock";
import {
  TASK_V2_CONVERSATIONS_FLAG_KEY,
  useServerFeatureFlag,
} from "../../../store/serverFeatureFlags";
import { useServerStore } from "../../../store/serverStore";
import { useTaskStore, type Task } from "../../../store/taskStore";
import { authorizeTaskAction } from "@botiverse/raft-shared";
import { TaskLoadMeter } from "./TaskLoadMeter";
import { TaskDeadline } from "./TaskDeadline";
import { deadlineFactsFor } from "./deadlineFactsFor";
import { useStoredChannel } from "../../../store/useStoredChannel";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { readinessHolds } from "../../../utils/readinessCopy";
import {
  directTaskConversationChannelId,
  opensAsTaskConversation,
} from "../../../utils/taskConversation";
import { canWriteTasksInChannel } from "../taskChannelWrite";
import TaskProperties from "../TaskProperties";
import {
  capacityState,
  mapAgentWork,
  movePriority,
  openTask,
  readPriorityIds,
  type AgentWork,
  type PriorityMove,
} from "./taskResourceModel";

const PRIORITIES_CHANGED = "raft:control-center-priorities";
const emptySnapshot = () => null;

/** A one-based rank for explicitly prioritised, visible open tasks. Equal ranks retain the caller's order. */
export function useTaskPriorities(
  serverId: string,
  userId: string,
  tasks: readonly Task[],
) {
  const key = `raft.controlCenter.priorities.v1.${JSON.stringify([serverId, userId])}`;
  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);
  const subscribe = useCallback(
    (changed: () => void) => {
      const storage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) changed();
      };
      window.addEventListener("storage", storage);
      window.addEventListener(PRIORITIES_CHANGED, changed);
      return () => {
        window.removeEventListener("storage", storage);
        window.removeEventListener(PRIORITIES_CHANGED, changed);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(subscribe, getSnapshot, emptySnapshot);
  const openIds = useMemo(
    () => new Set(tasks.filter(openTask).map((t) => t.id)),
    [tasks],
  );
  const ranks = useMemo(
    () =>
      new Map(
        readPriorityIds(raw)
          .filter((id) => openIds.has(id))
          .map((id, i) => [id, i + 1]),
      ),
    [raw, openIds],
  );
  const rankOf = (id?: string): number | null =>
    id ? (ranks.get(id) ?? null) : null;
  function compare(a?: string, b?: string): number {
    return (rankOf(a) ?? ranks.size + 1) - (rankOf(b) ?? ranks.size + 1);
  }
  function move(id: string, direction: PriorityMove): boolean {
    if (!serverId || !userId || !openIds.has(id)) return false;
    try {
      const latest = readPriorityIds(window.localStorage.getItem(key));
      window.localStorage.setItem(
        key,
        JSON.stringify(movePriority(latest, openIds, id, direction)),
      );
      window.dispatchEvent(new Event(PRIORITIES_CHANGED));
      return true;
    } catch {
      return false;
    }
  }
  return { serverId, userId, rankOf, compare, count: ranks.size, move };
}
export type TaskPriorities = ReturnType<typeof useTaskPriorities>;

/** Resolve the same local destination as the original task dialog, only on explicit send. */
async function priorityNoteDestination(
  task: Task,
  joint: boolean,
  taskV2: boolean,
): Promise<string> {
  if (opensAsTaskConversation(task, taskV2)) {
    const direct = !joint && directTaskConversationChannelId(task);
    if (direct) return direct;
    const { data } = await api.post(`/tasks/${task.id}/conversation`);
    if (
      typeof data?.conversationChannelId === "string" &&
      data.conversationChannelId
    )
      return data.conversationChannelId;
  } else if (!task.isLegacy && task.messageId) {
    const { data } = await api.post(`/channels/${task.channelId}/threads`, {
      parentMessageId: task.messageId,
    });
    if (typeof data?.threadChannelId === "string" && data.threadChannelId)
      return data.threadChannelId;
  }
  throw new Error("Task discussion unavailable");
}

function PriorityNote({
  task,
  rank,
  serverId,
  userId,
  joint,
}: {
  task: Task;
  rank: number | null;
  serverId: string;
  userId: string;
  joint: boolean;
}) {
  const taskV2 = useServerFeatureFlag(TASK_V2_CONVERSATIONS_FLAG_KEY).enabled;
  const message =
    rank === null
      ? "这项任务目前未列入我的优先队列。"
      : `我把这项任务列在我的优先队列第 ${rank} 位，请按这个顺序安排。`;
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    message: string;
    posted: boolean;
  } | null>(null);
  const pending = useRef(false);
  const lastAttempt = useRef<{ message: string; randomId: string } | null>(
    null,
  );
  const posted = receipt?.message === message && receipt.posted;
  async function send() {
    if (pending.current || posted) return;
    pending.current = true;
    setBusy(true);
    setReceipt(null);
    let destination: string | undefined;
    try {
      const epoch = useServerStore.getState().serverEpoch;
      const sameViewer = () =>
        useAuthStore.getState().user?.id === userId &&
        useServerStore.getState().current?.id === serverId &&
        useServerStore.getState().serverEpoch === epoch;
      if (!sameViewer()) throw new Error("Task viewer changed");
      destination = await priorityNoteDestination(task, joint, taskV2);
      if (!sameViewer()) throw new Error("Task viewer changed");
      const attempt =
        lastAttempt.current?.message === message
          ? lastAttempt.current
          : { message, randomId: crypto.randomUUID() };
      lastAttempt.current = attempt;
      await useMessageStore
        .getState()
        .sendMessage(
          destination,
          message,
          undefined,
          undefined,
          undefined,
          attempt.randomId,
        );
      setReceipt({ message, posted: true });
    } catch {
      const attempt = lastAttempt.current;
      const echoed =
        !!destination &&
        attempt?.message === message &&
        isSendAlreadyEchoed(destination, attempt.randomId);
      setReceipt({ message, posted: echoed });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-callout">
        向原任务说明优先级
      </summary>
      <blockquote className="cc-copy mt-2 border-l-2 border-line-seam pl-3">
        {message}
      </blockquote>
      <div className="cc-actions">
        <Button variant="outline" size="md" type="button" disabled={busy || posted} onClick={send}>
          {busy ? "正在发送…" : "将这条消息发到原任务"}
        </Button>
      </div>
      {receipt?.message === message && (
        <p role="status" className="cc-state mt-2">
          {receipt.posted ? "已发到原任务讨论。" : "未能确认发送，请重试。"}
        </p>
      )}
    </details>
  );
}

/** Focus view for a task or a task-backed decision. Mount outside a clickable board tile. */
export function TaskResources({
  task,
  priorities,
  report,
}: {
  task: Task;
  priorities: TaskPriorities;
  report?:import("./controlCenterModel").Report;
}) {
  const currentServer = useServerStore((s) => s.current?.id);
  const currentUser = useAuthStore((s) => s.user?.id);
  const parent = useStoredChannel(task.channelId);
  const { capabilities, role } = useServerPermissions();
  const amendTask=useTaskStore(s=>s.amendTask);
  const [saveError, setSaveError] = useState<string | null>(null);
  if (
    currentServer !== priorities.serverId ||
    currentUser !== priorities.userId
  )
    return null;
  const active = openTask(task);
  const rank = priorities.rankOf(task.id);
  const writable =
    !task.isLegacy &&
    !task.readOnlyReason &&
    !!parent &&
    canWriteTasksInChannel(parent) &&
    !isJointChannelReadOnly(parent) &&
    (parent.type === "dm" || !!parent.loungeAgentId || parent.joined === true);
  const canAssign =
    writable &&
    task.status !== "done" &&
    (capabilities.assignTasks || role === "guest");
  function change(move: PriorityMove) {
    setSaveError(priorities.move(task.id, move) ? null : task.id);
  }
  return (
    <>
      <TaskDeadline task={task} {...deadlineFactsFor({task,report})} nowMs={Date.now()} amendTask={amendTask} canAmend={role!=="guest" && authorizeTaskAction({action:"amend",canReadChannel:true,canWriteChannel:writable,readOnlyReason:task.readOnlyReason})}/>
      {active && (
        <section className="cc-section" aria-label="我的优先顺序">
          <h2>我的优先顺序</h2>
          <p className="cc-state" aria-live="polite">
            {rank === null ? "未列入优先队列" : `优先队列第 ${rank} 位`} ·
            仅保存在这台设备
          </p>
          <div className="cc-actions">
            {rank !== 1 && (
              <Button variant="outline" size="md" type="button" onClick={() => change("first")}>
                排到第一位
              </Button>
            )}
            {rank !== null && (
              <>
                <Button variant="outline" size="md"
                  type="button"
                  disabled={rank === 1}
                  onClick={() => change("up")}
                >
                  上移一位
                </Button>
                <Button variant="outline" size="md"
                  type="button"
                  disabled={rank === priorities.count}
                  onClick={() => change("down")}
                >
                  下移一位
                </Button>
                <Button variant="outline" size="md" type="button" onClick={() => change("remove")}>
                  移出优先队列
                </Button>
              </>
            )}
          </div>
          {saveError === task.id && (
            <p role="alert" className="cc-state">
              无法保存顺序，请检查浏览器存储权限。
            </p>
          )}
          {writable && (
            <PriorityNote
              key={JSON.stringify([
                priorities.serverId,
                priorities.userId,
                task.id,
              ])}
              task={task}
              rank={rank}
              joint={parent?.type === "joint"}
              serverId={priorities.serverId}
              userId={priorities.userId}
            />
          )}
        </section>
      )}
      <section className="cc-section" aria-label="任务负责人">
        <h2>任务负责人</h2>
        {canAssign ? (
          <TaskProperties key={task.id} task={task} />
        ) : (
          <p className="cc-state">
            {task.claimedById
              ? `${task.claimedByType === "agent" ? "Agent" : task.claimedByType === "user" ? "成员" : "负责人"} · ${task.claimedByName || task.claimedById}`
              : "尚未分配"}
          </p>
        )}
      </section>
    </>
  );
}

function subscribeConnection(changed: () => void) {
  let socket = getSocket();
  const detach = () => {
    socket.off("connect", changed);
    socket.off("disconnect", changed);
  };
  const attach = () => {
    socket.on("connect", changed);
    socket.on("disconnect", changed);
  };
  attach();
  const stop = onSocketCreated((next) => {
    detach();
    socket = next;
    attach();
    changed();
  });
  return () => {
    stop();
    detach();
  };
}

const noSubscription = () => () => {};
/** This is an assignee's availability, not a task execution signal. Only name an
 * outage when a visible, current observation on this server confirms it. */
export function useOwnerStates(serverId: string, enabled: boolean): ReadonlyMap<string,ReturnType<typeof capacityState>> {
  const agents = useAgentStore(s => s.agents);
  const activity = useAgentStore(s => s.agentActivities);
  const observations = useAgentStore(s => s.agentActivityObservedAt);
  const connection = useSyncExternalStore(enabled ? subscribeConnection : noSubscription, connectedSocketServerId, emptySnapshot);
  const now = useSyncExternalStore(enabled ? subscribePresenceClock : noSubscription, getPresenceClockNowMs, getPresenceClockNowMs);
  return useMemo(() => {
    const states=new Map<string,ReturnType<typeof capacityState>>();
    if (!enabled || connection !== serverId) return states;
    const snapshot = useAgentStore.getState();
    for (const agent of agents) {
      if ((agent.serverId && agent.serverId !== serverId) || !isAgentInMemberLists(agent)) continue;
      const state = capacityState({agent, activity:activity[agent.id], observedAt:observations[agent.id],
        display:selectAgentDisplayState(snapshot,agent.id,agent,now), connected:true, now,
        held:readinessHolds(agent.readiness), mappedRuns:0});
      states.set(agent.id,state);
    }
    return states;
  },[enabled,connection,serverId,agents,activity,observations,now]);
}

const CAPACITY_TEXT = {
  busy: "已证实在忙",
  idle: "空闲",
  unavailable: "当前不可用",
  unknown: "未知",
} as const;
function AgentCapacityRow({
  agent,
  work,
  assignments,
  connected,
  now,
  boardReady,
}: {
  agent: Agent;
  work: AgentWork;
  assignments: readonly Task[];
  connected: boolean;
  now: number;
  boardReady: boolean;
}) {
  const display = useAgentDisplayState(agent.id, agent);
  const activity = useAgentCurrentActivityState(agent.id);
  const observedAt = useAgentStore((s) => s.agentActivityObservedAt[agent.id]);
  const state = capacityState({
    agent,
    activity,
    display,
    connected,
    now,
    observedAt,
    held: readinessHolds(agent.readiness),
    mappedRuns: work.running.length,
  });
  const name = agent.displayName || agent.name;
  const tasks = [...work.running];
  return (
    <li className="cc-person" data-capacity={state}>
      <details>
        <summary className="flex cursor-pointer items-center gap-2">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-md">
            <AgentAvatar avatarUrl={agent.avatarUrl} />
          </span>
          <strong className="text-foreground">{name}</strong>
          <TaskLoadMeter scope="person" name={name} input={{confirmed:tasks.length>0||state==='idle',activeRuns:tasks.length,availability:state==='unavailable'?'offline':state==='busy'?'busy':undefined}}/>
        </summary>
        <div className="cc-person-detail"><p className="cc-state">{tasks.length?`正在推进 ${tasks.length} 项可见任务`:CAPACITY_TEXT[state]}</p>
          {boardReady && assignments.length>0 && <ul aria-label="负责的任务">{assignments.map(t=><li key={t.id}>{t.title}</li>)}</ul>}
          <p className="cc-state">
            {boardReady
              ? `负责的可见未结任务 ${work.assigned} 项`
              : "任务分配待同步"}
          </p>
          {boardReady && state === "busy" && (
            <p className="mt-1 break-words text-callout">
              {tasks.length
                ? `正在推进 ${tasks.map((task) => `#${task.taskNumber} ${task.title}`).join("、")}`
                : "当前工作尚未关联到可见任务。"}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}

export interface AgentCapacityProps {
  serverId: string;
  tasks: readonly Task[];
  /** The existing useTaskRuns result, keyed by task id, with agent handles as values. */
  runs: ReadonlyMap<string, readonly string[]>;
  boardStatus: "loading" | "stale" | "ready";
}
function AgentCapacityList({
  serverId,
  tasks,
  runs,
  boardStatus,
}: AgentCapacityProps) {
  const agents = useAgentStore((s) => s.agents);
  const loading = useAgentStore((s) => s.loading);
  const server = useServerStore((s) => s.current?.id);
  const socketServer = useSyncExternalStore(
    subscribeConnection,
    connectedSocketServerId,
    emptySnapshot,
  );
  const now = useSyncExternalStore(
    subscribePresenceClock,
    getPresenceClockNowMs,
    getPresenceClockNowMs,
  );
  const roster = useMemo(
    () =>
      agents.filter(
        (a) =>
          server === serverId &&
          (!a.serverId || a.serverId === serverId) &&
          isAgentInMemberLists(a) &&
          !a.raftbenchService,
      ),
    [agents, serverId, server],
  );
  useAgentActivitySubscription(roster.map((a) => a.id).join(","));
  const work = useMemo(
    () => mapAgentWork(agents, tasks, runs),
    [agents, tasks, runs],
  );
  const byOwner=useMemo(()=>{
    const map=new Map<string,Task[]>();
    for(const task of tasks){if(task.claimedByType!=='agent'||!task.claimedById||!openTask(task)) continue;const group=map.get(task.claimedById)??[];group.push(task);map.set(task.claimedById,group);}
    return map;
  },[tasks]);
  if (!roster.length)
    return (
      <p className="cc-empty" role="status">
        {loading ? "正在读取 Agent…" : "暂无可显示的 Agent 状态。"}
      </p>
    );
  return (
    <ul aria-label="Agent 工作状态">
      {roster.map((agent) => (
        <AgentCapacityRow
          key={agent.id}
          agent={agent}
          work={work.get(agent.id)!}
          assignments={byOwner.get(agent.id)??[]}
          connected={socketServer === serverId}
          now={now}
          boardReady={boardStatus === "ready"}
        />
      ))}
    </ul>
  );
}

/** Board disclosure. Detailed activity is subscribed only while the roster is visible. */
export function AgentCapacity(props: AgentCapacityProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <details open={expanded}
      className="cc-section cc-people"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Agent 工作状态与任务分配
      </summary>
      {expanded && <AgentCapacityList {...props} />}
    </details>
  );
}
