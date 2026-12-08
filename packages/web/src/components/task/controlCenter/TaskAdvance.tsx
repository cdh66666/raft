import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import api from "../../../api/client";
import { useChannelStore } from "../../../store/channelStore";
import { findStoredChannel } from "../../../store/storedChannel";
import { useServerStore } from "../../../store/serverStore";
import type { Task } from "../../../store/taskStore";
import ReadOnlyComposer from "../../message/ReadOnlyComposer";
import { MessageInput } from "../../../features/composer/MessageInput";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { directTaskConversationChannelId } from "../../../utils/taskConversation";

/**
 * The control center's way to advance one task: the task conversation's own
 * composer, not a second send path.
 *
 * Permission, delivery, failure and drafts are MessageInput's, the same ones
 * the task dialog uses through ThreadPanelComposer: a person who can post in
 * the task's channel gets the composer; anyone else gets the read-only one.
 *
 * A joint channel's canonical conversation is not the local one, so it is
 * resolved through the same idempotent POST the task dialog uses. A task
 * whose conversation does not exist yet keeps the composer on a pending
 * draft and creates the conversation on the first send, exactly as the task
 * dialog does. A failed send restores the typed text into the same draft and
 * never calls onAdvanced. onAdvanced runs only after the server has accepted
 * the message: MessageInput reports that through onChannelResolved.
 */
export function TaskAdvance({
  task,
  onAdvanced,
}: {
  task: Task;
  onAdvanced: () => void;
}) {
  const { formatMessage } = useIntl();
  const channels = useChannelStore((state) => state.channels);
  const dmChannels = useChannelStore((state) => state.dmChannels);
  const loungeChannels = useChannelStore((state) => state.loungeChannels);
  const parent = useMemo(
    () =>
      findStoredChannel(
        { channels, dmChannels, loungeChannels },
        task.channelId,
      ) ?? null,
    [channels, dmChannels, loungeChannels, task.channelId],
  );
  const role = useServerStore((state) => state.current?.role);
  const canonicalConversationId = directTaskConversationChannelId(task);
  const joint = task.channelType === "joint" || parent?.type === "joint";
  const [resolvedChannelId, setResolvedChannelId] = useState<string | null>(
    canonicalConversationId,
  );
  const [resolving, setResolving] = useState(false);

  // The dialog binds a joint channel's local conversation before composing.
  // Opening does not create one: this only runs when the task already has one.
  useEffect(() => {
    if (!joint) {
      setResolvedChannelId(canonicalConversationId);
      return;
    }
    if (!canonicalConversationId) {
      setResolvedChannelId(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    api
      .post(`/tasks/${task.id}/conversation`)
      .then(({ data }) => {
        const local = (data as { conversationChannelId?: unknown } | null)
          ?.conversationChannelId;
        if (!cancelled)
          setResolvedChannelId(
            typeof local === "string" && local ? local : null,
          );
      })
      .catch(() => {
        if (!cancelled) setResolvedChannelId(null);
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canonicalConversationId, joint, task.id]);

  const canReply = useMemo(() => {
    if (task.readOnlyReason || !parent || resolving) return false;
    if (parent.archivedAt || isJointChannelReadOnly(parent)) return false;
    if (parent.type === "dm") return true;
    if (parent.loungeAgentId) return parent.canPost !== false;
    // Same tri-state as the thread composer: unknown membership stays quiet
    // rather than flashing a composer the person cannot use.
    return parent.joined === true && role !== undefined;
  }, [parent, resolving, role, task.readOnlyReason]);

  // First durable send of a task that has no conversation yet. The answer is
  // this server's local conversation; the composer binds it once accepted.
  const ensureConversation = useCallback(async () => {
    if (resolvedChannelId) return resolvedChannelId;
    const { data } = await api.post(`/tasks/${task.id}/conversation`);
    const created = (data as { conversationChannelId?: unknown } | null)
      ?.conversationChannelId;
    if (typeof created !== "string" || !created)
      throw new Error("Task conversation creation did not return a channel id");
    return created;
  }, [resolvedChannelId, task.id]);

  const bindAcceptedConversation = useCallback((created: string) => {
    setResolvedChannelId(created);
    onAdvanced();
  }, [onAdvanced]);

  const advance = useCallback((created: string) => {
    bindAcceptedConversation(created);
  }, [bindAcceptedConversation]);

  if (!canReply) {
    return (
      <div data-testid="task-advance-readonly">
        <ReadOnlyComposer />
      </div>
    );
  }

  return (
    <div data-testid="task-advance">
      <MessageInput
        channelId={resolvedChannelId ?? `pending-task:${task.id}`}
        channelName={formatMessage({
          id: "message.composer.threadChannelName",
        })}
        placeholder={formatMessage({
          id: "message.threadPanel.taskComposerPlaceholder",
        })}
        mentionChannelId={task.channelId}
        isChannelThread={parent?.type !== "dm"}
        asTaskShortcutDisabled
        resolveChannelId={resolvedChannelId ? undefined : ensureConversation}
        onChannelResolved={advance}
        migrateDraftFromChannelId={
          resolvedChannelId ? `pending-task:${task.id}` : undefined
        }
        autoFocus={false}
      />
    </div>
  );
}
