import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { MessageReferenceChip } from "@botiverse/raft-ui";
import Tooltip from "../ui/Tooltip";
import api from "../../api/client";

/**
 * #50: a message reference chip with a permission-checked preview. The first
 * hover asks `GET /api/messages/:id/preview`; the server answers 404 unless
 * the viewer may see the source channel, so an unauthorized reader gets the
 * plain chip and never the author, time or excerpt.
 *
 * The tooltip is mounted from the start with a controlled `open`: the pointer
 * is already on the chip when the answer arrives, so a tooltip that only
 * appears on the next hover would never show on the first one.
 */
export function MessageRefPreviewChip({ messageId, onOpen, children }: {
  messageId: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  // null: not asked yet; "": asked and unavailable (do not ask again).
  const [preview, setPreview] = useState<string | null>(null);
  const [hovered, setHovered] = useState(false);
  const load = useCallback(async () => {
    if (preview !== null) return;
    try {
      const { data } = await api.get(`/messages/${messageId}/preview`);
      const who = data?.sender?.displayName || data?.sender?.name || "";
      const when = typeof data?.createdAt === "string" && data.createdAt ? new Date(data.createdAt).toLocaleString() : "";
      const text = typeof data?.contentPreview === "string" ? data.contentPreview : "";
      setPreview([who, when, text].filter(Boolean).join(" · "));
    } catch {
      setPreview("");
    }
  }, [messageId, preview]);
  const chip = (
    <MessageReferenceChip
      variant="link"
      render={
        <a
          href="#"
          onMouseEnter={() => {
            setHovered(true);
            void load();
          }}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => {
            setHovered(true);
            void load();
          }}
          onBlur={() => setHovered(false)}
          onClick={(e) => {
            e.preventDefault();
            onOpen();
          }}>
          {children}
        </a>
      }
    />
  );
  return (
    <Tooltip
      content={preview || ""}
      open={hovered && Boolean(preview)}
      onOpenChange={(next) => {
        if (!next) setHovered(false);
      }}>
      {chip}
    </Tooltip>
  );
}
