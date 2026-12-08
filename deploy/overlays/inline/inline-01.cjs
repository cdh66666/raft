const fs = require("node:fs");
const root = "packages/web/src/";
const files = new Map();

function replace(path, original, next) {
  const text = files.get(path) ?? fs.readFileSync(root + path, "utf8");
  const start = text.indexOf(original);
  if (start < 0 || text.indexOf(original, start + original.length) >= 0) {
    throw new Error("Expected exactly one match in " + path + ": " + original);
  }
  files.set(path, text.replace(original, () => next));
}

const gate = "components/onboarding/ServerSetupProjectionGate.tsx";
replace(gate,
  '  const upgradePending = !dedicatedSurface && (projection?.postSetup?.upgradePending ?? false);',
  '  const upgradePending = import.meta.env.VITE_HIDE_SETUP_PRO_PROMPT !== "true"\n    && !dedicatedSurface && (projection?.postSetup?.upgradePending ?? false);');

const meter = "components/machine/RuntimeQuotaMeter.tsx";
files.set(meter, `import { Meter } from "@botiverse/raft-ui/wip";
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
`);

const surface = "components/machine/RuntimeUsageSurface.tsx";
replace(surface, 'import { Meter, MeterHeader, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@botiverse/raft-ui/wip";',
  'import { MeterHeader, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@botiverse/raft-ui/wip";\nimport { RuntimeQuotaMeter } from "./RuntimeQuotaMeter";');
replace(surface, 'import { runtimeUsagePercentUsed } from "./bulkChangeModelPlan";\n', '');
replace(surface, 'a full bar that says so.', 'a depleted bar that says so.');
replace(surface, '  // Used up by the provider\'s word or the ratio itself, not by rounding: a\n  // window with 0.4% left reads "100% used" (rounded), as the bulk dialog\n  // says, not "Used up".',
  '  // Exhaustion follows the provider status or actual ratio, before rounding.');
replace(surface, '  const percentUsed = runtimeUsagePercentUsed(window.usedRatio ?? 0);', '  const percentRemaining = Math.round(100 - used);');
replace(surface, 'formatMessage({ id: "machine.rack.percentUsed" }, { percent: percentUsed })',
  'formatMessage({ id: "machine.rack.percentRemaining" }, { percent: percentRemaining })');
replace(surface, 'formatMessage({ id: "machine.runtimeUsage.windowUsed" }, { percent: percentUsed, reset })',
  'formatMessage({ id: "machine.runtimeUsage.windowRemaining" }, { percent: percentRemaining, reset })');
replace(surface, '<Meter used={used} valueText={valueText} size="sm">', '<RuntimeQuotaMeter percentUsed={used} valueText={valueText} size="sm">');
replace(surface, '    </Meter>', '    </RuntimeQuotaMeter>');

const list = "components/machine/RuntimeUsageWindowList.tsx";
replace(list, 'import { Meter, MeterIndicator, MeterTrack } from "@botiverse/raft-ui/wip";',
  'import { MeterIndicator, MeterTrack } from "@botiverse/raft-ui/wip";\nimport { RuntimeQuotaMeter } from "./RuntimeQuotaMeter";');
replace(list, 'import { runtimeUsagePercentUsed } from "./bulkChangeModelPlan";\n', '');
replace(list, 'then a thin bar and the share used ("40%").', 'then a thin bar and the share remaining.');
replace(list, '  const percent = usedUp ? 100 : runtimeUsagePercentUsed(window.usedRatio ?? 0);',
  '  const used = usedUp ? 100 : (window.usedRatio ?? 0) * 100;\n  const percent = Math.round(100 - used);');
replace(list, '"machine.rack.percentUsed"', '"machine.rack.percentRemaining"');
replace(list, '"machine.runtimeUsage.windowUsed"', '"machine.runtimeUsage.windowRemaining"');
replace(list, '      {/* raft-ui Meter: cyan, orange from 80% used, a full orange bar when used up. */}\n      <Meter used={usedUp ? 100 : (window.usedRatio ?? 0) * 100}',
  '      <RuntimeQuotaMeter percentUsed={used}');
replace(list, '{formatMessage({ id: "machine.rack.modelPercent" }, { percent })}',
  '{formatMessage({ id: "machine.rack.percentRemaining" }, { percent })}');
replace(list, '      </Meter>', '      </RuntimeQuotaMeter>');

const rack = "components/machine/rack/RackRuntimeUsage.tsx";
replace(rack, 'import { Meter, MeterIndicator, MeterTrack } from "@botiverse/raft-ui/wip";',
  'import { MeterIndicator, MeterTrack } from "@botiverse/raft-ui/wip";\nimport { RuntimeQuotaMeter } from "../RuntimeQuotaMeter";');
replace(rack, '    : runtimeUsageText(cell.summary, formatMessage, locale);',
  '    : cell.summary.kind === "used"\n      ? [formatRuntimePlanName(cell.summary.plan) ?? formatMessage({ id: "machine.runtimeUsage.accountFallback" }),\n        formatMessage({ id: "machine.rack.percentRemaining" }, { percent: 100 - cell.used })].join(" · ")\n      : runtimeUsageText(cell.summary, formatMessage, locale);');
replace(rack, '"machine.rack.percentUsed" }, { percent: model.used }', '"machine.rack.percentRemaining" }, { percent: 100 - model.used }');
replace(rack, '"machine.rack.modelPercent" }, { percent: model.used }', '"machine.rack.percentRemaining" }, { percent: 100 - model.used }');
replace(rack, '"machine.rack.percentUsed" }, { percent: cell.used }', '"machine.rack.percentRemaining" }, { percent: 100 - cell.used }');
replace(rack, 'function usedText(', 'function remainingText(');
replace(rack, '? usedText(cell, reset, intl)', '? remainingText(cell, reset, intl)');
replace(rack, '<Meter render={<span />} used={cell.used}', '<RuntimeQuotaMeter render={<span />} percentUsed={cell.used}');
replace(rack, 'className={className}>\n      {children}\n      <MeterTrack render={<span />} className="block">\n        <MeterIndicator render={<span />} />\n      </MeterTrack>\n    </Meter>',
  'className={className}>\n      {children}\n      <MeterTrack render={<span />} className="block">\n        <MeterIndicator render={<span />} />\n      </MeterTrack>\n    </RuntimeQuotaMeter>');
replace(rack, '<Meter render={<span />} used={model.used} warnAt={RACK_USAGE_WARN_PERCENT / 100} valueText={modelLabel(model, now)} className="gap-1"',
  '<RuntimeQuotaMeter render={<span />} percentUsed={model.used} warnAt={RACK_USAGE_WARN_PERCENT / 100} valueText={modelLabel(model, now)} className="gap-1"');
replace(rack, '      </MeterTrack>\n    </Meter>\n  );\n}\n\n/** The bar of what is used:',
  '      </MeterTrack>\n    </RuntimeQuotaMeter>\n  );\n}\n\n/** The bar of what is remaining:');
replace(rack, '<Meter render={<span />} used={model.used} warnAt={RACK_USAGE_WARN_PERCENT / 100} valueText={modelLabel(model, now)} className="w-full"',
  '<RuntimeQuotaMeter render={<span />} percentUsed={model.used} warnAt={RACK_USAGE_WARN_PERCENT / 100} valueText={modelLabel(model, now)} className="w-full"');
replace(rack, '      </Meter>\n      <span className={`text-right', '      </RuntimeQuotaMeter>\n      <span className={`text-right');
replace(rack, '  * "Opus · 40%" over a thin bar (orange from 80%, a full orange bar when used\n  * up), the same raft-ui Meter as the first line.'.replaceAll('\n  *', '\n *').slice(1),
  ' * "Opus · 60% remaining" over a thin bar, orange at low quota.');
replace(rack, 'raft-ui Meter (warning from 80% used, a full warning bar when used up).', 'warning color from 80% used.');
replace(rack, '"Opus: 40% used"', '"Opus: 60% remaining"');
replace(rack, 'A value\'s words: "62% used"', 'A value\'s words: "38% remaining"');

const usageClient = "utils/runtimeAccountUsageClient.ts";
replace(usageClient,
  "export const RUNTIME_ACCOUNT_USAGE_CLIENT_CACHE_MS = 60_000;",
  `export const RUNTIME_ACCOUNT_USAGE_CLIENT_CACHE_MS = 60_000;

/** Re-read stored snapshots while the tab is visible. The Computer collects on its own schedule. */
export function pollVisibleUsageSnapshots(read: () => void): () => void {
  const readWhenVisible = () => {
    if (document.visibilityState !== "hidden") read();
  };
  const interval = window.setInterval(readWhenVisible, RUNTIME_ACCOUNT_USAGE_CLIENT_CACHE_MS + 1_000);
  document.addEventListener("visibilitychange", readWhenVisible);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", readWhenVisible);
  };
}`);

const usageCard = "components/machine/useRuntimeUsageCard.tsx";
replace(usageCard, 'import type {\n  RuntimeAccountUsageClient,',
  'import { pollVisibleUsageSnapshots } from "../../utils/runtimeAccountUsageClient";\nimport type {\n  RuntimeAccountUsageClient,');
replace(usageCard, '  const refresh = useCallback(async () => {',
  `  useEffect(() => {
    if (!visible || !provider) return;
    return pollVisibleUsageSnapshots(() => { void readSnapshot(); });
  }, [provider, readSnapshot, visible]);

  const refresh = useCallback(async () => {`);

replace(rack, 'import { runtimeAccountUsageClient } from "../../../utils/runtimeAccountUsageClient";',
  'import { pollVisibleUsageSnapshots, runtimeAccountUsageClient } from "../../../utils/runtimeAccountUsageClient";');
replace(rack, '// Synchronizes with the usage client (an external cache): read on show,\n  // and again whenever a usage card refreshes it.',
  '// Read on show, after a usage card refreshes the cache, and periodically while visible.');
replace(rack, '    const unsubscribe = client.subscribe(load);\n    return () => {\n      live = false;\n      unsubscribe();',
  '    const unsubscribe = client.subscribe(load);\n    const stopPolling = pollVisibleUsageSnapshots(load);\n    return () => {\n      live = false;\n      unsubscribe();\n      stopPolling();');

for (const [locale, remaining, reset] of [
  ["en", "{percent}% remaining", "{percent}% remaining · resets {reset}"],
  ["zh-cn", "剩余 {percent}%", "剩余 {percent}% · {reset}重置"],
  ["zh-tw", "剩餘 {percent}%", "剩餘 {percent}% · {reset}重設"],
  ["ja", "残り {percent}%", "残り {percent}% · リセット：{reset}"],
  ["ko", "{percent}% 남음", "{percent}% 남음 · {reset} 초기화"],
  ["es", "{percent} % restante", "{percent} % restante · se restablece {reset}"],
  ["pt-br", "{percent}% restante", "{percent}% restante · redefinição {reset}"],
  ["ru", "Осталось {percent}%", "Осталось {percent}% · сброс {reset}"],
]) {
  const path = "i18n/messages/" + locale + ".ts";
  for (const [from, to, value] of [
    ["machine.rack.percentUsed", "machine.rack.percentRemaining", remaining],
    ["machine.runtimeUsage.windowUsed", "machine.runtimeUsage.windowRemaining", reset],
  ]) {
    const source = files.get(path) ?? fs.readFileSync(root + path, "utf8");
    const anchor = source.split("\n").find((line) => line.startsWith('  "' + from + '":'));
    if (!anchor) throw new Error("Missing locale key " + from + " in " + locale);
    replace(path, anchor, anchor + '\n  "' + to + '": ' + JSON.stringify(value) + ",");
  }
}
for (const [path, source] of files) fs.writeFileSync(root + path, source);
console.log("Self-hosted web patch applied to " + files.size + " files.");
