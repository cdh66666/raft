import { MeterIndicator, MeterTrack } from "@botiverse/raft-ui/wip";
import { RuntimeQuotaMeter } from "./RuntimeQuotaMeter";
import { currentTimeMs } from "@botiverse/raft-shared";
import type { RuntimeAccountUsageWindow } from "@botiverse/raft-shared";
import { useIntl } from "react-intl";
import { usageResetText } from "./rack/rackResetText";
import type { RuntimeUsageListWindow } from "./runtimeUsageCredits";

/** Used up by the provider's word or the ratio itself (as the usage card). */
function windowUsedUp(window: RuntimeAccountUsageWindow): boolean {
  return window.status === "limit_reached" || (window.usedRatio ?? 0) >= 1;
}

/** One window: its name on a line, then a thin bar and the share remaining. */
function UsageWindowLine({ window }: { window: RuntimeUsageListWindow }) {
  const { formatMessage, locale } = useIntl();
  if (window.status === "parse_unavailable") {
    return (
      <div className="flex flex-col gap-1" data-testid="runtime-usage-window">
        <span className="truncate text-footnote text-foreground">{window.label}</span>
        <span className="text-footnote text-warning-strong">{formatMessage({ id: "machine.runtimeUsage.parseUnavailable" })}</span>
      </div>
    );
  }
  const usedUp = windowUsedUp(window);
  const used = usedUp ? 100 : (window.usedRatio ?? 0) * 100;
  const percent = Math.round(100 - used);
  const reset = window.resetsAt
    ? usageResetText(window.resetsAt, locale, currentTimeMs()) ?? formatMessage({ id: "machine.runtimeUsage.later" })
    : null;
  const onCredits = window.onCredits === true;
  // The words a screen reader hears, as the usage card says them.
  const valueText = usedUp
    ? reset === null
      ? formatMessage({ id: onCredits ? "machine.runtimeUsage.windowUsedUpOnCreditsResetUnavailable" : "machine.runtimeUsage.windowUsedUpResetUnavailable" })
      : formatMessage({ id: onCredits ? "machine.runtimeUsage.windowUsedUpOnCredits" : "machine.runtimeUsage.windowUsedUp" }, { reset })
    : reset === null
      ? formatMessage({ id: "machine.rack.percentRemaining" }, { percent })
      : formatMessage({ id: "machine.runtimeUsage.windowRemaining" }, { percent, reset });
  return (
    <div className="flex flex-col gap-1" data-testid="runtime-usage-window" data-usage-full={usedUp ? "true" : undefined}>
      <span className="truncate text-footnote text-foreground">{window.label}</span>
      <RuntimeQuotaMeter percentUsed={used} valueText={valueText} size="sm" className="flex-row items-center gap-2">
        <MeterTrack className="min-w-0 flex-1">
          <MeterIndicator />
        </MeterTrack>
        <span className="shrink-0 font-mono text-mono-meta text-(--meter-value)" aria-hidden="true">
          {formatMessage({ id: "machine.rack.percentRemaining" }, { percent })}
        </span>
      </RuntimeQuotaMeter>
    </div>
  );
}

export function RuntimeUsageWindowList({ windows }: { windows: readonly RuntimeUsageListWindow[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="runtime-usage-windows">
      {windows.map((window, index) => <UsageWindowLine key={`${window.id}-${index}`} window={window} />)}
    </div>
  );
}
