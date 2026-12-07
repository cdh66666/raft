// 自建服：Artifact 顶部去掉整个 ▾ 下拉菜单（含“在这里显示不正常”），改为独立的纯图标切换按钮（评论图标 + 数量），点击直接开关右侧评论列表。
const fs = require("node:fs");
const path = "packages/web/src/apps/artifacts/ArtifactReviewParts.tsx";
let s = fs.readFileSync(path, "utf8").split("\r\n").join("\n");

function replaceOnce(before, after) {
  const n = s.split(before).length - 1;
  if (n !== 1) throw new Error(`expected 1 match, got ${n}: ${before.slice(0, 80)}`);
  s = s.replace(before, () => after);
}

// 0. Remove unused imports
replaceOnce(
  'import { ChevronDown, EllipsisVertical, MonitorSmartphone, Pencil, Redo2, SquareDashedMousePointer, Trash2, Undo2 } from "lucide-react";',
  'import { EllipsisVertical, Pencil, Redo2, SquareDashedMousePointer, Trash2, Undo2 } from "lucide-react";',
);
replaceOnce(
  'import { CommentCard, CommentCardMeta, PopoverBody, PanelSplitAction, PanelSplitActionMenu, PanelSplitActionToggle } from "@botiverse/raft-ui/wip";',
  'import { CommentCard, CommentCardMeta, PopoverBody } from "@botiverse/raft-ui/wip";',
);

// 1. Unwrap PanelSplitAction so Pick Element and Comment button are independent buttons
replaceOnce(
  '<PanelSplitAction aria-label={formatMessage({ id: "artifacts.comments.title" })}>',
  '<>',
);
replaceOnce('<PanelSplitActionToggle', '<PanelToggleAction');
replaceOnce('</PanelSplitActionToggle>', '</PanelToggleAction>');
replaceOnce('</PanelSplitAction>', '</>');

// 2. Replace CommentMenu body with standalone icon+count Button toggling comments panel
const startMarker = 'function CommentMenu({ onReportDisplay }: { onReportDisplay: (() => void) | null }) {';
const endMarker = '\n/**\n * A comment count on a header control';
const i0 = s.indexOf(startMarker);
const i1 = s.indexOf(endMarker, i0);
if (i0 < 0 || i1 < 0) throw new Error(`CommentMenu markers not found: i0=${i0} i1=${i1}`);

const replacement = `function CommentMenu({ onReportDisplay: _onReportDisplay }: { onReportDisplay: (() => void) | null }) {
  const { formatMessage } = useIntl();
  const comments = useArtifactComments();
  const setPanelOpen = comments?.setPanelOpen;
  const open = comments?.panelOpen ?? false;
  const toggleAll = useCallback(() => {
    const next = !open;
    if (next) trackArtifactViewerAction("comments_open");
    setPanelOpen?.(next);
  }, [open, setPanelOpen]);
  if (!comments) return null;
  const count = commentCount(comments);
  const label = count > 0 ? formatMessage({ id: "artifacts.comments.toggle" }, { count }) : formatMessage({ id: "artifacts.comments.title" });
  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        size="md"
        aria-label={label}
        aria-pressed={open}
        onClick={toggleAll}
        className={open ? "gap-1 px-2 bg-layer-active text-foreground" : "gap-1 px-2"}
        data-testid="artifact-show-all-comments-button"
      >
        <CommentIcon />
        {count > 0 ? <CommentCountNumber count={count} /> : null}
      </Button>
    </Tooltip>
  );
}
`;

s = s.slice(0, i0) + replacement + s.slice(i1);
fs.writeFileSync(path, s);
console.log("comments-button v3 overlay applied");
