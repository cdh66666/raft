import { Button, Input } from "@botiverse/raft-ui";
import { ChevronRight, File, Folder } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState, useEffect } from "react";
import api from "../../../api/client";
import { fetchInlineAttachmentUrl } from "../../message/inlineAttachmentUrlCache";
import { CenterSourceLink } from "./CenterSourceLinks";
import { FormattedMessage } from "react-intl";
import { useAuthStore } from "../../../store/authStore";
import { useArtifactsEmbedOrigin } from "../../../store/artifactsEmbedOrigin";
import { useServerStore } from "../../../store/serverStore";
import { StatusBadge, TASK_STATUS_UI } from "../StatusBadge";
import { TaskProjectEditor, useProjectEditBase } from "./TaskProjectEditor";
import { resolveTimeRow } from "./taskTimeData";
import { awaitsOwnerAcceptance, groupProjectTasks, readProjectFields, withProjectFields, type ProjectRow, type TaskProjectItem } from "./taskProjectsModel";
import "./taskProjects.css";

export interface TaskProjectsViewProps {
  /** Pair each reader-visible task with its current native time projection. */
  items: readonly TaskProjectItem[];
  onOpenTask: (id: string) => void;
}
type RowActions = Pick<TaskProjectsViewProps, "onOpenTask"> & { onEdit: (id: string) => void };
const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
});

function TaskRow({ row, onOpenTask, onEdit, showGoal }: RowActions & { row: ProjectRow; showGoal: boolean }) {
  const { task, time, record } = row;
  const editable = useProjectEditBase(task);
  const due = time && resolveTimeRow(time).marks.find(mark => mark.kind === "due");
  return <li className="rtp-row">
    <div className="rtp-task">
      <Button type="button" size="sm" variant="ghost" className="rtp-title" onClick={() => onOpenTask(task.id)}>{task.title}</Button>
      <div className="rtp-facts">
        <StatusBadge size="sm" status={awaitsOwnerAcceptance(task)?"in_review":task.status}>{awaitsOwnerAcceptance(task)?"已交付 · 待验收":<FormattedMessage id={TASK_STATUS_UI[task.status].labelId}/>}</StatusBadge>
        <span>{time?.ownerLabel?.trim() ? `负责人 ${time.ownerLabel}` : "负责人未记录"}</span>
        <span>{due ? <>{due.label} <time dateTime={due.at}>{dateFormat.format(Date.parse(due.at))}</time></> : "交期未定"}</span>
        {record.conflicts.size > 0 && <span>归属记录待核对</span>}
        {(() => { const m = /<!-- raft-auto:(编号|关键词) -->/.exec(task.description ?? ""); return m ? <span>自动：{m[1]}</span> : null; })()}
      </div>
      {showGoal && record.goal && <p className="rtp-note">项目目标 · {record.goal}</p>}
    </div>
    {editable && <Button size="sm" variant="outline" type="button" aria-label={`${record.project ? "调整归属" : "归入项目"} · ${task.title}`}
      onClick={() => onEdit(task.id)}>{record.project ? "调整归属" : "归入项目"}</Button>}
  </li>;
}

function TaskRows({ rows, showGoal = false, onOpenTask, onEdit }: RowActions & { rows: readonly ProjectRow[]; showGoal?: boolean }) {
  const [page, setPage] = useState(0);
  const size = 4;
  const pages = Math.ceil(rows.length / size);
  const current = Math.max(0, Math.min(page, pages - 1));
  return <>
    <ul className="rtp-list">{rows.slice(current * size, (current + 1) * size).map(row =>
      <TaskRow key={row.task.id} row={row} onOpenTask={onOpenTask} onEdit={onEdit} showGoal={showGoal} />)}</ul>
    {pages > 1 && <div className="rtp-pages">
      <Button size="sm" type="button" variant="ghost" disabled={!current} onClick={() => setPage(current - 1)}>上一页</Button>
      <span aria-live="polite">{current + 1} / {pages}</span>
      <Button size="sm" type="button" variant="ghost" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>下一页</Button>
    </div>}
  </>;
}

const STUDENT_PROJECTS = [
  { name: "学生项目 · 太阳能风帽", href: "https://raft.donghao.diy/artifacts/2dqmctLEv76jDms2j4r9xd#hat" },
  { name: "学生项目 · 美甲定位台", href: "https://raft.donghao.diy/artifacts/2dqmctLEv76jDms2j4r9xd#nail" },
  { name: "学生项目 · 手机锁盒", href: "https://raft.donghao.diy/artifacts/2dqmctLEv76jDms2j4r9xd#phone" },
];

const PROJECT_CATALOG = new Map<number, string>([
  [1,"Raft 工作区"],[2,"Raft 工作区"],[4,"Raft 工作区"],[8,"Raft 工作区"],[19,"Raft 工作区"],[23,"Raft 工作区"],[24,"Raft 工作区"],[25,"Raft 工作区"],[26,"Raft 工作区"],[27,"Raft 工作区"],[29,"Raft 工作区"],[30,"Raft 工作区"],[33,"Raft 工作区"],[34,"Raft 工作区"],[35,"Raft 工作区"],[36,"Raft 工作区"],[37,"Raft 工作区"],[40,"Raft 工作区"],[41,"Raft 工作区"],[42,"Raft 工作区"],[43,"Raft 工作区"],[45,"Raft 工作区"],
  [7,"小鸭子机器人"],[20,"小鸭子机器人"],[21,"小鸭子机器人"],[22,"小鸭子机器人"],[28,"小鸭子机器人"],[38,"小鸭子机器人"],
  [12,"R7i 无人机"],[31,"R7i 无人机"],
  [9,"磁悬浮实验台"],[10,"磁悬浮实验台"],[11,"磁悬浮实验台"],
  [15,"工作室官网"],[13,"工作电脑与环境"],[14,"工作电脑与环境"],[16,"工作电脑与环境"],
  [5,"学生项目"],[17,"学生项目"],[18,"课程与教学"],[32,"课程与教学"],[39,"工作室管理"],
]);

const PROJECT_FILES: Record<string, { label: string; href: string }[]> = {
  "Raft 工作区": [{ label: "仓库 raft", href: "https://github.com/cdh66666/raft" }],
  "小鸭子机器人": [{ label: "仓库 xgoduck", href: "https://github.com/cdh66666/xgoduck" }],
  "R7i 无人机": [
    { label: "仓库 r7i-drone", href: "https://github.com/cdh66666/r7i-drone" },
    { label: "v4.1 机架", href: "/artifacts/pt_ffcf2cab-09fe-4423-95df-8641ae927182" },
    { label: "三块板电气复核", href: "/artifacts/pt_cf3a0c30-fc62-47c2-8f5b-363f0c8dae85" },
  ],
  "磁悬浮实验台": [{ label: "仓库 maglev-pad", href: "https://github.com/cdh66666/maglev-pad" }],
  "学生项目": STUDENT_PROJECTS.map(entry => ({ label: entry.name.replace(/^学生项目 · /, ""), href: entry.href })),
};

type ProjectFile = {
  key: string;
  label: string;
  href?: string;
  /** Embeddable address. The app's /artifacts page refuses frames, so this is never that page. */
  frame?: string;
  kind?: "image" | "frame" | "link";
  message?: { channelId: string; messageId: string; label: string };
};

const DRONE_BRIEF = {
  match: /无人机|R7i/i,
  status: "Y88 电调未单独烧固件（星猫已回执确认）；DroneBench 只做主控遥测、不提供电机点动。两台无桨电机已固定，仍未做转动验收。",
  next: "先按 #12 的烧录准备给 Y88 电调烧录固件，再逐通道点动验收；不要通过 DroneBench 试转。",
  groups: [
    { title: "电调｜烧录与断电排查", note: "固定台架的旧卡已答，不再显示；卡若已答或过期改链 #星猫diy:#12，不把历史状态当实时。",
      refs: [{ label: "星猫回执 · Y88 未单独烧过", messageId: "e8580892" }, { label: "#12 烧录准备与故障排查", messageId: "b73c7ed5" }, { label: "1127c 四路测点图", messageId: "fedc1f95" }, { label: "EFM8 正确方向", messageId: "641758cb" }, { label: "抖动/大电流", messageId: "b8314f4d" }] },
    { title: "主控｜固件与台架", note: "DroneBench 仅主控单独供电、设备连接其热点时可用；只读遥测，不提供电机点动。",
      refs: [{ label: "最新烧录/实测回执", messageId: "767b581c" }, { label: "DroneBench 能力说明", messageId: "b73c7ed5" }] },
    { title: "摄像头｜资料", note: "版号与焊盘匹配不等于实物带电验证，继续拔着。",
      refs: [{ label: "插座厂图/24 脚", messageId: "eba7c696" }, { label: "11-27 正式制造文件", messageId: "10cb78ea" }] },
    { title: "机架与电气｜Artifact", note: "不作实板通过依据。", artifacts: [
      { label: "v4.1 机架 / CAD 干涉", href: "/artifacts/pt_ffcf2cab-09fe-4423-95df-8641ae927182" },
      { label: "三块板电气复核", href: "/artifacts/pt_cf3a0c30-fc62-47c2-8f5b-363f0c8dae85" }] },
    { title: "原话来源", note: "只链可读来源；权限不足时留空，不拿邻项目消息填充。",
      refs: [{ label: "#12 来源消息", messageId: "99edcff3" }, { label: "星猫今天要点动的原话", messageId: "a590177b" }] },
  ],
};
function specialBrief(name?: string) {
  return name && DRONE_BRIEF.match.test(name) ? DRONE_BRIEF : null;
}

function projectBrief(rows: readonly ProjectRow[]) {
  const open = rows.filter(row => row.task.status !== "done" && row.task.status !== "closed");
  const active = open.some(row => /active|progress/i.test(row.task.status || ""));
  const review = !active && open.some(row => row.task.status === "in_review");
  const phase = open.length === 0 ? "已完成" : active ? "进行中" : review ? "待验收" : "待推进";
  const owner = open.map(row => row.time?.ownerLabel?.trim() || row.task.claimedByName || "").find(Boolean) || "未指派";
  const startMs = Math.min(...rows.map(row => Date.parse(row.task.createdAt)).filter(Number.isFinite));
  const lastMs = Math.max(...rows.map(row => Date.parse(row.task.completedAt || row.task.activityAt || row.task.lastActivityAt || row.task.updatedAt || row.task.createdAt)).filter(Number.isFinite));
  const fmt = (ms: number) => Number.isFinite(ms) ? new Date(ms).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : "";
  const days = Number.isFinite(startMs) && Number.isFinite(lastMs) ? Math.max(1, Math.ceil((lastMs - startMs) / 86_400_000)) : null;
  return { phase, owner, open: open.length, total: rows.length, last: fmt(lastMs), days };
}

/** Title-only. A mention in some other project's writeup must not pull its files in. */
const TITLE_PROJECTS: [RegExp, string][] = [
  [/碰碰车/u, "碰碰车"],
  [/辅助进食/u, "辅助进食"],
  [/外骨骼/u, "外骨骼"],
];
const AUTO_KEYWORDS: [RegExp, string][] = [
  [/R7i|无人机|电调|桨|DroneBench/i, "R7i 无人机"],
  [/小鸭子|起身|关节对中|关节/i, "小鸭子机器人"],
  [/磁悬浮|MagLev|R3 底座/i, "磁悬浮实验台"],
  [/中控台|任务图板|额度|动态页|Raft|项目入口|项目页|自动归入|交付清单|服务器|客户端|网页|任务栏|消息栏|发送不等|上传照片|上传慢|模型消耗/i, "Raft 工作区"],
  [/课程|讲义|游隼|小黄鸭|教学/i, "课程与教学"],
  [/官网|donghao\.diy|留言数据库/i, "工作室官网"],
  [/黑窗|共享盘|MCP|电脑环境|Windows/i, "工作电脑与环境"],
  [/学生项目|风帽|美甲|手机锁盒/i, "学生项目"],
];
/** Task numbers restart in every channel. This list is #星猫diy only, never a site-wide bucket. */
function catalogChannel(task: { channelName?: string | null }) {
  return (task.channelName ?? "").replace(/^#/u, "").trim() === "星猫diy";
}
function classify(task: ProjectRow["task"]): { name: string; source: string } | null {
  const title = task.title ?? "";
  const titled = TITLE_PROJECTS.find(([pattern]) => pattern.test(title));
  if (titled) return { name: titled[1], source: "关键词" };
  if (catalogChannel(task)) {
    const byNumber = PROJECT_CATALOG.get(task.taskNumber);
    if (byNumber) return { name: byNumber, source: "编号" };
  }
  const text = `${title} ${task.description ?? ""}`;
  if (/(举例|比如|参考|讨论|不是本项目|与本项目无关|另一个项目)/u.test(text)) return null;
  const hit = AUTO_KEYWORDS.find(([pattern]) => pattern.test(title) || (catalogChannel(task) && pattern.test(text)));
  return hit ? { name: hit[1], source: "关键词" } : null;
}

function sameOrigin(href: string) {
  try { return new URL(href, location.origin).origin === location.origin; }
  catch { return false; }
}

function imageName(value: string) {
  const path = value.split(/[?#]/)[0] ?? value;
  return /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(path);
}

function isImageAttachment(attachment: { filename?: string; mimeType?: string; contentType?: string }) {
  const mime = attachment.mimeType || attachment.contentType || "";
  return /^image\//i.test(mime) || imageName(attachment.filename || "");
}

/** Public pt_ artifacts frame only on the embed host. The app page sends X-Frame-Options: DENY. */
function artifactEmbedSrc(href: string, origin: string | null): string | null {
  if (!origin) return null;
  try {
    const id = new URL(href, location.origin).pathname.match(/\/artifacts\/(pt_[0-9a-z-]+)\/?$/i)?.[1];
    return id ? `${origin}/${id}` : null;
  } catch { return null; }
}

function presentFile(label: string, href: string, origin: string | null, forceImage = false): { kind: "image" | "frame" | "link"; frame?: string } {
  if (forceImage || imageName(label) || imageName(href)) return { kind: "image" };
  const frame = artifactEmbedSrc(href, origin) ?? (/\.pdf(?:$|[?#])/i.test(href) && sameOrigin(href) ? href : null);
  return frame ? { kind: "frame", frame } : { kind: "link" };
}

function dueAt(row: ProjectRow) {
  const due = row.time && resolveTimeRow(row.time).marks.find(mark => mark.kind === "due");
  const at = due ? Date.parse(due.at) : Number.NaN;
  return Number.isFinite(at) ? at : Number.POSITIVE_INFINITY;
}

type LoadedResource = { label: string; href: string; image?: boolean };

/** Read-only project brief: links already in task descriptions, attachments on their source messages, and recent human originals. */
async function loadProjectDetail(rows: readonly ProjectRow[]) {
  const resources = new Map<string, LoadedResource>();
  for (const row of rows) {
    const text = row.task.description ?? "";
    for (const match of text.matchAll(/https?:\/\/[^\s)"'<>\]]+|\/artifacts\/[A-Za-z0-9_-]+/gu)) {
      const href = match[0].replace(/[.,;:，。；：]+$/u, "");
      if (!resources.has(href)) resources.set(href, { href, label: /artifacts\//.test(href) ? "Artifact" : new URL(href, location.origin).host, image: imageName(href) });
    }
  }
  const sourceRows = rows.filter(row => row.task.sourceMessageId || row.task.hostMessageId || row.task.messageId).slice(0, 8);
  const messages: any[] = [];
  const images: { id: string; filename?: string }[] = [];
  const files: { id: string; filename?: string }[] = [];
  const seenAtt = new Set<string>();
  await Promise.all(sourceRows.map(async row => {
    const id = row.task.sourceMessageId || row.task.hostMessageId || row.task.messageId;
    if (!id) return;
    try {
      const { data } = await api.get(`/messages/context/${id}`, { params: id.length === 8 ? { channelId: row.task.channelId } : {} });
      const list = (Array.isArray(data?.messages) ? data.messages : []).filter((message: any) =>
        !message?.channelId || !row.task.channelId || message.channelId === row.task.channelId);
      messages.push(...list.filter((message: any) => message?.id));
      for (const message of list) for (const attachment of message?.attachments ?? []) {
        if (!attachment?.id || seenAtt.has(attachment.id)) continue;
        seenAtt.add(attachment.id);
        const entry = { id: attachment.id as string, filename: attachment.filename as string | undefined };
        if (isImageAttachment(attachment)) { if (images.length < 12) images.push(entry); }
        else if (files.length < 8) files.push(entry);
      }
    } catch { /* a source the viewer may not read is omitted */ }
  }));
  await Promise.all([
    ...images.map(async attachment => {
      const href = await fetchInlineAttachmentUrl(attachment.id).catch(() => null);
      if (href) resources.set(`att:${attachment.id}`, { href, label: attachment.filename || "图片", image: true });
    }),
    ...files.map(async attachment => {
      try {
        const { data: resolved } = await api.get(`/attachments/${attachment.id}/url`);
        if (resolved?.url) resources.set(resolved.url, { href: resolved.url, label: attachment.filename || "附件", image: imageName(attachment.filename || "") || imageName(resolved.url) });
      } catch { /* attachment without a readable URL is omitted */ }
    }),
  ]);
  const seen = new Set<string>();
  const originals = messages
    .filter(message => message.senderType === "user" && !message.retractedAt && !message.deletedAt)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .filter(message => !seen.has(message.id) && seen.add(message.id))
    .slice(0, 3)
    .map(message => ({
      channelId: message.channelId,
      messageId: message.id,
      label: `${message.senderName || "成员"} · ${new Date(message.createdAt).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`,
    }));
  return { resources: [...resources.values()], originals };
}

export function TaskProjectsView(props: TaskProjectsViewProps) {
  const user = useAuthStore(state => state.user?.id);
  const server = useServerStore(state => state.current?.id);
  // A route may reuse this component across sessions. Drop drafts, selection and search together.
  return <ProjectBrowser key={JSON.stringify([user, server])} {...props} />;
}

function ProjectBrowser({ items, onOpenTask }: TaskProjectsViewProps) {
  const id = useId();
  const embedOrigin = useArtifactsEmbedOrigin();
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  const mapped = useMemo(() => items.map(item => {
    const fields = readProjectFields(item.task.description);
    if (fields.project) return item;
    const auto = classify(item.task);
    if (!auto) return item;
    const base = withProjectFields(item.task.description ?? "", { project: auto.name, phase: fields.phase, goal: fields.goal });
    const description = `${base}
<!-- raft-auto:${auto.source} -->`;
    return { ...item, task: { ...item.task, description } };
  }), [items]);
  const all = useMemo(() => groupProjectTasks(mapped), [mapped]);
  const results = useMemo(() => query.trim() ? groupProjectTasks(mapped, query) : all, [all, mapped, query]);
  const project = selected === null ? undefined : all.projects.get(selected);
  const inFolder = selected !== null && (project != null || PROJECT_FILES[selected] != null);
  const folderName = inFolder ? selected : null;
  const phases = project && results.projects.get(project.name)?.phases;
  const editTask = editing === null ? undefined : items.find(item => item.task.id === editing)?.task;
  const projectRows = useMemo(() => project ? Array.from(project.phases.values()).flat() : [], [project]);
  const brief = useMemo(() => projectBrief(projectRows), [projectRows]);
  const [detail, setDetail] = useState<{ loading: boolean; resources: LoadedResource[]; originals: { channelId: string; messageId: string; label: string }[] }>({ loading: false, resources: [], originals: [] });
  const taskRows = useMemo(() => {
    const rows = phases ? Array.from(phases.values()).flat() : [];
    return [...rows].sort((a, b) => dueAt(a) - dueAt(b));
  }, [phases]);
  const nextDue = useMemo(() => {
    const at = Math.min(...projectRows.map(dueAt));
    return Number.isFinite(at) ? at : null;
  }, [projectRows]);
  const files = useMemo(() => {
    if (!folderName) return [] as ProjectFile[];
    const list: ProjectFile[] = [];
    const seen = new Set<string>();
    const pushHref = (label: string, href: string, image = false) => {
      if (!href || seen.has(href)) return;
      seen.add(href);
      list.push({ key: href, label, href, ...presentFile(label, href, embedOrigin, image) });
    };
    for (const item of PROJECT_FILES[folderName] ?? []) pushHref(item.label, item.href);
    const special = specialBrief(folderName);
    const channelId = projectRows[0]?.task.channelId ?? "";
    if (special) {
      for (const group of special.groups) {
        if ("refs" in group && group.refs) for (const ref of group.refs) {
          const key = `msg:${ref.messageId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          list.push({ key, label: ref.label, message: { channelId, messageId: ref.messageId, label: ref.label } });
        }
        if ("artifacts" in group && group.artifacts) for (const ref of group.artifacts) pushHref(ref.label, ref.href);
      }
    }
    for (const item of detail.resources) pushHref(item.label, item.href, !!item.image);
    for (const item of detail.originals) {
      const key = `msg:${item.messageId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ key, label: item.label, message: item });
    }
    const needle = query.trim().toLowerCase();
    return needle ? list.filter(file => file.label.toLowerCase().includes(needle)) : list;
  }, [folderName, projectRows, detail.resources, detail.originals, query, embedOrigin]);
  const cards = files.filter(file => !!file.href && (file.kind === "image" || file.kind === "frame"));
  const links = files.filter(file => !file.href || file.kind === "link" || !file.kind);
  useEffect(() => {
    if (!project) { setDetail({ loading: false, resources: [], originals: [] }); return; }
    let alive = true;
    setDetail(current => ({ ...current, loading: true }));
    void loadProjectDetail(projectRows).then(next => { if (alive) setDetail({ loading: false, ...next }); });
    return () => { alive = false; };
  }, [project?.name, projectRows]);
  useLayoutEffect(() => {
    if (focusHeading.current) { heading.current?.focus(); focusHeading.current = false; }
  }, [editing, selected]);
  function browse(name: string | null) {
    focusHeading.current = true;
    setSelected(name);
    setNotice("");
  }
  const actions: RowActions = { onOpenTask, onEdit: taskId => { setEditing(taskId); setNotice(""); } };
  const empty = <p className="rtp-note" role="status">{query.trim() ? "没有匹配的项目或任务。" : "当前范围内没有可见任务。"}</p>;

  return <section className="raft-task-projects" aria-label="任务项目" data-testid="task-projects-view">
    {editTask ? <TaskProjectEditor key={editTask.id} task={editTask} projects={all.projects} onClose={saved => {
      focusHeading.current = true;
      setEditing(null);
      setNotice(saved ? "已保存任务归属。" : "");
    }} /> : <>
      {inFolder && <Button type="button" size="sm" variant="ghost" className="rtp-back" onClick={() => browse(null)}>返回项目列表</Button>}
      <header className="rtp-header">
        <div><h3 ref={heading} tabIndex={-1}>{folderName ?? "项目"}</h3>
          {project?.goals.size === 1 && <p>项目目标 · {Array.from(project.goals)[0]}</p>}
        </div>
        {items.length > 0 && <Input type="search" id={`${id}-search`} aria-label={inFolder ? "搜索项目内的资料和任务" : "搜索可见项目和任务"}
          placeholder={inFolder ? "搜索资料或任务" : "搜索项目或任务"} autoComplete="off" value={query}
          onChange={event => setQuery(event.target.value)} />}
      </header>
      {notice && <p role="status" className="rtp-note">{notice}</p>}
      {inFolder ? <>
        {specialBrief(folderName ?? undefined) && <section className="rtp-status" aria-label="当前动作与卡点" data-testid="project-status">
          <p>{specialBrief(folderName ?? undefined)!.status}</p>
          <p><b>下一步</b>{specialBrief(folderName ?? undefined)!.next}</p>
        </section>}
        {project && <div className="rtp-brief" data-testid="project-brief">
          <span><b>卡在谁</b>{brief.owner}</span>
          <span><b>进度</b>{brief.open === 0 ? "全部完成" : `${brief.open} 项未完成 · 共 ${brief.total} 项`}</span>
          <span><b>最近交期</b>{nextDue ? <time dateTime={new Date(nextDue).toISOString()}>{dateFormat.format(nextDue)}</time> : "未定"}</span>
          {brief.days !== null && <span><b>时间</b>持续 {brief.days} 天 · 最后互动 {brief.last}</span>}
        </div>}
        <section className="rtp-panel" aria-label="资料" data-testid="project-files">
          <h4>资料</h4>
          {detail.loading && <p className="rtp-note">读取中…</p>}
          {files.length > 0 ? <>
            {cards.length > 0 && <div className="rtp-board" data-testid="project-file-preview">
              {cards.map(file => {
                return <article className={`rtp-card rtp-card-${file.kind}`} key={file.key}>
                  {file.kind === "image"
                    ? <a className="rtp-card-view" href={file.href} target="_blank" rel="noreferrer"><img src={file.href} alt={file.label} /></a>
                    : <iframe title={file.label} src={file.frame} loading="lazy" />}
                  <a className="rtp-card-name" href={file.href} target="_blank" rel="noreferrer">{file.label}</a>
                </article>;
              })}
            </div>}
            {links.length > 0 && <div className="rtp-files">
              {links.map(file => {
                const mark = <><File aria-hidden="true" /><span>{file.label}</span></>;
                if (file.message) return <div className="rtp-file" key={file.key}><File aria-hidden="true" /><CenterSourceLink item={file.message} /></div>;
                return <a className="rtp-file" key={file.key} href={file.href} target="_blank" rel="noreferrer">{mark}</a>;
              })}
            </div>}
          </> : !detail.loading && <p className="rtp-note">这个项目还没有资料。</p>}
        </section>
        {taskRows.length > 0 && <section className="rtp-group" aria-label="任务">
          <h4>任务 <span>{taskRows.length} 项</span></h4>
          <TaskRows key={query} rows={taskRows} showGoal={!!project && project.goals.size > 1} {...actions} />
        </section>}
      </> : <>
        {results.projects.size > 0 && <nav className="rtp-shelf" aria-label="浏览项目">
          {Array.from(results.projects.values(), group => {
            const shelfBrief = projectBrief(Array.from(group.phases.values()).flat());
            return <Button key={group.name} type="button" variant="outline" className="rtp-folder"
              onClick={() => browse(group.name)}>
              <Folder aria-hidden="true" /><span><strong>{group.name}</strong>
                <small>{shelfBrief.open === 0 ? "任务都完成了" : `${shelfBrief.open} 项未完成`} · {shelfBrief.owner}{shelfBrief.last ? ` · ${shelfBrief.last}` : ""}</small></span>
              <ChevronRight aria-hidden="true" />
            </Button>;
          })}
          {!results.projects.has("学生项目") && <Button type="button" variant="outline" className="rtp-folder"
            onClick={() => browse("学生项目")}>
            <Folder aria-hidden="true" /><span><strong>学生项目</strong>
              <small>三份方案，点开就能预览</small></span>
            <ChevronRight aria-hidden="true" />
          </Button>}
        </nav>}
        {results.unassigned.length > 0 && <section className="rtp-group" aria-label="未归类 / 其他">
          <h4>未归类 / 其他 <span>{results.unassigned.length} 项任务</span></h4>
          <TaskRows key={query} rows={results.unassigned} {...actions} />
        </section>}
        {!results.projects.size && !results.unassigned.length && empty}
      </>}
    </>}
  </section>;
}
