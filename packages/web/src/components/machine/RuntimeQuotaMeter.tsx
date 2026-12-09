import { Meter } from "@botiverse/raft-ui/wip";
import type { ComponentProps, CSSProperties } from "react";

/** Quota meters fill with what is left and warn when the allowance is low. */
export function RuntimeQuotaMeter({ percentUsed, warnAt = 0.8, ...props }: Omit<ComponentProps<typeof Meter>, "used" | "warnAt" | "style"> & {
  percentUsed: number;
  warnAt?: number;
}) {
  const warning = percentUsed >= warnAt * 100;
  const colors = {
    "--meter-indicator": warning ? "var(--warning)" : "var(--info)",
    "--meter-value": warning ? "var(--warning-strong)" : "var(--foreground-muted)",
  } as CSSProperties;
  return <Meter used={100 - percentUsed} warnAt={1} style={colors} {...props} />;
}
