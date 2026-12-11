import assert from "node:assert/strict";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { MobileAttachmentDownloadDialog } from "../src/components/message/MobileAttachmentDownloadDialog";
import DocumentPreviewHost from "../src/components/message/DocumentPreviewHost";
import { useDocumentPreviewStore } from "../src/store/documentPreviewStore";
import type { DocumentAttachmentPreview } from "../src/components/message/attachmentPreview";
import type { MessageAttachment } from "../src/store/messageStore";
import { renderWithIntl } from "./helpers/intl";

const { apiGet } = vi.hoisted(() => ({ apiGet: vi.fn() }));
const originalMatchMedia = window.matchMedia;
vi.mock("../src/api/client", () => ({ default: { get: (...args: unknown[]) => apiGet(...args) } }));
vi.mock("../src/components/message/attachmentPreviewChunk", () => ({
  DocumentAttachmentPreviewModal: ({ onDownload }: { onDownload: () => void }) => <button onClick={onDownload}>Download from preview</button>,
}));

afterEach(() => {
  cleanup();
  useDocumentPreviewStore.setState({ entry: null, unavailableNotice: null });
  apiGet.mockReset();
  for (const key of ["canShare", "share"]) Reflect.deleteProperty(navigator, key);
  if (originalMatchMedia) Object.defineProperty(window, "matchMedia", { configurable: true, value: originalMatchMedia });
  else Reflect.deleteProperty(window, "matchMedia");
});

const attachment: MessageAttachment = {
  id: "attachment-1",
  filename: "imu-board.md",
  mimeType: "text/markdown",
  sizeBytes: 4,
};
const url = "https://storage.example.test/signed/attachment-1";

function downloadLink() {
  return screen.getByRole("link", { name: "Download imu-board.md" }) as HTMLAnchorElement;
}

test("shows a real, named download link after resolving the authorized attachment URL", async () => {
  apiGet.mockResolvedValueOnce({ data: { url } });
  renderWithIntl(<MobileAttachmentDownloadDialog attachment={attachment} close={() => {}} />);

  const link = await waitFor(downloadLink);
  assert.equal(link.href, url);
  assert.equal(link.hasAttribute("download"), false,
    "a cross-origin download attribute is ignored by browsers (and WeChat WebView); the response Content-Disposition names the file");
  assert.equal(apiGet.mock.calls[0][0], "/attachments/attachment-1/url?disposition=attachment");
  assert.equal(apiGet.mock.calls.length, 1, "without file-share support, don't fetch extra bytes");
});

test("offers the native share sheet after reading bytes through the authenticated Raft API", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  apiGet.mockResolvedValueOnce({ data: { url } }).mockResolvedValueOnce({ data: new Blob(["test"], { type: attachment.mimeType }) });
  renderWithIntl(<MobileAttachmentDownloadDialog attachment={attachment} close={() => {}} />);

  const shareButton = await screen.findByRole("button", { name: "Send as file" });
  const call = apiGet.mock.calls[1];
  assert.equal(call[0], "/attachments/attachment-1?selectScreenshot=1&disposition=attachment");
  assert.equal(call[1].responseType, "blob");
  assert.equal(call[1].signal instanceof AbortSignal, true);
  assert.equal(apiGet.mock.calls.some(([path]) => String(path).startsWith("https://storage.example.test")), false,
    "never forward Raft credentials to the storage URL");

  fireEvent.click(shareButton);
  await waitFor(() => assert.equal(share.mock.calls.length, 1));
  const shared = share.mock.calls[0][0].files[0] as File;
  assert.equal(shared.name, attachment.filename);
  assert.equal(await shared.text(), "test");
});

test("keeps the dialog above the preview and alive after the preview closes", async () => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (media: string) => ({
      matches: media.includes("pointer: coarse") || media.includes("max-width: 767px"),
      media,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() { return true; },
    }),
  });
  let resolveUrl: (value: unknown) => void = () => {};
  apiGet.mockReturnValueOnce(new Promise((resolve) => { resolveUrl = resolve; }));
  useDocumentPreviewStore.setState({
    entry: { attachment, preview: {} as DocumentAttachmentPreview, truncated: false, url },
    unavailableNotice: null,
  });
  renderWithIntl(<DocumentPreviewHost />);

  fireEvent.click(screen.getByRole("button", { name: "Download from preview" }));
  // The preview closes immediately so its Lightbox cannot cover the dialog.
  assert.equal(useDocumentPreviewStore.getState().entry, null, "preview must close on mobile download");
  // The Host is still mounted: the dialog survives the preview closing and its
  // authorized-URL request stays abortable only by the dialog itself.
  const signal = (apiGet.mock.calls[0][1] as { signal?: AbortSignal }).signal;
  assert.equal(signal?.aborted, false, "closing the preview must not abort the dialog request");

  resolveUrl({ data: { url } });
  const link = await waitFor(downloadLink);
  assert.equal(link.href, url);
  assert.equal(apiGet.mock.calls.length, 1);
});

test("keeps download fallback when streamed bytes are unavailable", async () => {
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  Object.defineProperty(navigator, "share", { configurable: true, value: vi.fn() });
  apiGet.mockResolvedValueOnce({ data: { url } }).mockRejectedValueOnce(new Error("stream unavailable"));
  renderWithIntl(<MobileAttachmentDownloadDialog attachment={attachment} close={() => {}} />);
  const link = await waitFor(downloadLink);
  assert.equal(link.href, url);
  assert.ok(screen.queryByRole("button", { name: "Send as file" }) === null);
});
