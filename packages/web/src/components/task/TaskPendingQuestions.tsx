import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { ActionCardMetadata } from "@botiverse/raft-shared";
import { pendingFor } from "../actions/pendingDecisionQueue";
import { useAuthStore } from "../../store/authStore";
import { selectChannelMessageBucket, useMessageStore } from "../../store/messageStore";
import { useServerStore } from "../../store/serverStore";
import { useThreadStore } from "../../store/threadStore";
import type { Task } from "../../store/taskStore";

/**
 * Unanswered question cards stay under the task title while the conversation
 * scrolls, so a card buried by later replies is still one click away.
 *
 * Only the viewer's own pending cards (pendingFor: prepared, unanswered,
 * addressed to them, not expired) in this task conversation are shown. The
 * click reuses the task dialog's existing message focus (`openTaskConversation`
 * with `focusedMessageId`) instead of replacing the card's own UI.
 */
export function TaskPendingQuestions({
  task,
  conversationChannelId,
}: {
  task: Task;
  conversationChannelId: string;
}) {
  const { formatMessage } = useIntl();
  const userId = useAuthStore((s) => s.user?.id);
  const serverId = useServerStore((s) => s.current?.id);
  const messages = useMessageStore((s) => selectChannelMessageBucket(s, conversationChannelId));
  const pending = useMemo(() => {
    if (!userId || !serverId) return [];
    return messages.filter((message) => {
      const meta = message.actionMetadata;
      return Boolean(meta && pendingFor(meta, userId, serverId));
    });
  }, [messages, serverId, userId]);
  if (pending.length === 0) return null;
  const first = pending[0];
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
  const focus = () => {
    useThreadStore.getState().openTaskConversation({
      taskId: task.id,
      parentChannelId: task.channelId,
      conversationChannelId,
      focusedMessageId: first.id,
    });
  };
  return (
    <div
      role="status"
      data-testid="task-pending-questions"
      className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b border-line-hairline bg-warning-soft px-3 py-2 text-callout text-foreground shadow-sm"
    >
      <span className="shrink-0 font-semibold text-warning-strong">
        {formatMessage(
          { id: "task.pendingQuestion.count", defaultMessage: "待你回答 · {count} 张卡" },
          { count: pending.length },
        )}
      </span>
      <button
        type="button"
        onClick={focus}
        className="min-w-0 flex-1 truncate text-left font-medium underline decoration-current underline-offset-2"
        title={label}
      >
        {label}
      </button>
      {pending.length > 1 ? (
        <span className="shrink-0 text-caption text-foreground-hint">
          {formatMessage(
            { id: "task.pendingQuestion.more", defaultMessage: "还有 {count} 张" },
            { count: pending.length - 1 },
          )}
        </span>
      ) : null}
    </div>
  );
}
