import { useMemo, useState } from "react";
import { Button } from "@botiverse/raft-ui";
import { useMessageStore } from "../../store/messageStore";
import type { Message } from "../../store/messageStore";
import { useTaskStore } from "../../store/taskStore";
import { useAppNavigate } from "../../hooks/useAppNavigate";

/**
 * #50 stage 1: link a message into a task's conversation. The posted message
 * carries only a Raft reference (`#channel msg=<id>`); the renderer resolves it
 * by the reader's access to the source channel, so members without access see
 * the link, never the content.
 */
export function LinkToTaskDialog({ message, channelId, channelName, onClose }: {
  message: Message;
  channelId: string;
  channelName: string;
  onClose: () => void;
}) {
  const sendMessage = useMessageStore((s) => s.sendMessage);
  const nav = useAppNavigate();
  const channelTasks = useTaskStore((s) => s.tasksByChannelId[channelId]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const targets = useMemo(
    () => [...(channelTasks ?? [])]
      .filter((task) => task.conversationChannelId)
      .sort((a, b) => a.taskNumber - b.taskNumber),
    [channelTasks],
  );

  const link = async (taskId: string, conversationChannelId: string) => {
    if (busyId) return;
    setBusyId(taskId);
    setError(false);
    try {
      await sendMessage(conversationChannelId, `#${channelName} msg=${message.id}`);
      onClose();
      nav.toTaskConversation(channelId, taskId);
    } catch {
      setError(true);
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      data-testid="link-to-task-dialog"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="flex max-h-[70vh] w-full max-w-sm flex-col overflow-hidden rounded-lg border border-line-seam bg-layer-canvas shadow-lg">
        <div className="border-b border-line-seam px-3 py-2 text-callout font-medium">链接到任务</div>
        <div className="min-h-0 flex-1 overflow-auto p-1">
          {targets.length === 0 ? (
            <div className="px-2 py-3 text-callout text-foreground-hint">这个频道还没有可链接的任务</div>
          ) : targets.map((task) => (
            <button
              key={task.id}
              type="button"
              disabled={busyId !== null}
              onClick={() => void link(task.id, task.conversationChannelId!)}
              data-link-task-id={task.id}
              className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-callout hover:bg-fill-subtle disabled:opacity-60"
            >
              <span className="shrink-0 font-mono text-footnote text-foreground-hint">#{task.taskNumber}</span>
              <span className="min-w-0 flex-1 truncate">{task.title}</span>
              {busyId === task.id ? <span className="text-footnote text-foreground-hint">发送中…</span> : null}
            </button>
          ))}
        </div>
        {error ? <div className="border-t border-line-seam px-3 py-2 text-callout text-foreground-hint">链接失败，请重试。</div> : null}
        <div className="flex justify-end border-t border-line-seam p-2">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>取消</Button>
        </div>
      </div>
    </div>
  );
}
