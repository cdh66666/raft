// Inline quota strips on agent avatars (v3). Replaces the standalone quota view; data stays runtime-account-usage.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const NEW_FILE="import { useEffect, useMemo, useSyncExternalStore } from \"react\";\nimport api from \"../../api/client\";\nimport { useAgentStore } from \"../../store/agentStore\";\nimport { useAuthStore } from \"../../store/authStore\";\nimport type { Agent } from \"../../store/agentStore\";\nimport { useMachineStore } from \"../../store/machineStore\";\nimport { useServerStore } from \"../../store/serverStore\";\n\n// Quota follows the agent's avatar on every surface. Two readings — the\n// 5-hour window and the week — each drawn as a thin strip above the avatar.\n// Strip length is what is LEFT (full = untouched, empty = 0%). A real 0%\n// keeps the empty track and says so in red; a window the Computer did not\n// return gets no track at all, never a made-up number.\n//\n// One snapshot per server+machine+provider feeds every avatar that needs it,\n// so a page with many agents sends one read, not one per face. The same\n// client capabilities the Computer page uses keep account ownership and\n// unsupported reasons in the answer.\n\nconst CAP = \"X-Raft-Client-Capabilities\";\nconst CAPV = \"runtime-usage-window-scope@2,runtime-usage-account-folders@1,runtime-usage-credits@1,runtime-usage-unsupported-reason@1\";\n\ntype Window = { label?: string; usedRatio?: number; status?: string; resetsAt?: string; scope?: { kind?: string; name?: string } };\ntype Account = { accountKey?: string; agentIds?: string[]; health?: string; unsupportedReason?: string; windows?: Window[] };\ntype Snapshot = { collectedAt?: string; accounts?: Account[] };\ntype Entry = { state: \"loading\" | \"ready\" | \"empty\" | \"error\"; snapshot: Snapshot | null; err?: string; at?: number; refreshing?: boolean };\nconst cache = new Map<string, Entry>();\nconst inflight = new Set<string>();\nconst listeners = new Set<() => void>();\nlet version = 0;\nconst emit = () => { version += 1; for (const listener of listeners) listener(); };\nconst subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };\nconst getVersion = () => version;\n// A different viewer never reads the previous viewer's cached readings; in-flight answers land under their own old key and are ignored.\nuseAuthStore.subscribe((state, previous) => {\n  if ((state.user?.id ?? \"\") === (previous.user?.id ?? \"\")) return;\n  cache.clear();\n  inflight.clear();\n  emit();\n});\n\nfunction providerOf(runtime: string | undefined): string {\n  if (/claude/i.test(runtime ?? \"\")) return \"claude\";\n  if (/codex/i.test(runtime ?? \"\")) return \"codex\";\n  if (/grok/i.test(runtime ?? \"\")) return \"grok\";\n  if (/antigravity/i.test(runtime ?? \"\")) return \"antigravity\";\n  if (/kimi/i.test(runtime ?? \"\")) return \"kimi\";\n  return \"\";\n}\n\nfunction remainingOf(window: Window): number | null {\n  if (window.status === \"limit_reached\") return 0;\n  if (typeof window.usedRatio !== \"number\") return null;\n  return Math.max(0, Math.min(100, Math.round((1 - window.usedRatio) * 100)));\n}\n\nfunction pickWindow(windows: Window[], kind: \"session\" | \"week\"): Window | null {\n  const matches = windows.filter((window) => {\n    const label = window.label ?? \"\";\n    return window.status !== \"parse_unavailable\" && (kind === \"session\" ? /session|5\\s*[-–]?\\s*h/i.test(label) : /week|7\\s*day/i.test(label));\n  });\n  if (matches.length === 0) return null;\n  return matches.reduce((tightest, window) => ((remainingOf(window) ?? 101) < (remainingOf(tightest) ?? 101) ? window : tightest));\n}\n\nfunction windowsForAgent(account: Account, agent: Agent): Window[] {\n  const all = (account.windows ?? []).filter((window) => window.label !== \"Current week (OAuth apps)\");\n  const model = String(agent.model ?? \"\").toLowerCase();\n  if (/antigravity/i.test(agent.runtime ?? \"\")) {\n    const group = /gemini/i.test(model) ? \"gemini models\" : /(?:claude|gpt)/i.test(model) ? \"claude and gpt models\" : \"\";\n    const scoped = group ? all.filter((window) => window.scope?.kind === \"models\" && (window.scope.name ?? \"\").toLowerCase() === group) : [];\n    return scoped.length > 0 ? scoped : all;\n  }\n  if (/claude/i.test(agent.runtime ?? \"\")) {\n    const accountWide = all.filter((window) => !window.scope || window.scope.kind === \"account\");\n    if (accountWide.length > 0) return accountWide;\n    const ownModel = all.filter((window) => window.scope?.kind === \"model\" && model.includes((window.scope.name ?? \"\").toLowerCase()));\n    if (ownModel.length > 0) return ownModel;\n  }\n  return all;\n}\n\nfunction reasonOf(entry: Entry | undefined, account: Account | undefined): string {\n  if (!entry || entry.state === \"loading\") return \"读取额度中…\";\n  if (entry.err) return entry.err;\n  if (!account) return \"未绑定额度账号\";\n  if (account.health === \"reauth_required\") return \"账号登录已失效，需重新登录\";\n  if (account.health === \"unsupported\") {\n    return account.unsupportedReason === \"quota_unavailable\" ? \"API Key，不报订阅额度\" : \"该账号不支持读取额度\";\n  }\n  return \"\";\n}\n\nasync function load(viewerId: string, serverId: string, machineId: string, provider: string, online: boolean) {\n  const key = `${viewerId}:${serverId}:${machineId}:${provider}`;\n  if (inflight.has(key)) return;\n  inflight.add(key);\n  if (!cache.has(key)) { cache.set(key, { state: \"loading\", snapshot: null }); emit(); }\n  const url = `/servers/${serverId}/machines/${machineId}/runtime-account-usage/${provider}`;\n  const headers = { [CAP]: CAPV };\n  try {\n    const { data } = await api.get<{ state?: string; snapshot?: Snapshot | null }>(url, { headers });\n    const snapshot = data?.snapshot ?? null;\n    const empty = !snapshot?.accounts?.length;\n    cache.set(key, { state: empty ? \"empty\" : \"ready\", snapshot, at: Date.now() });\n    emit();\n    if (online && (empty || data?.state === \"stale\")) {\n      const current = cache.get(key);\n      if (current?.refreshing) return;\n      cache.set(key, { state: current?.state ?? \"loading\", snapshot: current?.snapshot ?? null, err: current?.err, at: current?.at, refreshing: true });\n      emit();\n      try {\n        const reply = await api.post<{ state?: string; snapshot?: Snapshot | null }>(`${url}/refresh`, { reason: \"stale_or_missing\" }, { headers });\n        if (reply.data?.state === \"fresh\" && reply.data.snapshot?.accounts?.length) {\n          cache.set(key, { state: \"ready\", snapshot: reply.data.snapshot, at: Date.now() });\n        } else if (empty) {\n          cache.set(key, { state: \"error\", snapshot: null, err: \"额度查询未返回数据\", at: Date.now() });\n        }\n      } finally {\n        const latest = cache.get(key);\n        if (latest) cache.set(key, { ...latest, refreshing: false });\n        emit();\n      }\n    }\n  } catch (error) {\n    const status = (error as { response?: { status?: number } })?.response?.status;\n    cache.set(key, status === 401 || status === 403\n      ? { state: \"empty\", snapshot: null, at: Date.now() }\n      : { state: \"error\", snapshot: null, err: \"额度读取失败\", at: Date.now() });\n  } finally {\n    inflight.delete(key);\n    emit();\n  }\n}\n\nexport function useAgentQuota(agentId: string | undefined) {\n  const agent = useAgentStore((state) => state.agents.find((item) => item.id === agentId));\n  const viewerId = useAuthStore((state) => state.user?.id ?? \"\");\n  const serverId = useServerStore((state) => state.current?.id ?? null);\n  const online = useMachineStore((state) => state.machines.find((machine) => machine.id === agent?.machineId)?.status === \"online\");\n  const provider = providerOf(agent?.runtime);\n  useSyncExternalStore(subscribe, getVersion, getVersion);\n  useEffect(() => {\n    if (!viewerId || !serverId || !agent || !agent.machineId || !provider) return;\n    const sid: string = serverId, mid: string = agent.machineId;\n    const key = `${viewerId}:${sid}:${mid}:${provider}`;\n    if (!cache.has(key)) void load(viewerId, sid, mid, provider, online);\n  }, [viewerId, serverId, agent, provider, online]);\n  const entry = viewerId && serverId && agent && agent.machineId && provider ? cache.get(`${viewerId}:${serverId}:${agent.machineId}:${provider}`) : undefined;\n  return useMemo(() => {\n    if (!agent || !provider) return null;\n    if (!entry?.snapshot?.accounts?.length) return { agent, provider, account: null, session: null, week: null, shared: false, reason: reasonOf(entry, undefined) };\n    const accounts = entry.snapshot.accounts;\n    const hasFolders = accounts.some((account) => Array.isArray(account.agentIds));\n    const own = hasFolders ? accounts.find((account) => account.agentIds?.includes(agent.id)) : undefined;\n    const fallback = hasFolders\n      ? accounts.find((account) => account.agentIds === undefined)\n      : accounts.length === 1 ? accounts[0] : accounts.find((account) => account.agentIds === undefined);\n    const account = own ?? fallback;\n    if (!account) return { agent, provider, account: null, session: null, week: null, shared: false, reason: \"未绑定额度账号\" };\n    const windows = windowsForAgent(account, agent);\n    return {\n      agent,\n      provider,\n      account,\n      session: pickWindow(windows, \"session\"),\n      week: pickWindow(windows, \"week\"),\n      shared: (account.agentIds?.length ?? 0) > 1,\n      reason: reasonOf(entry, account),\n    };\n  }, [agent, entry, provider]);\n}\n\nconst colorOf = (remaining: number) => remaining <= 0 || remaining < 15\n  ? \"var(--status-danger, var(--destructive, #ef4444))\"\n  : remaining <= 35\n    ? \"var(--status-warning, #f59e0b)\"\n    : \"var(--status-success, #10b981)\";\n\nfunction resetOf(window: Window | null) {\n  const at = window?.resetsAt ? Date.parse(window.resetsAt) : NaN;\n  if (!Number.isFinite(at)) return \"\";\n  const minutes = Math.max(0, Math.ceil((at - Date.now()) / 60000));\n  if (minutes < 60) return `${minutes} 分钟后重置`;\n  const hours = Math.round(minutes / 60);\n  return hours < 48 ? `${hours} 小时后重置` : `${Math.round(hours / 24)} 天后重置`;\n}\n\nfunction titleOf(label: string, window: Window | null, shared: boolean) {\n  const remaining = window ? remainingOf(window) : null;\n  if (remaining === null) return `${label}：没有读数${shared ? \"（共享池）\" : \"\"}`;\n  return `${label}：剩余 ${remaining}%${remaining === 0 ? \" · 触限\" : \"\"}${resetOf(window) ? ` · ${resetOf(window)}` : \"\"}${shared ? \" · 共享池\" : \"\"}`;\n}\n\n/** Two strips for an avatar's top edge: 5-hour above, week below. Renders\n *  nothing when the account has no readable window, so a no-data face is not\n *  given an empty rail. */\nexport function AgentQuotaBadge({ agentId }: { agentId: string }) {\n  const quota = useAgentQuota(agentId);\n  if (!quota?.session && !quota?.week) return null;\n  return (\n    <span className=\"pointer-events-none flex w-full flex-col gap-px\" data-testid={`agent-quota-badge-${agentId}`}>\n      {([\"session\", \"week\"] as const).map((kind) => {\n        const window = quota[kind];\n        const remaining = window ? remainingOf(window) : null;\n        if (remaining === null) return null;\n        return (\n          <span key={kind} className=\"block h-[2.5px] w-full overflow-hidden rounded-full bg-white/75 shadow-[0_0_0_0.5px_rgba(0,0,0,0.45)]\" title={titleOf(kind === \"session\" ? \"5 小时\" : \"本周\", window, quota.shared)}>\n            <span className=\"block h-full rounded-full\" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />\n          </span>\n        );\n      })}\n    </span>\n  );\n}\n\n/** The Computer page's agent row: the same two readings with their names and\n *  values, plus one short reason when nothing is readable. */\nexport function AgentQuotaBars({ agent }: { agent: Agent }) {\n  const quota = useAgentQuota(agent.id);\n  if (!quota) return null;\n  const line = (label: string, window: Window | null) => {\n    const remaining = window ? remainingOf(window) : null;\n    return (\n      <span className=\"flex min-w-0 items-center gap-1.5\" title={titleOf(label, window, quota.shared)}>\n        <span className=\"w-[3.4rem] shrink-0 text-[11px] leading-none text-foreground-muted\">{label}</span>\n        {remaining === null ? (\n          <span className=\"w-16 shrink-0\" aria-hidden />\n        ) : (\n          <span className=\"h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-fill-muted\" aria-hidden>\n            <span className=\"block h-full rounded-full\" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />\n          </span>\n        )}\n        <span className=\"shrink-0 text-[11px] font-bold leading-none tabular-nums\" style={{ color: remaining === 0 ? \"var(--status-danger, var(--destructive, #ef4444))\" : remaining === null ? undefined : colorOf(remaining) }}>\n          {remaining === null ? \"—\" : `${remaining}%`}{remaining === 0 ? \" · 触限\" : \"\"}\n        </span>\n      </span>\n    );\n  };\n  if (!quota.session && !quota.week) {\n    return <div className=\"mt-1 text-[11px] leading-none text-foreground-muted\" data-testid={`agent-quota-${agent.id}`}>{quota.reason || \"没有额度数据\"}</div>;\n  }\n  return (\n    <div className=\"mt-1 flex flex-col gap-1\" data-testid={`agent-quota-${agent.id}`}>\n      <span className=\"flex flex-wrap items-center gap-x-2 gap-y-1\">\n        {line(\"5 小时\", quota.session)}\n        {quota.shared && <span className=\"rounded-full border border-line-hairline px-1.5 py-0.5 text-[10px] leading-none text-foreground-muted\">共享</span>}\n      </span>\n      {line(\"本周\", quota.week)}\n      {quota.reason && <span className=\"text-[11px] leading-none text-foreground-muted\">{quota.reason}</span>}\n    </div>\n  );\n}\n\n/** A compact one-line pair for dense lists (Members): `5h 17% · 周 24%` with\n *  tiny rails. Renders nothing when neither window is readable, so a dense\n *  list does not grow a line of reasons. */\nexport function AgentQuotaInline({ agent }: { agent: Agent }) {\n  const quota = useAgentQuota(agent.id);\n  if (!quota || (!quota.session && !quota.week)) return null;\n  const item = (label: string, window: Window | null) => {\n    const remaining = window ? remainingOf(window) : null;\n    if (remaining === null) return null;\n    return (\n      <span className=\"inline-flex items-center gap-1\" title={titleOf(label, window, quota.shared)}>\n        <span className=\"text-foreground-muted\">{label}</span>\n        <span className=\"h-1 w-10 overflow-hidden rounded-full bg-fill-muted\" aria-hidden>\n          <span className=\"block h-full rounded-full\" style={{ width: `${remaining}%`, backgroundColor: colorOf(remaining) }} />\n        </span>\n        <span className=\"font-bold tabular-nums\" style={{ color: colorOf(remaining) }}>{remaining}%</span>\n      </span>\n    );\n  };\n  const session = item(\"5h\", quota.session), week = item(\"周\", quota.week);\n  if (!session && !week) return null;\n  return (\n    <span className=\"mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] leading-none\" data-testid={`agent-quota-inline-${agent.id}`}>\n      {session}{week}{quota.shared && <span className=\"text-foreground-muted\">共享</span>}\n    </span>\n  );\n}\n";
fs.writeFileSync(path.join(ROOT,'components','machine','AgentQuotaBars.tsx'),NEW_FILE);
const EDITS=[
 [
  "components/ui/AvatarSlot.tsx",
  "import { useMediaQuery } from \"../../hooks/effectPrimitives\";",
  "import { useMediaQuery } from \"../../hooks/effectPrimitives\";\nimport { AgentQuotaBadge } from \"../machine/AgentQuotaBars\";"
 ],
 [
  "components/ui/AvatarSlot.tsx",
  "  /** Additional classes — appended to the outer container. Useful for",
  "  /** The agent this face belongs to: when set, two quota strips (5-hour, week) sit on its top edge. */\n  agentId?: string;\n  /** Additional classes — appended to the outer container. Useful for"
 ],
 [
  "components/ui/AvatarSlot.tsx",
  "  children,\n  className = \"\",\n}: AvatarSlotProps & { size: AvatarSize }) {",
  "  children,\n  className = \"\",\n  agentId,\n}: AvatarSlotProps & { size: AvatarSize }) {"
 ],
 [
  "components/ui/AvatarSlot.tsx",
  "  return (\n    <Avatar\n      size={size}",
  "  const avatar = (\n    <Avatar\n      size={size}"
 ],
 [
  "components/ui/AvatarSlot.tsx",
  "      {corner}\n    </Avatar>\n  );\n}",
  "      {corner}\n    </Avatar>\n  );\n  if (!agentId) return avatar;\n  return (\n    <span className=\"relative inline-flex shrink-0\" data-agent-quota-avatar={agentId}>\n      <span className=\"pointer-events-none absolute inset-x-[1px] top-0 z-raised\"><AgentQuotaBadge agentId={agentId} /></span>\n      {avatar}\n    </span>\n  );\n}"
 ],
 [
  "components/machine/MachineAgentRow.tsx",
  "import { useIntl } from \"react-intl\";",
  "import { useIntl } from \"react-intl\";\nimport { AgentQuotaBars } from \"./AgentQuotaBars\";"
 ],
 [
  "components/machine/MachineAgentRow.tsx",
  "  if (selectionMode) {",
  "  const subtitleWithQuota = <>{subtitle}<AgentQuotaBars agent={agent} /></>;\n  if (selectionMode) {"
 ],
 [
  "components/machine/MachineAgentRow.tsx",
  "<ListRowMeta>{subtitle}</ListRowMeta>",
  "<ListRowMeta>{subtitleWithQuota}</ListRowMeta>"
 ],
 [
  "components/machine/MachineAgentRow.tsx",
  "      subtitle={subtitle}",
  "      subtitle={subtitleWithQuota}"
 ],
 [
  "components/message/MessageItem.tsx",
  "              <AvatarSlot\n                context=\"message-row\"\n                type=\"agent\"\n                agentAvatarUrl={agentAvatarUrl}",
  "              <AvatarSlot\n                context=\"message-row\"\n                type=\"agent\"\n                agentId={senderId}\n                agentAvatarUrl={agentAvatarUrl}"
 ],
 [
  "components/member/CreatedAgentRow.tsx",
  "        <AvatarSlot\n          context=\"list-row\"\n          type=\"agent\"\n          agentAvatarUrl={createdAgent.avatarUrl}",
  "        <AvatarSlot\n          context=\"list-row\"\n          type=\"agent\"\n          agentId={agentId}\n          agentAvatarUrl={createdAgent.avatarUrl}"
 ],
 [
  "components/task/TaskAssignee.tsx",
  "    <AvatarSlot\n      context=\"compact-list\"\n      type=\"agent\"\n      agentAvatarUrl={identity?.avatarUrl ?? null}",
  "    <AvatarSlot\n      context=\"compact-list\"\n      type=\"agent\"\n      agentId={task.claimedById}\n      agentAvatarUrl={identity?.avatarUrl ?? null}"
 ],
 [
  "components/machine/rack/AgentRackSlot.tsx",
  "        <AvatarSlot\n          context=\"compact-row\"\n          type=\"agent\"\n          agentAvatarUrl={agent.avatarUrl}",
  "        <AvatarSlot\n          context=\"compact-row\"\n          type=\"agent\"\n          agentId={agent.id}\n          agentAvatarUrl={agent.avatarUrl}"
 ],
 [
  "components/layout/WorkingNowSummary.tsx",
  "        <AvatarSlot key={item.agentId} context=\"face-stack\" type=\"agent\" agentAvatarUrl={item.agentAvatarUrl} />",
  "        <AvatarSlot key={item.agentId} context=\"face-stack\" type=\"agent\" agentId={item.agentId} agentAvatarUrl={item.agentAvatarUrl} />"
 ],
 [
  "features/members/MemberEntryParts.tsx",
  "    <AvatarSlot\n      context={context}\n      type=\"agent\"\n      agentAvatarUrl={entry.agent.avatarUrl}",
  "    <AvatarSlot\n      context={context}\n      type=\"agent\"\n      agentId={entry.agent.id}\n      agentAvatarUrl={entry.agent.avatarUrl}"
 ],
 [
  "features/members/MemberTile.tsx",
  "import { MemberEntryAppTag, MemberEntryAvatar } from \"./MemberEntryParts\";",
  "import { MemberEntryAppTag, MemberEntryAvatar } from \"./MemberEntryParts\";\nimport { AgentQuotaInline } from \"../../components/machine/AgentQuotaBars\";"
 ],
 [
  "features/members/MemberTile.tsx",
  "          {agent && description ? <span id={`${id}-desc`} className=\"sr-only\">{description}</span> : null}",
  "          {agent ? <AgentQuotaInline agent={agent} /> : null}\n          {agent && description ? <span id={`${id}-desc`} className=\"sr-only\">{description}</span> : null}"
 ],
 [
  "features/members/MembersAgentList.tsx",
  "import { MemberEntryAppTag, MemberEntryAvatar, MemberEntryRoleWord } from \"./MemberEntryParts\";",
  "import { MemberEntryAppTag, MemberEntryAvatar, MemberEntryRoleWord } from \"./MemberEntryParts\";\nimport { AgentQuotaInline } from \"../../components/machine/AgentQuotaBars\";"
 ],
 [
  "features/members/MembersAgentList.tsx",
  "        {agent.description ? (\n          <ListRowSubtitle id={`${id}-desc`} title={agent.description} data-testid=\"member-entry-description\">\n            {agent.description}\n          </ListRowSubtitle>\n        ) : null}",
  "        {agent.description ? (\n          <ListRowSubtitle id={`${id}-desc`} title={agent.description} data-testid=\"member-entry-description\">\n            {agent.description}\n          </ListRowSubtitle>\n        ) : null}\n        <AgentQuotaInline agent={agent} />"
 ],
 [
  "agentQuotaView.ts",
  "if(W.__aqv)return;W.__aqv=1;",
  "if(W.__aqv)return;W.__aqv=1;return;"
 ],
 [
  "features/members/MemberPhoneRow.tsx",
  "import { MemberEntryAppTag, MemberEntryAvatar, MemberEntryRoleWord } from \"./MemberEntryParts\";",
  "import { MemberEntryAppTag, MemberEntryAvatar, MemberEntryRoleWord } from \"./MemberEntryParts\";\nimport { AgentQuotaInline } from \"../../components/machine/AgentQuotaBars\";"
 ],
 [
  "features/members/MemberPhoneRow.tsx",
  "          ) : canEdit ? (\n            // No second line: an empty one all the same, so the row is two lines tall and the\n            // corner tag sits above Edit agent, never over it.\n            <SidebarItemSubtitle aria-hidden className={`block h-lh ${AGENT_MODEL_LINE}`} data-testid=\"member-row-edit-spacer\" />\n          ) : null}\n        </SidebarItemContent>",
  "          ) : canEdit ? (\n            // No second line: an empty one all the same, so the row is two lines tall and the\n            // corner tag sits above Edit agent, never over it.\n            <SidebarItemSubtitle aria-hidden className={`block h-lh ${AGENT_MODEL_LINE}`} data-testid=\"member-row-edit-spacer\" />\n          ) : null}\n          {agent ? <AgentQuotaInline agent={agent} /> : null}\n        </SidebarItemContent>"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(s.includes(b))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous in '+rel+': '+a.slice(0,70));
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('inline quota strips applied');
