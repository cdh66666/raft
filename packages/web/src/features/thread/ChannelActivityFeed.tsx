import { useCallback, useEffect, useState } from "react";
import { Button } from "@botiverse/raft-ui";
import api from "../../api/client";
import { useAppNavigate } from "../../hooks/useAppNavigate";
import { useThreadStore } from "../../store/threadStore";
import { directTaskConversationChannelId } from "../../utils/taskConversation";

/** One message of a channel's activity feed (#83): every top-level message,
 *  thread reply and task reply, newest first. */
export interface ChannelActivityFeedRow {
  messageId: string;
  seq: number;
  createdAt: string;
  channelId: string;
  channelName?: string | null;
  channelDisplayName?: string | null;
  channelType?: "channel" | "private" | "joint" | "dm" | "thread" | "task" | string | null;
  parentChannelId?: string | null;
  parentChannelType?: string | null;
  parentMessageId?: string | null;
  parentMessagePreview?: string | null;
  taskId?: string | null;
  taskNumber?: number | null;
  taskTitle?: string | null;
  sender?: { id?: string; name?: string; displayName?: string | null; type?: string; avatarUrl?: string | null } | null;
  contentPreview?: string | null;
  attachmentCount?: number | null;
  isUnread?: boolean;
}

function senderName(row: ChannelActivityFeedRow): string {
  const sender = row.sender;
  return sender?.displayName || sender?.name || "";
}

function rowTime(createdAt: string): string {
  const time = Date.parse(createdAt);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat(undefined, { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(time);
}

/**
 * The messages of one channel (#83), drawn when the Activity page is filtered
 * to a channel: the conversation feed only keeps one row per conversation, so
 * the messages inside its threads and tasks never showed. `GET
 * /api/channels/activity-feed` returns them one per row; opening one goes to
 * the message (a thread panel for a reply, the task for a task message).
 */
export function ChannelActivityFeed({ channelId }: { channelId: string }) {
  const nav = useAppNavigate();
  const [rows, setRows] = useState<ChannelActivityFeedRow[]>([]);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (beforeSeq?: number) => {
    setLoading(true);
    setError(false);
    try {
      const { data } = await api.get("/channels/activity-feed", {
        params: { channelId, limit: 30, ...(beforeSeq ? { beforeSeq } : {}) },
      });
      const items = (Array.isArray(data?.items) ? data.items : []) as ChannelActivityFeedRow[];
      setRows((current) => (beforeSeq ? [...current, ...items] : items));
      setNextBefore(typeof data?.nextBeforeSeq === "number" ? data.nextBeforeSeq : null);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [channelId]);

  useEffect(() => {
    setRows([]);
    setNextBefore(null);
    void load();
  }, [load]);

  const open = useCallback((row: ChannelActivityFeedRow) => {
    if (row.channelType === "task" && row.taskId && row.parentChannelId) {
      useThreadStore.getState().openTaskConversation({
        taskId: row.taskId,
        parentChannelId: row.parentChannelId,
        conversationChannelId: directTaskConversationChannelId({
          conversationChannelId: row.channelId,
          channelType: (row.parentChannelType ?? "channel") as "channel" | "dm",
        }),
        focusedMessageId: row.messageId,
      });
      return;
    }
    if (row.channelType === "thread" && row.parentChannelId && row.parentMessageId) {
      void useThreadStore.getState().openThread({
        parentChannelId: row.parentChannelId,
        parentMessageId: row.parentMessageId,
        threadChannelId: row.channelId,
        focusedMessageId: row.messageId,
      });
      return;
    }
    if (row.channelType === "dm") {
      nav.toDmMessage(row.channelId, row.messageId);
      return;
    }
    nav.toMessage(row.channelId, row.messageId);
  }, [nav]);

  return (
    <section className="flex flex-col border-b border-line-seam" data-testid="channel-activity-feed" data-channel-id={channelId}>
      <div className="px-(--column-margin) py-2 text-callout font-medium text-foreground-hint">该频道最近消息</div>
      {rows.map((row) => (
        <button
          key={row.messageId}
          type="button"
          onClick={() => open(row)}
          data-channel-activity-row=""
          data-unread={row.isUnread ? "" : undefined}
          className="flex w-full flex-col gap-0.5 border-t border-line-seam px-(--column-margin) py-2 text-left hover:bg-fill-subtle"
        >
          <span className="flex min-w-0 items-center gap-1.5 text-callout">
            {row.isUnread ? <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden /> : null}
            <span className="truncate font-medium">{senderName(row) || "—"}</span>
            {row.channelType === "thread" ? <span className="shrink-0 rounded bg-fill-subtle px-1 text-footnote text-foreground-hint">线程</span> : null}
            {row.channelType === "task" ? <span className="shrink-0 rounded bg-fill-subtle px-1 text-footnote text-foreground-hint">{row.taskNumber ? `任务 #${row.taskNumber}` : "任务"}</span> : null}
            <span className="ml-auto shrink-0 text-footnote text-foreground-hint">{rowTime(row.createdAt)}</span>
          </span>
          {row.parentMessagePreview ? <span className="truncate text-footnote text-foreground-hint">回复：{row.parentMessagePreview}</span> : null}
          <span className="line-clamp-2 text-callout text-foreground">{row.contentPreview || (row.attachmentCount ? `[${row.attachmentCount} 个附件]` : "")}</span>
        </button>
      ))}
      {error ? <div className="px-(--column-margin) py-2 text-callout text-foreground-hint">该频道消息加载失败。</div> : null}
      {nextBefore !== null ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={loading}
          className="m-2 self-center"
          onClick={() => void load(nextBefore)}
        >
          加载更早
        </Button>
      ) : null}
    </section>
  );
}
