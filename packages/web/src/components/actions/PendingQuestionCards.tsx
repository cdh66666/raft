import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { isActionCardReadOnlyInServer } from "@botiverse/raft-shared";
import type { ActionCardMetadata } from "@botiverse/raft-shared";
import api from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import { selectChannelMessageBucket, useMessageStore } from "../../store/messageStore";
import type { Message } from "../../store/messageStore";
import { useSearchContentStore } from "../../store/searchContentStore";
import { subscribeMessageUpdated } from "../../store/messageUpdatedApply";
import { useServerStore } from "../../store/serverStore";
import { useThreadStore } from "../../store/threadStore";
import type { Task } from "../../store/taskStore";

/** Same rule as the control center: prepared, unanswered, addressed to the
 * viewer, not expired, and not a card from another server. Kept local so this
 * change builds without the control-center overlay file. */
function pendingFor(
  meta: ActionCardMetadata | null | undefined,
  userId: string,
  serverId: string,
  now = Date.now(),
) {
  if (!meta || meta.kind !== "action-card" || meta.state !== "prepared" || meta.result || isActionCardReadOnlyInServer(meta.sourceServerId, serverId)) return false;
  const action = meta.action;
  if (action.type !== "question:ask" && action.type !== "request:prepare") return false;
  if (action.addressee?.kind !== "user" || action.addressee.userId.toLowerCase() !== userId.toLowerCase()) return false;
  const deadline = meta.expiresAt ?? ("expiresAt" in action && typeof action.expiresAt === "string" ? action.expiresAt : undefined);
  return !deadline || Date.parse(deadline) > now;
}

const EMPTY: Message[] = [];

/**
 * Pending cards for one conversation, including cards older than the loaded
 * message window: the store answers immediately and one history page (200)
 * backfills what the timeline has already dropped, so a card buried by later
 * replies still reaches the strip.
 */
export function usePendingQuestionCards(channelId: string | null | undefined): Message[] {
  const userId = useAuthStore((s) => s.user?.id);
  const serverId = useServerStore((s) => s.current?.id);
  const stored = useMessageStore((s) => (channelId ? selectChannelMessageBucket(s, channelId) : EMPTY));
  const [history, setHistory] = useState<Message[]>([]);
  const [revision, setRevision] = useState(0);
  // An answered card is an authoritative message update. Re-read the page so a
  // history-only card (outside the loaded store window) disappears too.
  useEffect(() => {
    if (!channelId) return;
    return subscribeMessageUpdated((patch) => {
      if (patch.channelId === channelId) setRevision((value) => value + 1);
    });
  }, [channelId]);
  useEffect(() => {
    setHistory([]);
    if (!channelId) return;
    const controller = new AbortController();
    void api
      .get<{ messages?: Message[] }>(`/messages/channel/${channelId}?limit=200`, {
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setHistory(Array.isArray(data?.messages) ? data.messages : []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [channelId, revision]);
  const pending = useMemo(() => {
    if (!userId || !serverId) return EMPTY;
    const byId = new Map<string, Message>();
    for (const message of [...history, ...stored]) byId.set(message.id, message);
    return [...byId.values()]
      .filter((message) => {
        const meta = message.actionMetadata as ActionCardMetadata | undefined;
        return Boolean(meta && pendingFor(meta, userId, serverId));
      })
      .sort((a, b) => String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")));
  }, [history, serverId, stored, userId]);
  // A card answered outside the loaded window may produce no message update
  // here. While a pending card is showing, re-read the page on a short cadence
  // and when the window regains focus, so the strip clears without reopening.
  const hasPending = useRef(false);
  useEffect(() => {
    hasPending.current = pending.length > 0;
  }, [pending.length]);
  useEffect(() => {
    if (!channelId) return;
    const timer = setInterval(() => {
      if (hasPending.current) setRevision((value) => value + 1);
    }, 5000);
    const refreshIfPending = () => {
      if (hasPending.current) setRevision((value) => value + 1);
    };
    window.addEventListener("focus", refreshIfPending);
    document.addEventListener("visibilitychange", refreshIfPending);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshIfPending);
      document.removeEventListener("visibilitychange", refreshIfPending);
    };
  }, [channelId]);
  return pending;
}

/** The visible strip. Question text only; clicking is optional. */
export function PendingQuestionsStrip({
  cards,
  onOpen,
}: {
  cards: Message[];
  onOpen?: (id: string) => void;
}) {
  const { formatMessage } = useIntl();
  if (cards.length === 0) return null;
  const first = cards[0];
  const meta = first.actionMetadata as ActionCardMetadata;
  const fallback = formatMessage({
    id: "task.pendingQuestion.fallback",
    defaultMessage: "有卡片等你回答",
  });
  const label =
    meta.action.type === "question:ask"
      ? meta.action.questions[0]?.text.trim() || fallback
      : formatMessage({
          id: "task.pendingRequest.fallback",
          defaultMessage: "有请求等你确认",
        });
  const actionLabel = formatMessage({
    id: "task.pendingQuestion.open",
    defaultMessage: "去回答",
  });
  return (
    <div
      role="status"
      data-testid="task-pending-questions"
      className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-line-hairline bg-warning-soft px-3 py-2 text-callout text-foreground shadow-sm"
    >
      <span className="shrink-0 font-semibold text-warning-strong">
        {formatMessage(
          { id: "task.pendingQuestion.count", defaultMessage: "待你回答 · {count} 张卡" },
          { count: cards.length },
        )}
      </span>
      {onOpen ? (
        <button
          type="button"
          onClick={() => onOpen(first.id)}
          className="min-w-0 flex-1 truncate text-left font-medium underline decoration-current underline-offset-2"
          title={label}
        >
          {actionLabel}
        </button>
      ) : (
        <span className="min-w-0 flex-1 truncate font-medium" title={label}>
          {actionLabel}
        </span>
      )}
      {cards.length > 1 ? (
        <span className="shrink-0 text-caption text-foreground-hint">
          {formatMessage(
            { id: "task.pendingQuestion.more", defaultMessage: "还有 {count} 张" },
            { count: cards.length - 1 },
          )}
        </span>
      ) : null}
    </div>
  );
}

/** Task conversation: under the task head, above the messages. */
export function TaskPendingQuestions({
  task,
  conversationChannelId,
}: {
  task: Task;
  conversationChannelId: string;
}) {
  const cards = usePendingQuestionCards(conversationChannelId);
  return (
    <PendingQuestionsStrip
      cards={cards}
      onOpen={(id) =>
        useThreadStore.getState().openTaskConversation({
          taskId: task.id,
          parentChannelId: task.channelId,
          conversationChannelId,
          focusedMessageId: id,
        })
      }
    />
  );
}

/** Original message / thread panel: under its header while the replies scroll.
 * Clicks use the same thread-locating path as a deep link (thread store + the
 * right-panel slot focus), so a card the timeline has not rendered yet still
 * becomes the focus target. */
export function ThreadPendingQuestions({
  parentChannelId,
  parentMessageId,
  threadChannelId,
}: {
  parentChannelId: string | null;
  parentMessageId: string | null;
  threadChannelId: string | null;
}) {
  const cards = usePendingQuestionCards(threadChannelId);
  return (
    <PendingQuestionsStrip
      cards={cards}
      onOpen={(id) => {
        if (!parentChannelId || !parentMessageId || !threadChannelId) return;
        void useThreadStore.getState().openThread({
          parentChannelId,
          parentMessageId,
          threadChannelId,
          focusedMessageId: id,
        });
        useSearchContentStore.getState().open({ kind: "thread", id: threadChannelId, messageId: id });
      }}
    />
  );
}
