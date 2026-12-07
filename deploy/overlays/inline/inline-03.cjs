// 自建服：动态（Activity）顶部加“按频道筛选”下拉框，并将频道筛选选择按服务器持久化到 localStorage。
const fs = require("node:fs");

function patchFile(path, fn) {
  let s = fs.readFileSync(path, "utf8").split("\r\n").join("\n");
  function replaceOnce(before, after) {
    const n = s.split(before).length - 1;
    if (n !== 1) throw new Error(`${path}: expected 1 match, got ${n}: ${before.slice(0, 80)}`);
    s = s.replace(before, () => after);
  }
  fn(replaceOnce);
  fs.writeFileSync(path, s);
}

// 1. Persist channelFilterId per server in inboxStore.ts
patchFile("packages/web/src/store/inboxStore.ts", (replaceOnce) => {
  replaceOnce(
    'import { inboxStateForActivityFilter, readActivityFilterChoice } from "./activityFilterPreference";',
    `import { inboxStateForActivityFilter, readActivityFilterChoice } from "./activityFilterPreference";
function readActivityChannelFilter(serverId: string | null | undefined): string | null {
  if (!serverId) return null;
  try { return localStorage.getItem("raft.activity.channelFilter." + serverId) || null; } catch { return null; }
}
function writeActivityChannelFilter(serverId: string | null | undefined, channelId: string | null): void {
  if (!serverId) return;
  try {
    const key = "raft.activity.channelFilter." + serverId;
    if (channelId) localStorage.setItem(key, channelId);
    else localStorage.removeItem(key);
  } catch {}
}`,
  );
  replaceOnce(
    "  setChannelFilterId: (channelFilterId) => {\n    if (get().channelFilterId === channelFilterId) return;",
    "  setChannelFilterId: (channelFilterId) => {\n    writeActivityChannelFilter(useServerStore.getState().current?.id, channelFilterId);\n    if (get().channelFilterId === channelFilterId) return;",
  );
  replaceOnce(
    "    ...inboxStateForActivityFilter(readActivityFilterChoice(useServerStore.getState().current?.id)),\n    channelFilterId: null,",
    "    ...inboxStateForActivityFilter(readActivityFilterChoice(useServerStore.getState().current?.id)),\n    channelFilterId: readActivityChannelFilter(useServerStore.getState().current?.id),",
  );
});

// 2. Add channel filter dropdown + restore saved preference on mount in ThreadsInbox.tsx
patchFile("packages/web/src/features/thread/ThreadsInbox.tsx", (replaceOnce) => {
  replaceOnce(
    'import { useServerStore } from "../../store/serverStore";',
    'import { useServerStore } from "../../store/serverStore";\nimport { useChannelStore } from "../../store/channelStore";',
  );
  replaceOnce(
    "  const channelFilterId = useInboxStore((s) => s.channelFilterId);",
    "  const channelFilterId = useInboxStore((s) => s.channelFilterId);\n" +
      "  const setChannelFilterId = useInboxStore((s) => s.setChannelFilterId);\n" +
      "  const filterChannels = useChannelStore((s) => s.channels);",
  );
  replaceOnce(
    "  const serverId = useServerStore((s) => s.current?.id ?? null);",
    `  const serverId = useServerStore((s) => s.current?.id ?? null);
  useEffect(() => {
    if (!serverId) return;
    try {
      const saved = localStorage.getItem("raft.activity.channelFilter." + serverId) || null;
      if (saved && channelFilterId === null) setChannelFilterId(saved);
    } catch {}
  }, [serverId]);`,
  );
  replaceOnce(
    "        </DropdownMenu>\n",
    `        </DropdownMenu>
        <select
          data-testid="inbox-channel-filter"
          aria-label="按频道筛选"
          value={channelFilterId ?? ""}
          onChange={(e) => setChannelFilterId(e.target.value || null)}
          className="h-8 max-w-44 min-w-0 truncate rounded-md border border-line-seam bg-layer-canvas px-2 text-sm"
        >
          <option value="">全部频道</option>
          {filterChannels
            .filter((c) => !c.archivedAt && c.type !== "dm" && c.type !== "thread")
            .map((c) => (
              <option key={c.id} value={c.id}>#{c.name}</option>
            ))}
        </select>
`,
  );
});

console.log("activity channel filter v3 (with persistence) applied");
