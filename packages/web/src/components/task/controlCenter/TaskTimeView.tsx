import { Button } from "@botiverse/raft-ui";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { buildTimeAxis, rankTimeRows, timeAxisPercent, timePageBounds } from "./taskTimeData.ts";
import type { ResolvedTimeRow, TaskTimeRow, TimeAxis, TimeMark, TimeMarkKind } from "./taskTimeData.ts";
import "./taskTimeView.css";

export interface TaskTimeViewProps {
  /** Only tasks already visible to this reader, with the native task IDs. */
  tasks: readonly TaskTimeRow[];
  /** Use the existing task opener; this component never fetches or edits tasks. */
  onOpenTask: (taskId: string) => void;
  timeZone?: string;
  /** Parent can tighten this if the enclosing panel has less vertical room. */
  pageSize?: number;
}

const legend: readonly { kind: TimeMarkKind; text: string }[] = [
  { kind: "start", text: "已知开始" }, { kind: "forecast", text: "预计完成" },
  { kind: "due", text: "交期" }, { kind: "finish", text: "实际完成" },
];
const mq = "(max-width: 640px)";
const getNarrow = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(mq).matches;
const getServerNarrow = () => false;
function subscribeNarrow(cb: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(mq);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
}

function makeFormatter(timeZone: string | undefined, withYear = false, withClock = true) {
  const options: Intl.DateTimeFormatOptions = {
    ...(withYear ? { year: "numeric" } : {}), month: "2-digit", day: "2-digit",
    ...(withClock ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : {}),
  };
  try { return new Intl.DateTimeFormat("zh-CN", { ...options, ...(timeZone ? { timeZone } : {}) }); }
  catch { return new Intl.DateTimeFormat("zh-CN", options); }
}

function MarkGlyph({ kind }: { kind: TimeMarkKind }) {
  return <svg viewBox="0 0 14 14" aria-hidden="true" className="rtt-glyph">
    {kind === "start" && <circle cx="7" cy="7" r="4.5" fill="currentColor" />}
    {kind === "forecast" && <path d="M7 1.8 12.2 7 7 12.2 1.8 7Z" fill="none" stroke="currentColor" strokeWidth="1.7" />}
    {kind === "due" && <path d="M3 13V2h9l-2.5 3L12 8H3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />}
    {kind === "finish" && <path d="M2 2h10v10H2z" fill="currentColor" />}
  </svg>;
}

function TaskName({ row, onOpenTask }: { row: ResolvedTimeRow; onOpenTask: TaskTimeViewProps["onOpenTask"] }) {
  return <Button className="rtt-task-link" size="sm" variant="ghost" type="button" onClick={() => onOpenTask(row.id)}
    aria-label={`打开任务：${row.title}`}>{row.title}</Button>;
}

function DateTicks({ axis, formatter }: { axis: TimeAxis; formatter: Intl.DateTimeFormat }) {
  return <div className="rtt-axis" data-testid="task-time-axis">
    <span className="rtt-axis-title">日期</span>
    <div className="rtt-plot-padding rtt-tick-wrap">
      <div className="rtt-plot-inner">
        {axis.ticksMs.map((tick, index) => <time key={tick} dateTime={new Date(tick).toISOString()}
          className="rtt-tick" data-edge={index === 0 ? "first" : index === axis.ticksMs.length - 1 ? "last" : undefined}
          style={{ left: `${timeAxisPercent(axis, tick)}%` }} title={formatter.format(tick)}>{formatter.format(tick)}</time>)}
      </div>
    </div>
  </div>;
}

interface Inspection { taskId: string; mark?: TimeMarkKind; span?: true }

function Plot({ row, axis, formatter, onOpenTask, inspect, uninspect }: {
  row: ResolvedTimeRow; axis: TimeAxis | null; formatter: Intl.DateTimeFormat; onOpenTask: TaskTimeViewProps["onOpenTask"];
  inspect: (target: Inspection) => void; uninspect: (target: Inspection) => void;
}) {
  const due=row.marks.find(mark=>mark.kind==='due');
  const forecast=row.marks.find(mark=>mark.kind==='forecast');
  const span = row.span;
  const timing = span ? { taskId: row.id, span: true as const } : undefined;
  const label = span ? `${span.kind === "observed" ? "实际起止区间" : "已知起点到预计完成"}：${formatter.format(Date.parse(span.from))} 至 ${formatter.format(Date.parse(span.to))}` : "";
  return <li className="rtt-row" data-testid="task-time-row" data-task-id={row.id}>
    <div className="rtt-row-heading" data-urgency={row.rank}>
      <div className="rtt-row-top"><TaskName row={row} onOpenTask={onOpenTask}/><span className="rtt-urgency">{row.urgencyLabel}</span></div>
      <div className="rtt-summary">{due&&<span>{row.deadline.source==='suggested'?'建议交期':'交期'} <time dateTime={due.at}>{formatter.format(Date.parse(due.at))}</time></span>}{row.ownerLabel&&<span>{row.ownerLabel} 负责</span>}</div>
      {forecast&&row.deadline.atRisk&&<span className="rtt-meta">预计完成 <time dateTime={forecast.at}>{formatter.format(Date.parse(forecast.at))}</time></span>}
    </div>
    {axis && row.marks.length > 0 ? <div className="rtt-plot-padding rtt-plot" data-testid="task-time-plot" style={{height:Math.max(38,row.marks.length*26+4)}}>
      <div className="rtt-plot-inner">
        {axis.ticksMs.map((tick) => <span key={tick} className="rtt-grid" style={{ left: `${timeAxisPercent(axis, tick)}%` }} aria-hidden="true" />)}
        {span && timing && <button type="button" className="rtt-span" data-span={span.kind} aria-label={label} title={label}
          style={{ left: `${timeAxisPercent(axis, span.from)}%`, width: `${timeAxisPercent(axis, span.to) - timeAxisPercent(axis, span.from)}%` }}
          onPointerEnter={() => inspect(timing)} onPointerLeave={(event) => { if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) uninspect(timing); }} onFocus={() => inspect(timing)}
          onBlur={() => uninspect(timing)} onClick={() => inspect(timing)}><span /></button>}
        {row.marks.map((mark,markIndex) => {
          const target = { taskId: row.id, mark: mark.kind };
          const name = `${row.title} · ${mark.label}：${formatter.format(Date.parse(mark.at))}`;
          return <button key={mark.kind} type="button" className="rtt-mark" aria-label={name} title={name}
            data-mark={mark.kind} data-at={mark.at} style={{ left: `${timeAxisPercent(axis, mark.at)}%`,top:15+markIndex*26 }}
            onPointerEnter={() => inspect(target)} onPointerLeave={(event) => { if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) uninspect(target); }} onFocus={() => inspect(target)}
            onBlur={() => uninspect(target)} onClick={() => inspect(target)}><MarkGlyph kind={mark.kind} /></button>;
        })}
      </div>
    </div> : <span className="rtt-empty-dates" aria-label="暂无可标注的日期">—</span>}
  </li>;
}

export function TaskTimeView({ tasks, onOpenTask, timeZone, pageSize }: TaskTimeViewProps) {
  const heading = useId();
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, getServerNarrow);
  const [page, setPage] = useState(0);
  const [table, setTable] = useState(false);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const allRows=useMemo(()=>rankTimeRows(tasks),[tasks]);
  const groups=useMemo(()=>({due:allRows.filter(r=>r.rank<5),undated:allRows.filter(r=>r.rank===5),ended:allRows.filter(r=>r.rank===6)}),[allRows]);
  type Group=keyof typeof groups;
  const [chosen,setChosen]=useState<Group|null>(null);
  const group=chosen&&groups[chosen].length?chosen:groups.due.length?'due':groups.undated.length?'undated':'ended';
  const rows=groups[group];
  const axis = useMemo(() => buildTimeAxis(rows, narrow ? 3 : 5), [rows, narrow]);
  const bounds = timePageBounds(rows.length, page, pageSize ?? (narrow ? (group==='undated'?6:3) : 6));
  const visible = rows.slice(bounds.from, bounds.to);
  const formatter = useMemo(() => makeFormatter(timeZone, true), [timeZone]);
  const tickFormatter = useMemo(() => makeFormatter(timeZone,
    Boolean(axis && axis.endMs - axis.startMs > 180 * 86_400_000),
    Boolean(axis && axis.stepMs < 86_400_000)), [timeZone, axis]);
  const focused = visible.find((row) => row.id === inspection?.taskId);
  const focusedMark = focused?.marks.find((mark) => mark.kind === inspection?.mark);
  const focusedSpan = inspection?.span ? focused?.span : undefined;
  const focusSpanLabel = focusedSpan?.kind === "observed" ? "实际起止区间" : "已知起点到预计完成";
  const uninspect = (target: Inspection) => setInspection((existing) =>
    existing?.taskId === target.taskId && existing?.mark === target.mark && existing?.span === target.span ? null : existing);
  const move = (next: number) => { setPage(next); setInspection(null); };

  return <section className="raft-task-time" aria-labelledby={heading} data-testid="task-time-view">
    <header className="rtt-header">
      <div><h3 id={heading}>任务时间</h3><p title={formatter.resolvedOptions().timeZone}>按紧迫度排序</p></div>
      <Button size="sm" variant="ghost" type="button" aria-pressed={table} onClick={() => { setTable(!table); setInspection(null); }}>
        {table ? "切回时间图" : "看日期表"}
      </Button>
    </header>
    {allRows.length>0&&<div className="rtt-groups" role="group" aria-label="按交期查看">{([['due','有交期'],['undated','未定交期'],['ended','已结束']] as const).filter(([key])=>groups[key].length>0).map(([key,label])=><Button key={key} type="button" size="sm" variant={key===group?'outline':'ghost'} aria-pressed={key===group} onClick={()=>{setChosen(key);move(0);}}>{label} {groups[key].length}</Button>)}</div>}
    {group==='undated'&&rows.length>0&&<p className="rtt-undated-note">{groups.due.length?'这些任务尚无明确交期。':'暂无已定交期。'}可点任务查看原话和负责人。</p>}
    {rows.length === 0 ? <p className="rtt-empty-dates">{"没有可显示的任务。"}</p> : <>
      {!table && <>
        {axis&&<details className="rtt-key"><summary>图例与时区</summary><span className="rtt-zone">{formatter.resolvedOptions().timeZone} · 未记录开始时间时不画工期。</span><ul className="rtt-legend" aria-label="图例">
          {legend.map(({ kind, text }) => <li key={kind}><MarkGlyph kind={kind} />{text}</li>)}
          <li><span className="rtt-legend-solid" aria-hidden="true" />{"实际区间"}</li>
          <li><span className="rtt-legend-dash" aria-hidden="true" />{"预计区间"}</li>
        </ul></details>}
        {axis && <DateTicks axis={axis} formatter={tickFormatter} />}
        <ul className="rtt-rows" aria-label="按紧迫度排列的任务">
          {visible.map((row) => <Plot key={row.id} row={row} axis={axis} formatter={formatter} onOpenTask={onOpenTask} inspect={setInspection} uninspect={uninspect} />)}
        </ul>
        <div className="rtt-inspection" role="status">
          {focusedMark ? <><strong>{formatter.format(Date.parse(focusedMark.at))}</strong>{` · ${focusedMark.label}`}
            {focusedMark.evidence && <span title={focusedMark.evidence.label}>{" · 依据见任务记录"}</span>}</>
            : focusedSpan ? <><strong>{formatter.format(Date.parse(focusedSpan.from))}{" — "}{formatter.format(Date.parse(focusedSpan.to))}</strong>{` · ${focusSpanLabel}`}</>
              : null}
        </div>
      </>}
      {table && <table className="rtt-table" data-testid="task-time-table">
        <caption>{"本页任务日期（未记录不推断）"}</caption>
        <thead><tr><th scope="col">{"任务"}</th>{legend.map(({ kind, text }) => <th key={kind} scope="col">{text}</th>)}</tr></thead>
        <tbody>{visible.map((row) => <tr key={row.id}>
          <th scope="row"><TaskName row={row} onOpenTask={onOpenTask} /><span className="rtt-meta">{row.urgencyLabel}</span></th>
          {legend.map(({ kind }) => {
            const mark = row.marks.find((item) => item.kind === kind);
            return <td key={kind}>{mark ? <time dateTime={mark.at} title={mark.label}>{formatter.format(Date.parse(mark.at))}</time> : <span aria-label="未记录">{"—"}</span>}</td>;
          })}
        </tr>)}</tbody>
      </table>}
      {bounds.pages>1&&<nav className="rtt-pages" aria-label="时间视图分页">
        <Button size="sm" variant="ghost" type="button" disabled={bounds.page === 0} onClick={() => move(bounds.page - 1)}>{"上一页"}</Button>
        <span aria-live="polite">{`第 ${bounds.page + 1} / ${bounds.pages} 页 · ${rows.length} 项`}</span>
        <Button size="sm" variant="ghost" type="button" disabled={bounds.page + 1 >= bounds.pages} onClick={() => move(bounds.page + 1)}>{"下一页"}</Button>
      </nav>}
    </>}
  </section>;
}
