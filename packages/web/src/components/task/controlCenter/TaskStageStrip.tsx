import { useMemo } from "react";

export type TaskStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "closed";
export type StageKey = "clarify" | "plan" | "build" | "verify" | "deliver";
export type StageReportState = "done" | "active" | "todo";
export type StageVisualState = "done" | "active" | "pending" | "unconfirmed" | "closed";
export type StageEvidenceKind = "message" | "artifact" | "test" | "decision" | "task_fact";

export interface StageEvidence {
  kind: StageEvidenceKind;
  /** Message / artifact / test / decision / report id, when there is one. */
  id?: string;
  /** Original sentence or short label, kept verbatim. */
  label?: string;
  at?: string;
  /** Only a decision the person actually accepted may prove a stage. */
  accepted?: boolean;
}

export interface TaskStageReport {
  stage: StageKey;
  state: StageReportState;
  evidence?: StageEvidence;
  /** Optional source note, e.g. "原理图、布局图已完成；四线圈待带载实测". */
  note?: string;
}

export interface TaskStageOwner {
  name: string;
  availability?: "active" | "busy" | "offline" | "error";
}

export interface TaskStageFacts {
  id: string;
  title: string;
  status: TaskStatus;
  hardware?: boolean;
  completedAt?: string | null;
  closedAt?: string | null;
}

export interface DerivedStage {
  key: StageKey;
  label: string;
  shortLabel: string;
  state: StageVisualState;
  note?: string;
  evidence?: StageEvidence;
}

export interface TaskStageStripProps {
  task: TaskStageFacts;
  /** Only progress/decisions already verified to belong to this task. */
  reports?: readonly TaskStageReport[];
  owner?: TaskStageOwner;
  /** e.g. "等星猫验收" or "等供应商报价". */
  blocker?: string;
  variant?: "compact" | "detail";
  onSelectStage?: (stage: StageKey) => void;
  className?: string;
}

/** A raw progress input. Only explicit fields are used; nothing is inferred from text. */
export type TaskProgressInput =
  | {
      kind: "stage_report";
      id: string;
      at?: string;
      stage: StageKey;
      state: "done" | "active";
      text?: string;
      evidence?: StageEvidence;
      note?: string;
    }
  | {
      kind: "milestone";
      id: string;
      at?: string;
      stage?: StageKey;
      completed: boolean;
      text: string;
      evidence?: StageEvidence;
      note?: string;
    }
  | {
      kind: "task_fact";
      id: string;
      at?: string;
      taskStatus: TaskStatus;
      text?: string;
    };

const STAGES: ReadonlyArray<{ key: StageKey; label: string; shortLabel: string }> = [
  { key: "clarify", label: "待明确", shortLabel: "明确" },
  { key: "plan", label: "方案/设计", shortLabel: "方案" },
  { key: "build", label: "执行", shortLabel: "执行" },
  { key: "verify", label: "验证", shortLabel: "验证" },
  { key: "deliver", label: "待验收/已交付", shortLabel: "交付" },
];

const STATE_LABEL: Record<StageVisualState, string> = {
  done: "已完成",
  active: "进行中",
  pending: "未开始",
  unconfirmed: "阶段待确认",
  closed: "已关闭",
};

/**
 * Convert explicit reports/milestones/native facts into stage inputs.
 * - A milestone without an explicit `stage` is dropped; its text is never
 *   mined for keywords (so "布局已完成" cannot silently mean the build stage).
 * - The report id and original sentence are preserved on the evidence.
 * - `task_fact` only supplies what the native status proves: done → deliver
 *   done, in_review → verify active. It does not fill earlier stages.
 */
export function taskProgressToStageInputs(inputs: readonly TaskProgressInput[]): TaskStageReport[] {
  const out: TaskStageReport[] = [];
  for (const input of inputs) {
    if (input.kind === "stage_report") {
      out.push({
        stage: input.stage,
        state: input.state,
        evidence: {
          ...(input.evidence ?? { kind: "message" }),
          id: input.id,
          label: input.text ?? input.evidence?.label,
          at: input.at ?? input.evidence?.at,
        },
        note: input.note,
      });
    } else if (input.kind === "milestone") {
      if (!input.stage) continue; // no explicit stage: do not guess
      out.push({
        stage: input.stage,
        state: input.completed ? "done" : "todo",
        evidence: {
          kind: input.evidence?.kind ?? "message",
          id: input.id,
          label: input.text,
          at: input.at ?? input.evidence?.at,
          accepted: input.evidence?.accepted,
        },
        note: input.note ?? (input.completed ? undefined : `待做：${input.text}`),
      });
    } else if (input.kind === "task_fact") {
      if (input.taskStatus === "done") {
        out.push({
          stage: "deliver",
          state: "done",
          evidence: { kind: "task_fact", id: input.id, label: input.text ?? "任务状态：已完成", at: input.at },
          note: "由任务状态确认",
        });
      } else if (input.taskStatus === "in_review") {
        out.push({
          stage: "verify",
          state: "active",
          evidence: { kind: "task_fact", id: input.id, label: input.text ?? "任务状态：待验证", at: input.at },
          note: "由任务状态确认已进入验证",
        });
      }
    }
  }
  return out;
}

function normalizeReport(report: TaskStageReport): TaskStageReport {
  // A decision only proves a stage when its answer was actually accepted.
  if (report.state === "done" && report.evidence?.kind === "decision" && report.evidence.accepted !== true) {
    return { ...report, state: "active", note: report.note ?? "决策尚未确认" };
  }
  return report;
}

/**
 * Derive the five-stage strip from the task's own native facts and explicit
 * reports only. Native completion proves delivery, not that every earlier step
 * was tested; missing earlier stages stay "阶段待确认". No global activity,
 * file name or single image is used.
 */
export function deriveTaskStages(task: TaskStageFacts, reports: readonly TaskStageReport[] = []): DerivedStage[] {
  const byStage = new Map<StageKey, TaskStageReport>();
  for (const raw of reports) {
    const report = normalizeReport(raw);
    const previous = byStage.get(report.stage);
    if (!previous || (previous.state !== "done" && report.state === "done")) {
      byStage.set(report.stage, report);
    }
  }

  const done = task.status === "done";
  const closed = task.status === "closed";
  const inReview = task.status === "in_review";

  const explicitDone = new Set<StageKey>();
  for (const [stage, report] of byStage) if (report.state === "done") explicitDone.add(stage);
  // Native done proves delivery only; native in_review proves entry to verify,
  // never that earlier stages were tested.
  if (done) explicitDone.add("deliver");
  let furthestDone = -1;
  STAGES.forEach((stage, index) => {
    if (explicitDone.has(stage.key)) furthestDone = Math.max(furthestDone, index);
  });

  return STAGES.map((stage, index) => {
    const report = byStage.get(stage.key);
    let state: StageVisualState;
    let note = report?.note;
    const evidence = report?.evidence;

    if (report?.state === "done") {
      state = "done";
    } else if (report?.state === "active") {
      state = "active";
    } else if (report?.state === "todo") {
      if (index <= furthestDone) {
        state = "unconfirmed";
        note = note ?? "待做，但前一阶段尚未确认";
      } else {
        state = "pending";
        note = note ?? "待做";
      }
    } else if (done) {
      if (stage.key === "deliver") {
        state = "done";
        note = note ?? "由任务完成状态确认";
      } else {
        state = "unconfirmed";
        note = note ?? "任务已完成，但此阶段无记录";
      }
    } else if (closed) {
      if (stage.key === "deliver") {
        state = "closed";
        note = note ?? "任务已关闭";
      } else {
        state = "unconfirmed";
        note = note ?? "任务已关闭，阶段未记录";
      }
    } else if (inReview) {
      if (stage.key === "verify") {
        state = "active";
        note = note ?? "已进入验证，尚无结果";
      } else if (stage.key === "deliver") {
        state = "pending";
        note = note ?? "等待验证结果";
      } else {
        state = "unconfirmed";
        note = note ?? "进入验证前无逐阶段记录";
      }
    } else if (index <= furthestDone) {
      state = "unconfirmed";
      note = note ?? "阶段待确认";
    } else if (index === furthestDone + 1) {
      state = task.status === "in_progress" ? "unconfirmed" : "pending";
      if (state === "unconfirmed") note = note ?? "负责人尚未回报本阶段";
    } else {
      state = "pending";
    }

    return { key: stage.key, label: stage.label, shortLabel: stage.shortLabel, state, note, evidence };
  });
}

function stageFill(state: StageVisualState): string {
  switch (state) {
    case "done":
      return "bg-foreground";
    case "active":
      return "bg-foreground/55";
    case "unconfirmed":
      return "border border-dashed border-line-hairline bg-transparent";
    default:
      return "bg-line-hairline";
  }
}

function dotClass(state: StageVisualState): string {
  if (state === "done") return "bg-foreground";
  if (state === "active") return "bg-foreground/55";
  if (state === "unconfirmed") return "border border-dashed border-line-hairline";
  return "bg-line-hairline";
}

function stateTextClass(state: StageVisualState): string {
  if (state === "unconfirmed" || state === "closed") return "text-warning-strong";
  if (state === "active") return "text-foreground";
  return "text-foreground-muted";
}

function ownerLine(owner?: TaskStageOwner): string | undefined {
  if (!owner) return undefined;
  if (owner.availability === "error") return `负责人：@${owner.name}（不可用）`;
  if (owner.availability === "offline") return `负责人：@${owner.name}（离线）`;
  return `负责人：@${owner.name}`;
}

/** Summary points at the furthest confirmed progress, never an earlier gap. */
function currentStage(stages: DerivedStage[]): { current: DerivedStage; next?: DerivedStage } {
  const closedIndex = stages.findIndex((stage) => stage.state === "closed");
  const activeIndex = stages.findIndex((stage) => stage.state === "active");
  const lastDone = stages.reduce((last, stage, index) => (stage.state === "done" ? index : last), -1);
  let index: number;
  if (closedIndex >= 0) index = closedIndex;
  else if (activeIndex >= 0) index = activeIndex;
  else if (lastDone >= 0) index = Math.min(lastDone + 1, stages.length - 1);
  else index = stages.findIndex((stage) => stage.state !== "pending" && stage.state !== "closed");
  if (index < 0) index = 0;
  const next = stages.slice(index + 1).find((stage) => stage.state !== "done" && stage.state !== "closed");
  return { current: stages[index], next };
}

export function TaskStageStrip({
  task,
  reports = [],
  owner,
  blocker,
  variant = "compact",
  onSelectStage,
  className = "",
}: TaskStageStripProps) {
  const stages = useMemo(() => deriveTaskStages(task, reports), [task, reports]);
  const { current, next } = currentStage(stages);
  const summaryParts = [
    current.note && current.evidence ? current.note : current.state==='unconfirmed' ? '阶段待确认' : `${current.label} · ${STATE_LABEL[current.state]}`,
    next?.evidence ? `下一步：${next.note??next.evidence.label??next.label}` : undefined,
    blocker ?? ownerLine(owner),
  ].filter(Boolean);

  if (variant === "detail") {
    return (
      <section
        className={`flex flex-col gap-2 ${className}`}
        data-testid="task-stage-strip"
        data-variant="detail"
        aria-label={`任务阶段：${task.title}`}
      >
        <ol className="flex flex-col gap-2">
          {stages.map((stage) => (
            <li key={stage.key} className="flex items-start gap-2" data-testid={`task-stage-${stage.key}`} data-state={stage.state}>
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClass(stage.state)}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-callout font-medium text-foreground">{stage.label}</span>
                  <span className={`text-footnote ${stateTextClass(stage.state)}`}>{STATE_LABEL[stage.state]}</span>
                  {stage.evidence?.label ? (
                    <span className="truncate text-footnote text-foreground-muted">{stage.evidence.label}</span>
                  ) : null}
                </div>
                {stage.note ? <p className="mt-0.5 text-footnote text-foreground-muted">{stage.note}</p> : null}
              </div>
              {onSelectStage ? (
                <span
                  role="button"
                  tabIndex={0}
                  className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-footnote text-foreground-muted hover:text-foreground"
                  onClick={() => onSelectStage(stage.key)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") onSelectStage(stage.key);
                  }}
                >
                  查看
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="text-footnote text-foreground-muted" data-testid="task-stage-summary">
          {summaryParts.join(" · ")}
        </p>
      </section>
    );
  }

  return (
    <section
      className={`flex flex-col gap-1 ${className}`}
      data-testid="task-stage-strip"
      data-variant="compact"
      aria-label={`任务阶段：${task.title}`}
    >
      <ol className="flex items-center gap-1" aria-label="任务阶段">
        {stages.map((stage) => (
          <li key={stage.key} className="min-w-0 flex-1" title={`${stage.label}：${STATE_LABEL[stage.state]}${stage.note ? `（${stage.note}）` : ""}`}>
            <span
              role={onSelectStage ? "button" : undefined}
              tabIndex={onSelectStage ? 0 : undefined}
              className={`block h-1.5 w-full rounded-full ${stageFill(stage.state)} ${onSelectStage ? "cursor-pointer" : ""}`}
              data-testid={`task-stage-${stage.key}`}
              data-state={stage.state}
              onClick={onSelectStage ? () => onSelectStage(stage.key) : undefined}
              onKeyDown={
                onSelectStage
                  ? (event) => {
                      if (event.key === "Enter" || event.key === " ") onSelectStage(stage.key);
                    }
                  : undefined
              }
            >
              <span className="sr-only">{`${stage.label}：${STATE_LABEL[stage.state]}`}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="truncate text-footnote text-foreground-muted" data-testid="task-stage-summary">
        {summaryParts.join(" · ")}
      </p>
    </section>
  );
}

export default TaskStageStrip;
