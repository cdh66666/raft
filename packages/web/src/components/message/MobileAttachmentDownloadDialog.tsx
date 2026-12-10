import { useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Button, Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@botiverse/raft-ui";
import api from "../../api/client";
import { shareArtifactFile } from "../../apps/artifacts/artifactShareFile";
import { canShareFiles } from "../../apps/artifacts/webShareFiles";
import type { MessageAttachment } from "../../store/messageStore";

const MAX_SHARE_BYTES = 10 * 1024 * 1024;

export function shouldUseMobileAttachmentDownload(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
}

type DownloadState = { kind: "waiting" } | { kind: "failed" } | { kind: "ready"; href: string; file?: File };

/** On touch screens, download and share are actual user gestures, not async synthetic clicks. */
export function MobileAttachmentDownloadDialog({ attachment, close }: { attachment: MessageAttachment; close: () => void }) {
  const { formatMessage } = useIntl();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DownloadState>({ kind: "waiting" });
  const [shareFailed, setShareFailed] = useState(false);
  const title = formatMessage({ id: "message.messageItem.downloadFile" }, { filename: attachment.filename });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get<{ url: string }>(`/attachments/${encodeURIComponent(attachment.id)}/url?disposition=attachment`, { signal }).then(async ({ data }) => {
      if (signal.aborted) return;
      if (typeof data.url !== "string" || !data.url) throw new Error("Missing download URL");
      const url = new URL(data.url, window.location.href);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Invalid download URL");
      const href = url.href;
      setState({ kind: "ready", href });
      if (attachment.sizeBytes <= 0 || attachment.sizeBytes > MAX_SHARE_BYTES) return;
      const type = attachment.mimeType || "application/octet-stream";
      if (!canShareFiles([new File([], attachment.filename, { type })], navigator)) return;
      try {
        // Ask the authenticated API to stream through the server. Do not send
        // Raft credentials to the presigned storage host.
        const streamed = await api.get<Blob>(
          `/attachments/${encodeURIComponent(attachment.id)}?selectScreenshot=1&disposition=attachment`,
          { signal, responseType: "blob" },
        );
        if (signal.aborted || streamed.data.size !== attachment.sizeBytes) return;
        const file = new File([streamed.data], attachment.filename, { type });
        if (canShareFiles([file], navigator)) setState({ kind: "ready", href, file });
      } catch {
        // Some app versions cannot hand this file to the native share sheet.
        // Keep the authenticated download URL available as a fallback.
      }
    }).catch(() => {
      if (!signal.aborted) setState({ kind: "failed" });
    });
    return () => controller.abort();
  }, [attachment, attempt]);

  const shareFile = state.kind === "ready" ? state.file : undefined;
  const handleShare = useCallback(() => {
    if (!shareFile) return;
    setShareFailed(false);
    void shareArtifactFile(shareFile, navigator).catch(() => setShareFailed(true));
  }, [shareFile]);
  const handleRetry = useCallback(() => {
    setState({ kind: "waiting" });
    setAttempt((n) => n + 1);
  }, []);
  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) close();
  }, [close]);

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle className="[overflow-wrap:anywhere]">{title}</DialogTitle>
          <DialogClose aria-label={formatMessage({ id: "common.confirm.closeDialog" })} />
        </DialogHeader>
        {state.kind !== "ready" || shareFailed ? (
          <DialogBody>
            <p role={state.kind === "waiting" ? "status" : "alert"}>
              {formatMessage({ id: shareFailed ? "message.share.failed" : state.kind === "failed" ? "artifacts.download.fileFailed" : "common.loading" })}
            </p>
          </DialogBody>
        ) : null}
        <DialogFooter>
          {state.kind === "ready" ? (
            <>
              <Button nativeButton={false} role="link" render={<a href={state.href} download={attachment.filename} rel="noopener noreferrer" aria-label={title} />}>
                {formatMessage({ id: "artifacts.attachment.download" })}
              </Button>
              {shareFile ? <Button onClick={handleShare}>{formatMessage({ id: "artifacts.shareMenu.sendFileToOtherApps" })}</Button> : null}
            </>
          ) : state.kind === "failed" ? (
            <Button onClick={handleRetry}>
              {formatMessage({ id: "artifacts.attachment.retry" })}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
