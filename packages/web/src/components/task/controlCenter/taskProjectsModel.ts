import type { Task } from "../../../store/taskStore";
import type { TaskTimeRow } from "./taskTimeData";

export interface TaskProjectItem { task: Task; time: TaskTimeRow }
export interface ProjectFields { project: string; phase: string; goal: string }
const labels = { project: "项目", phase: "项目阶段", goal: "项目目标" } as const;
const fields = Object.keys(labels) as (keyof ProjectFields)[];
const unknown = /^(?:待归项目|阶段待确认|待确认|未知|未定|待定|未分配|无|TBD|N\/A|[-—…]+|\.{2,})$/iu;

/** Only standalone, top-level records count. Preserve every other line verbatim on write. */
function scan(description: string) {
  const records: { field: keyof ProjectFields; value: string; line: string }[] = [];
  const body: string[] = [];
  let fence = "";
  let comment = false;
  for (const [line] of description.matchAll(/[^\r\n]*(?:\r\n|\r|\n|$)/gu)) {
    const text = line.replace(/[\r\n]+$/u, "");
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(text);
    if (fence) {
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = "";
    } else if (comment || text.includes("<!--")) {
      comment = text.lastIndexOf("<!--") > text.lastIndexOf("-->") || (comment && !text.includes("-->"));
    } else if (marker) {
      fence = marker[1];
    } else {
      const match = /^(项目|项目阶段|项目目标)[：:](.*)$/u.exec(text);
      if (match) {
        const field = fields.find(key => labels[key] === match[1])!;
        records.push({ field, value: match[2].trim(), line: text });
        continue;
      }
    }
    body.push(line);
  }
  return { records, body: body.join("") };
}

export function readProjectFields(description?: string | null) {
  const { records } = scan(description ?? "");
  const values: ProjectFields = { project: "", phase: "", goal: "" };
  const conflicts = new Set<keyof ProjectFields>();
  for (const field of fields) {
    const entries = new Set(records.filter(record => record.field === field).map(record => record.value));
    if (entries.size > 1) conflicts.add(field);
    else values[field] = entries.values().next().value ?? "";
  }
  if (unknown.test(values.project)) values.project = "";
  if (unknown.test(values.phase)) values.phase = "";
  return { ...values, conflicts, lines: records.map(record => record.line) };
}

/** null is an explicit unclassification. Moving to a project is a whole, reviewed record. */
export function withProjectFields(description: string, draft: ProjectFields | null): string {
  const current = readProjectFields(description);
  const next = draft && { project: draft.project.trim(), phase: draft.phase.trim(), goal: draft.goal.trim() };
  if (next) {
    if (!next.project || unknown.test(next.project)) throw new Error("请填写已确认的项目名称。");
    if (unknown.test(next.phase)) throw new Error("阶段待确认时请留空。");
    if (fields.some(field => /[\r\n\p{Zl}\p{Zp}]/u.test(next[field]) || next[field].includes("<!--"))) {
      throw new Error("请使用单行纯文本填写项目记录。");
    }
    if (!current.conflicts.size && fields.every(field => current[field] === next[field])) return description;
  }
  const { body } = scan(description);
  if (!next) return body;
  const eol = /\r\n|\n|\r/u.exec(description)?.[0] ?? "\n";
  const record = fields.filter(field => next[field]).map(field => `${labels[field]}：${next[field]}`).join(eol);
  return body ? `${record}${eol}${body}` : record;
}

export interface ProjectRow { task: Task; time: TaskTimeRow | null; record: ReturnType<typeof readProjectFields> }
export interface TaskProjectGroup {
  name: string;
  phases: Map<string, ProjectRow[]>; // An empty key is the visible, unconfirmed phase.
  goals: Set<string>;
  count: number;
}

/** All indexes, including the search results, are derived solely from the caller's visible items. */
export function groupProjectTasks(items: readonly TaskProjectItem[], search = "") {
  const needle = search.trim().toLowerCase();
  const projects = new Map<string, TaskProjectGroup>();
  const unassigned: ProjectRow[] = [];
  for (const item of items) {
    const { task } = item;
    const time = item.time.id === task.id ? item.time : null;
    const record = readProjectFields(task.description);
    const searchable = [record.project, record.phase, record.goal, task.title, `#${task.taskNumber}`, time?.ownerLabel];
    if (needle && !searchable.some(value => value?.toLowerCase().includes(needle))) continue;
    const row = { task, time, record };
    if (!record.project) { unassigned.push(row); continue; }
    let project = projects.get(record.project);
    if (!project) {
      project = { name: record.project, phases: new Map(), goals: new Set(), count: 0 };
      projects.set(record.project, project);
    }
    if (record.goal) project.goals.add(record.goal);
    const phase = project.phases.get(record.phase);
    if (phase) phase.push(row);
    else project.phases.set(record.phase, [row]);
    project.count++;
  }
  return { projects, unassigned };
}

export function projectEditBase(task: Task, permitted: boolean) {
  if (!permitted || task.isLegacy || task.source === "message" || task.readOnlyReason ||
      typeof task.revision !== "number" || !Number.isSafeInteger(task.revision) || task.revision < 0 ||
      (task.description == null && task.hasDescription === true) ||
      (task.description === undefined && task.hasDescription !== false)) return null;
  return { id: task.id, description: task.description ?? "", revision: task.revision };
}

/** The lifecycle and an explicit handoff for human acceptance are different facts. */
export function awaitsOwnerAcceptance(task:Task):boolean {
  if(task.status==='done'||task.status==='closed')return false;
  const prose=scan(task.description??'').body;
  return prose.split(String.fromCharCode(10)).some(line=>/^\s*(?:已(?:交付|上线|发布|完成独立复验)|实现与测试已交付)[，,、；;\s]*(?:仍)?(?:待|等待)[^。！？；;,]{0,20}(?:验收|确认结单)/u.test(line));
}
