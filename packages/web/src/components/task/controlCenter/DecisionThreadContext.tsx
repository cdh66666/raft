import { useEffect, useState } from "react";
import api from "../../../api/client";
import type { Message } from "../../../store/messageStore";
import type { Decision } from "../../actions/pendingDecisionQueue";
import InlineMarkdownPreview from "../../markdown/InlineMarkdownPreview";
import { fetchInlineAttachmentUrl } from "../../message/inlineAttachmentUrlCache";
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { parseCitation } from './evidenceCitation';

function DiscussionImage({ id, name }: { id: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchInlineAttachmentUrl(id)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return url ? (
    <button type="button" className="cc-discussion-image" aria-label={`放大${name || '讨论附图'}`} onClick={()=>useImageLightboxStore.getState().openImage(url,name || '讨论附图')}>
      <img
        className="cc-context-img"
        src={url}
        alt={name || "原讨论中的图片"}
        loading="lazy"
      />
    </button>
  ) : null;
}

/** Context for older cards whose author did not attach a proposal reference. Only the same
 * task/thread, only messages before the card; distinguish discussion from version-bound evidence. */
export function DecisionThreadContext({ decision }: { decision: Decision }) {
  const scoped = Boolean(decision.taskId || decision.parentMessageId);
  const [rows, setRows] = useState<Message[]>([]);
  const [precedingId, setPrecedingId] = useState<string|null>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setRows([]);
    setPrecedingId(null);
    setOpened(false);
    if (scoped)
      void api
        .get<{ messages: Message[] }>(
          `/messages/context/${encodeURIComponent(decision.id)}`,
          {
            params: { channelId: decision.channelId, before: 8, after: 0 },
            signal: controller.signal,
          },
        )
        .then(({ data }) => {
          const at = data.messages.findIndex((m) => m.id === decision.id);
          if (at < 0 || controller.signal.aborted) return;
          const before = data.messages
            .slice(0, at)
            .filter(
              (m) =>
                m.channelId === decision.channelId &&
                (m.senderType === "user" || m.senderType === "agent") &&
                m.messageType === "chat" &&
                !m.actionMetadata &&
                (m.content?.trim() || m.attachments?.length),
            );
          const previous=data.messages[at-1];
          const carrier=data.messages[at];
          setPrecedingId(previous?.senderType==='agent' && previous.senderId && previous.senderId===carrier?.senderId ? previous.id : null);
          setRows(before.slice(-3));
        })
        .catch(() => {});
    return () => controller.abort();
  }, [decision.id, decision.channelId, scoped]);
  if (!rows.length) return null;
  const action=decision.metadata.action;
  const authored=['reason' in action && typeof action.reason==='string'?action.reason:'', ...(action.type==='question:ask'?action.questions.flatMap(q=>[q.text,q.description??'']):[])];
  // An explicit source wins even if that message cannot be read. Never fill its place with another picture.
  const cited=authored.some(text=>Boolean(parseCitation(text)));
  const previousPhoto=cited ? undefined : rows.find(row=>row.id===precedingId)?.attachments?.find(a=>a.mimeType.startsWith('image/'));
  return (<>
    {previousPhoto && <figure className="cc-context-figure"><figcaption className="text-caption text-foreground-muted">发卡前的讨论附图</figcaption><DiscussionImage id={previousPhoto.id} name={previousPhoto.filename}/></figure>}
    <details
      className="cc-thread-context"
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary>查看发卡前的讨论（{rows.length} 条）</summary>
      {opened &&
        rows.map((m) => (
          <article key={m.id}>
            <small>
              {m.senderName} ·{" "}
              {new Date(m.createdAt).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <p>
              <InlineMarkdownPreview markdown={m.content} />
            </p>
            {m.attachments
              ?.filter((a) => a.mimeType.startsWith("image/"))
              .map((a) => (
                <DiscussionImage key={a.id} id={a.id} name={a.filename} />
              ))}
          </article>
        ))}
    </details></>
  );
}
