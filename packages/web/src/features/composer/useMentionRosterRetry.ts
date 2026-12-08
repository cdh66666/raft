import { useEffect, useRef } from "react";

/** A single user-triggered retry per picker open after a temporary roster failure. */
export function useMentionRosterRetry({ channelId, open, retryableFailure, load }: {
  channelId: string;
  open: boolean;
  retryableFailure: boolean;
  load: () => Promise<void>;
}): void {
  const attemptedChannel = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !channelId) {
      attemptedChannel.current = null;
      return;
    }
    if (!retryableFailure || attemptedChannel.current === channelId) return;
    attemptedChannel.current = channelId;
    void load();
  }, [channelId, open, retryableFailure, load]);
}
