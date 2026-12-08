import { authorizeTaskAction, TASK_DESCRIPTION_MAX_LENGTH } from "@botiverse/raft-shared";
import { Button, Input } from "@botiverse/raft-ui";
import { useId, useRef, useState } from "react";
import { useServerPermissions } from "../../../hooks/useServerPermissions";
import { useTaskStore, type Task } from "../../../store/taskStore";
import { useStoredChannel } from "../../../store/useStoredChannel";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { canWriteTasksInChannel } from "../taskChannelWrite";
import { projectEditBase, readProjectFields, withProjectFields, type ProjectFields, type TaskProjectGroup } from "./taskProjectsModel";

export function useProjectEditBase(task: Task) {
  const { role } = useServerPermissions();
  const channel = useStoredChannel(task.channelId);
  const writable = !!channel && canWriteTasksInChannel(channel) && !isJointChannelReadOnly(channel) &&
    (channel.type === "dm" || !!channel.loungeAgentId || channel.joined === true);
  return projectEditBase(task, !!role && role !== "guest" && authorizeTaskAction({
    action: "amend", canReadChannel: true, canWriteChannel: writable, readOnlyReason: task.readOnlyReason,
  }));
}

export function TaskProjectEditor({ task, projects, onClose }: {
  task: Task; projects: ReadonlyMap<string, TaskProjectGroup>; onClose: (saved: boolean) => void;
}) {
  const current = useProjectEditBase(task);
  const amendTask = useTaskStore(s => s.amendTask);
  const [base, setBase] = useState(current);
  const existing = readProjectFields(task.description);
  const [draft, setDraft] = useState<ProjectFields>(() => ({
    project: existing.project, phase: existing.phase, goal: existing.goal,
  }));
  const [error, setError] = useState("");
  const [waitFor, setWaitFor] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const id = useId();
  const changed = !!current && !!base && (current.description !== base.description || current.revision < base.revision);
  const stale = changed || waitFor !== null;
  const canSave = !!current && !!base && !stale && !busy;

  async function save(value: ProjectFields | null) {
    if (!canSave || !current || sending.current) return;
    let description: string;
    try { description = withProjectFields(current.description, value); }
    catch (e) { setError((e as Error).message); return; }
    if (description === current.description) { onClose(false); return; }
    if (description.length > TASK_DESCRIPTION_MAX_LENGTH) { setError("任务描述已达到长度上限，无法保存归属。"); return; }
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await amendTask(task.id, description.trim() ? { description } : { clearDescription: true }, current.revision);
      onClose(true);
    } catch (e) {
      const response = (e as { response?: { status?: number; data?: { currentRevision?: number | null } } } | null)?.response;
      if (response?.status === 409 && response.data && "currentRevision" in response.data) {
        setWaitFor(response.data.currentRevision ?? current.revision + 1);
      } else {
        setError(response?.status === 403 ? "当前没有修改权限，归属未保存。" : "归属未保存，草稿仍在。请重试。");
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <form className="rtp-editor" aria-label="编辑任务归属" onSubmit={event => { event.preventDefault(); void save(draft); }}>
    <h3>{task.title}</h3>
    <p>保存到这条任务的描述。更换项目时，请核对阶段和目标；未确认的可留空。</p>
    {(existing.conflicts.size > 0 || stale) && <div role="status" className="rtp-record">
      <strong>{stale ? "任务已更新，请核对最新归属。" : "归属记录有冲突，请核对后填写。"}</strong>
      {existing.lines.length ? existing.lines.map((line, i) => <div key={i}>{line}</div>) : <div>当前没有项目记录</div>}
      {stale && <Button size="sm" variant="outline" type="button" disabled={!current || current.revision < (waitFor ?? base?.revision ?? 0)}
        onClick={() => { setBase(current); setWaitFor(null); setError(""); }}>已核对，保留草稿</Button>}
    </div>}
    <fieldset disabled={!current || busy}>
      <label htmlFor={`${id}-project`}>项目</label>
      <Input id={`${id}-project`} autoFocus required autoComplete="off" list={`${id}-projects`} value={draft.project}
        onChange={event => setDraft({ ...draft, project: event.target.value })} />
      <datalist id={`${id}-projects`}>{Array.from(projects.keys(), name => <option key={name} value={name} />)}</datalist>
      <label htmlFor={`${id}-phase`}>项目阶段</label>
      <Input id={`${id}-phase`} autoComplete="off" list={`${id}-phases`} value={draft.phase}
        onChange={event => setDraft({ ...draft, phase: event.target.value })} />
      <datalist id={`${id}-phases`}>{Array.from(projects.get(draft.project.trim())?.phases.keys() ?? []).filter(Boolean)
        .map(name => <option key={name} value={name} />)}</datalist>
      <label htmlFor={`${id}-goal`}>项目目标</label>
      <Input id={`${id}-goal`} autoComplete="off" value={draft.goal} onChange={event => setDraft({ ...draft, goal: event.target.value })} />
    </fieldset>
    {(!current || error) && <p role="alert">{current ? error : "目前无法修改此任务的归属。"}</p>}
    <div className="rtp-actions">
      <Button type="submit" size="sm" disabled={!canSave}>{busy ? "保存中…" : "保存归属"}</Button>
      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => onClose(false)}>取消</Button>
      {existing.lines.length > 0 && <Button type="button" size="sm" variant="ghost" disabled={!canSave}
        onClick={() => void save(null)}>移回未归类</Button>}
    </div>
  </form>;
}
