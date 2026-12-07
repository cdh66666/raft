import { and, eq, sql } from "drizzle-orm";

import { getDb } from "../db/index";
import { channels, messages, tasks } from "../db/schema";
import { formatRaftChannelTaskRef } from "@botiverse/raft-shared";

import * as channelService from "./channelService";
import { summarizeForSystemMessage } from "./messageService";

/**
 * One line under a task's source message when its own conversation gets a new
 * chat reply (星猫 #星猫diy:#83, msg=e8daa4e1).
 *
 * A task's replies live in its own conversation. The person who asked reads the
 * thread under the message they wrote, and treats silence there as "nobody
 * answered". Copying the reply by hand posts it twice. This writes one short
 * system line there instead, pointing at the task, so the thread shows that a
 * reply landed without opening the task.
 *
 * Best-effort and never awaited by the send: a failure here must not fail or
 * slow the reply itself. System lines are skipped (a lifecycle notice is not a
 * reply). One line per reply, matched on the reply's id, so a retried send does
 * not add a second line.
 */

const ECHO_MARKER = "task-reply-echo";

export type TaskReplyEcho = {
  sourceMessageId: string;
  parentChannelId: string;
  content: string;
};

/** The line to post, or null when this reply has nothing to echo. */
export async function taskReplyEchoFor(channelId: string, message: { id: string; content: string; messageType: string }): Promise<TaskReplyEcho | null> {
  if (message.messageType !== "chat") return null;
  const db = getDb();
  const [row] = await db
    .select({
      taskNumber: tasks.taskNumber,
      sourceMessageId: tasks.sourceMessageId,
      channelName: channels.name,
      channelType: channels.type,
    })
    .from(tasks)
    .innerJoin(channels, eq(channels.id, tasks.channelId))
    .where(eq(tasks.conversationChannelId, channelId))
    .limit(1);
  if (!row?.sourceMessageId) return null;

  const [source] = await db
    .select({ channelId: messages.channelId, messageType: messages.messageType })
    .from(messages)
    .where(eq(messages.id, row.sourceMessageId))
    .limit(1);
  // A thread reply is not a place a task can hang; echoing there would nest threads.
  if (!source || source.messageType !== "chat") return null;

  const [parent] = await db
    .select({ type: channels.type, deletedAt: channels.deletedAt })
    .from(channels)
    .where(eq(channels.id, source.channelId))
    .limit(1);
  if (!parent || parent.deletedAt || parent.type === "thread" || parent.type === "task") return null;

  const ref = parent.type === "dm" ? `#${row.taskNumber}` : formatRaftChannelTaskRef(row.channelName, row.taskNumber);
  const snippet = summarizeForSystemMessage(message.content, 140);
  const content = snippet
    ? `💬 ${ref} 有新回复：${snippet} [${ECHO_MARKER}:${message.id}]`
    : `💬 ${ref} 有新回复 [${ECHO_MARKER}:${message.id}]`;
  return { sourceMessageId: row.sourceMessageId, parentChannelId: source.channelId, content };
}

/**
 * Post the echo, unless this reply already has one. `post` is the caller's
 * system-message broadcaster, so tests can record the line without a socket.
 */
export async function postTaskReplyEcho(
  channelId: string,
  message: { id: string; content: string; messageType: string },
  post: (threadChannelId: string, content: string) => Promise<unknown>,
): Promise<boolean> {
  const echo = await taskReplyEchoFor(channelId, message);
  if (!echo) return false;
  const opened = await channelService.getOrCreateThread(echo.sourceMessageId, "system", "agent");
  const [existing] = await getDb()
    .select({ id: messages.id })
    .from(messages)
    .where(and(
      eq(messages.channelId, opened.id),
      sql`${messages.content} LIKE ${"%[" + ECHO_MARKER + ":" + message.id + "]"}`,
    ))
    .limit(1);
  if (existing) return false;
  await post(opened.id, echo.content);
  return true;
}
