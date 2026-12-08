import { useEffect, useState } from "react";
import api from "../api/client";
import { deferredDialog } from "../boot/deferredUi";
import { useImageLightboxStore } from "../store/imageLightboxStore";
import type { LightboxImage } from "../store/imageLightboxStore";
import { isHeicImageMimeType, normalizeImageMimeType } from "../utils/imageMimeTypes";
import type { ImageLightboxProps } from "./ImageLightbox";
import { loadImageLightbox } from "./imageLightboxChunk";

const URL_CACHE_SAFETY_WINDOW_MS = 60_000;
const closeLightbox = () => useImageLightboxStore.getState().close();

interface AttachmentUrlResponse {
  url: string;
  expiresAt: string | null;
}

// A failed download shows the deferred dialog's Try again / Close; Close closes the lightbox.
const ImageLightbox = deferredDialog<ImageLightboxProps>(loadImageLightbox, { close: closeLightbox });

function useOriginalUrl(image: LightboxImage | undefined): string | null | undefined {
  const mime = normalizeImageMimeType(image?.mimeType);
  const rasterOnly = mime === "image/svg+xml" || isHeicImageMimeType(mime);
  const source = image?.directUrl ?? (rasterOnly ? image?.rasterPreviewUrl || image?.thumbnailUrl || image?.localPreviewUrl || null : undefined);
  const [previousImage, setPreviousImage] = useState(image);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>();
  if (image !== previousImage) {
    setPreviousImage(image);
    setResolvedUrl(undefined);
  }

  // Resolve the clicked attachment while the deferred viewer code loads.
  // oxlint-disable-next-line react-doctor/no-cascading-set-state
  useEffect(() => {
    if (!image || source !== undefined) return;
    const { imageUrlCache, cacheImageUrl } = useImageLightboxStore.getState();
    const cached = imageUrlCache[image.id];
    const expiresAt = cached?.expiresAt ? Date.parse(cached.expiresAt) : null;
    if (cached && (expiresAt === null || Date.now() < expiresAt - URL_CACHE_SAFETY_WINDOW_MS)) {
      setResolvedUrl(cached.url);
      return;
    }

    const request = new AbortController();
    api.get<AttachmentUrlResponse>(`/attachments/${image.id}/url`, { signal: request.signal })
      .then(({ data }) => {
        if (request.signal.aborted) return;
        cacheImageUrl(image.id, { url: data.url, expiresAt: data.expiresAt ?? null });
        setResolvedUrl(data.url);
      })
      .catch(() => {
        if (!request.signal.aborted) setResolvedUrl(null);
      });
    return () => request.abort();
  }, [image, source]);

  return source === undefined ? resolvedUrl : source;
}

/**
 * App's lightbox. Rendered while one is open, and kept mounted once its code
 * is in, as ImageLightbox always was (its comment margin stays mounted between
 * opens). A lightbox whose code failed to load unmounts when it closes, so the
 * failed dialog closes with it and the next open asks the network again.
 */
export function ImageLightboxHost() {
  const isOpen = useImageLightboxStore((state) => state.isOpen);
  const current = useImageLightboxStore((state) => state.images[state.currentIndex]);
  const fullUrl = useOriginalUrl(isOpen ? current : undefined);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!isOpen || loaded) return;
    let live = true;
    // The same load the dialog waits on: its failure shows there.
    loadImageLightbox().then(() => {
      if (live) setLoaded(true);
    }, () => {});
    return () => {
      live = false;
    };
  }, [isOpen, loaded]);
  return isOpen || loaded ? <ImageLightbox fullUrl={fullUrl} /> : null;
}
