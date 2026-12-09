import { Button, Input } from "@botiverse/raft-ui";
import { useId, useRef, useState } from "react";
import {
  deadlineLocalInput, displayLocalDeadline, parseDeadlineLocalInput, resolveTaskDeadline,
} from "./taskDeadlineModel.ts";
import type { DeadlineOverride, TaskDeadlineFacts } from "./taskDeadlineModel.ts";
import { getDeadlineEditBase, planDeadlineWrite } from "./taskDeadlineWrite.ts";
import type { DeadlineEditBase, DeadlineTaskPatch, DeadlineTaskSnapshot } from "./taskDeadlineWrite.ts";

const sourceText = { human: "人工设置", commitment: "明确承诺", suggested: "系统建议", unset: "未定" } as const;
const statusText = { overdue: "已逾期", near: "即将到期", normal: "", none: "" } as const;

export interface TaskDeadlineProps extends Omit<TaskDeadlineFacts, "description" | "status"> {
  task: DeadlineTaskSnapshot;
  /** Pass the existing native amend authority for this task's channel; default false. */
  canAmend?: boolean;
  /** The real store action must pass this revision to the original endpoint. */
  amendTask?: (taskId: string, patch: DeadlineTaskPatch, expectedRevision: number) => Promise<void>;
  /** Read-only summary safe inside a larger card/selection button. */
  compact?: boolean;
}

interface EditState { base: DeadlineEditBase; value: string; error: string; staleRevision?: number }

function revisionFromConflict(error: unknown): number | null {
  const response = (error as { response?: { status?: number; data?: { currentRevision?: unknown } } } | null)?.response;
  const revision = response?.data?.currentRevision;
  return response?.status === 409 && typeof revision === "number" && Number.isSafeInteger(revision) ? revision : null;
}

/** Place beside the stage strip; use compact inside task selectors, full on the selected task. */
export function TaskDeadline({ task, canAmend = false, amendTask, compact = false, ...facts }: TaskDeadlineProps) {
  const deadline = resolveTaskDeadline({ ...facts, status: task.status, description: task.description });
  const inputId = useId();
  const [edits, setEdits] = useState<Record<string, EditState | undefined>>({});
  const [savingTask, setSavingTask] = useState<string | null>(null);
  const inFlight = useRef(false);
  const edit = edits[task.id];
  const editable = !compact && Boolean(amendTask) && getDeadlineEditBase(task, canAmend);
  const pending = savingTask === task.id;
  const update = (state: EditState | undefined) => setEdits((old) => ({ ...old, [task.id]: state }));
  const reviewLatest = () => {
    const nextBase = getDeadlineEditBase(task, canAmend);
    if (edit && nextBase && nextBase.revision >= (edit.staleRevision ?? 0)) {
      update({ base: nextBase, value: edit.value, error: "已读取最新任务，草稿仍在。确认后再保存。" });
    }
  };

  async function save(value?: DeadlineOverride) {
    if (!edit || !amendTask || inFlight.current || edit.staleRevision !== undefined) return;
    let plan: ReturnType<typeof planDeadlineWrite>;
    try { plan = planDeadlineWrite(task, canAmend, edit.base, value); }
    catch { update({ ...edit, error: "交期格式不正确。" }); return; }
    if (plan.kind === "unchanged") { update(undefined); return; }
    if (plan.kind !== "write") {
      const error = plan.kind === "conflict" ? "任务描述已更新，未保存。请核对最新任务后再试。"
        : plan.kind === "tooLong" ? "描述达到长度上限，交期未保存。" : "没有权限或任务详情未加载，交期未保存。";
      update({ ...edit, error, ...(plan.kind === "conflict" ? { staleRevision: task.revision ?? edit.base.revision } : {}) });
      return;
    }
    inFlight.current = true;
    setSavingTask(task.id);
    try {
      await amendTask(plan.taskId, plan.patch, plan.expectedRevision);
      update(undefined);
    } catch (error) {
      const revision = revisionFromConflict(error);
      update({ ...edit, error: revision === null ? "未保存。草稿已保留，请重试。" : "服务器上任务已变化，未保存。请核对最新版再试。",
        ...(revision === null ? {} : { staleRevision: revision }) });
    } finally {
      inFlight.current = false;
      setSavingTask(null);
    }
  }

  const origin = deadline.source === "human" && !deadline.dueAt ? "人工设为不设期限" : sourceText[deadline.source];
  const health = deadline.urgency === "overdue" && deadline.source === "suggested" ? "建议时间已过" : statusText[deadline.urgency];
  const main = (
    <span className="inline-flex min-w-0 flex-wrap items-baseline gap-x-1.5" data-testid="task-deadline-summary">
      <span className="font-medium text-foreground">{deadline.dueAt ? "交期" : "交期待定"}</span>
      {deadline.dueAt && <time dateTime={deadline.dueAt} title={deadline.evidence?.quote}>{displayLocalDeadline(deadline.dueAt)}</time>}
      {deadline.source !== "unset" && <span className="text-foreground-hint">{origin}</span>}
      {(health || deadline.atRisk) && <span className="font-medium text-foreground">{[health, deadline.atRisk ? "预计误期" : ""].filter(Boolean).join(" · ")}</span>}
    </span>
  );
  if (compact) return main;

  const refreshReady = Boolean(edit && edit.staleRevision !== undefined && editable && editable.revision >= edit.staleRevision);
  const canSubmit = Boolean(editable && !inFlight.current && edit?.staleRevision === undefined);
  return (
    <section className="min-w-0 space-y-1.5 text-sm text-foreground" aria-label="任务交期">
      <div className="flex flex-wrap items-center gap-2">
        {main}
        {editable && !edit && <Button size="sm" variant="ghost" type="button" onClick={() => update({ base: editable, value: deadlineLocalInput(deadline.dueAt), error: "" })}>{"改交期"}</Button>}
      </div>
      {deadline.forecastAt && <p className="text-foreground-hint">{"预计完成："}<time dateTime={deadline.forecastAt}>{displayLocalDeadline(deadline.forecastAt)}</time></p>}
      {deadline.cardExpiresAt && <p className="text-foreground-hint">{"拍板卡过期："}<time dateTime={deadline.cardExpiresAt}>{displayLocalDeadline(deadline.cardExpiresAt)}</time></p>}
      {edit && <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        if (!edit.value) { void save({ dueAt: null }); return; }
        const dueAt = parseDeadlineLocalInput(edit.value);
        if (!dueAt) { update({ ...edit, error: "日期无效或在重复时段，请选另一个时间。" }); return; }
        void save({ dueAt });
      }}>
        <label htmlFor={inputId} className="block text-foreground-hint">{"按当前设备时区填写，留空保存为不设期限。"}</label>
        <Input id={inputId} type="datetime-local" value={edit.value} disabled={pending} onChange={(event) => {
          update({ ...edit, value: event.target.value, error: edit.staleRevision !== undefined ? edit.error : "" });
        }} />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" type="submit" disabled={!canSubmit}>{pending ? "保存中…" : "保存"}</Button>
          <Button size="sm" type="button" variant="ghost" disabled={pending} onClick={() => update(undefined)}>{"取消"}</Button>
          {deadline.manual && <Button size="sm" type="button" variant="ghost" disabled={!canSubmit} onClick={() => void save()}>{"恢复自动"}</Button>}
          {refreshReady && <Button size="sm" type="button" variant="ghost" disabled={pending} onClick={reviewLatest}>{"以最新任务为基础"}</Button>}
        </div>
        {(!editable || edit.error) && <p role="alert">{edit.error || "目前不可修改此任务，草稿尚未写入。"}</p>}
        {edit.staleRevision !== undefined && !refreshReady && <p>{"等待任务刷新后再保存；请勿用旧描述覆盖新版。"}</p>}
      </form>}
    </section>
  );
}
