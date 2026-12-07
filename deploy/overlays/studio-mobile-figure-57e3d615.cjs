// Raft task control center. Run after task-control-center-v1.cjs, from the source root.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const entries = [
  ["components/task/controlCenter/controlCenter.css", "0beaf7e20a6e8afad0998c942cd9324d555b965d2fa0de402a562f89ecb8a60d", `/* A native Activity detail surface or a companion pane beside the conversation. */
.cc-host,.cc-host-mount,.cc-host-base { min-width:0;min-height:0; }
.cc-host-activity,.cc-host-base {position:relative;display:flex;flex:1;flex-direction:column;}
.cc-host-activity:has(.cc-shell)>.cc-host-base {display:none;}
.cc-host-mount:has(.cc-shell) {display:flex;flex:1;}
.cc-host-mount:not(:has(.cc-shell)){display:contents;}
.cc-host-side {position:relative;flex:0 0 0;}
.cc-host-side:has(.cc-shell) {display:flex;flex:0 1 clamp(320px,39%,570px);border-inline-start:1px solid var(--line-seam);}
.cc-host-phone {position:absolute;inset:0;pointer-events:none;}
.cc-host-phone:has(.cc-shell) {display:flex;pointer-events:auto;z-index:1;}
.cc-shell {position:relative;display:flex;flex:1;flex-direction:column;min-width:0;min-height:0;width:100%;overflow:hidden;outline:none;container:center / inline-size;font-family:var(--font-sans);background:var(--layer-canvas);color:var(--foreground);}
.cc-launch {position:absolute;z-index:2;right:.75rem;bottom:1rem;pointer-events:auto;white-space:nowrap;}
.cc-host-side:not(:has(.cc-shell)) .cc-launch {right:.5rem;bottom:5.5rem;}
.cc-board,.cc-work {flex:1;min-height:0;min-width:0;overflow-y:auto;overscroll-behavior:contain;padding:1rem var(--surface-inset,1rem) max(1rem,env(safe-area-inset-bottom));}
.cc-boardhead,.cc-livemode,.cc-meta,.cc-row-facts,.cc-actions,.cc-state,.cc-wall-filters,.cc-result-state {display:flex;align-items:center;gap:.5rem;}
.cc-boardhead {flex-wrap:wrap;justify-content:space-between;gap:.65rem;padding-bottom:.75rem;border-bottom:1px solid var(--line-seam);margin-bottom:.85rem;}
.cc-livemode,.cc-sources summary,.cc-thread-context summary,.cc-allocation summary {cursor:pointer;}
.cc-group+.cc-group {margin-top:2rem;}
.cc-row {align-items:center;}
.cc-row-body {display:flex;flex-direction:column;gap:.125rem;flex:1 1 12rem;min-width:0;}
.cc-row-preview {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cc-row-facts {margin-left:auto;flex-wrap:wrap;justify-content:flex-end;min-width:0;}
.cc-meta {justify-content:space-between;flex-wrap:wrap;color:var(--foreground-hint);font:var(--text-mono-meta) var(--font-mono);}
.cc-task-title {margin:.375rem 0 1rem;overflow-wrap:anywhere;}
.cc-columns>div {min-width:0;}
.cc-section,.cc-work [data-testid="decision-evidence"],.cc-allocation {border-top:1px solid var(--line-hairline);padding:.85rem 0;}
.cc-section h2,.cc-work [data-testid="decision-evidence"] h3 {font-size:var(--text-subhead);line-height:var(--text-subhead--line-height);font-weight:700;margin:0 0 .5rem;}
.cc-copy,.cc-work [data-testid="decision-evidence-plan"]>div,.cc-thread-context article p {font-size:var(--text-callout);line-height:var(--text-callout--line-height);overflow-wrap:anywhere;white-space:pre-wrap;}
.cc-section small,.cc-empty,.cc-state,.cc-work [data-testid="decision-evidence"] small,.cc-thread-context small,.cc-sources {font-size:var(--text-caption);line-height:var(--text-caption--line-height);color:var(--foreground-muted);}
.cc-work [data-testid="decision-evidence"] {display:grid;gap:.6rem;overflow-wrap:anywhere;}
.cc-work [data-testid="decision-evidence"] [data-empty="true"] p {font-size:var(--text-caption);color:var(--foreground-hint);}
.cc-thread-context {margin:.5rem 0 1rem;}.cc-thread-context article {border-inline-start:2px solid var(--line-hairline);padding:.25rem .75rem;margin-top:.75rem;}
.cc-actions {padding-top:.75rem;flex-wrap:wrap;}
.cc-questions {display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-bottom:.75rem;font-size:var(--text-callout);}
.cc-wall-heading {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.6rem;margin-bottom:.75rem;}
.cc-wall-heading h2 {display:flex;gap:.5rem;align-items:baseline;font-size:var(--text-headline);font-weight:700;}.cc-wall-heading h2 span,.cc-wall-filters button span{color:var(--foreground-hint);font:var(--text-mono-meta) var(--font-mono);}
.cc-wall-filters {gap:4px;flex-wrap:wrap;}.cc-wall-filters button{display:inline-flex;align-items:baseline;gap:4px;padding:.27rem .45rem;border:1px solid transparent;border-radius:var(--radius-control,6px);font-size:var(--text-caption);cursor:pointer;}.cc-wall-filters button[aria-pressed=true]{background:var(--layer-card);border-color:var(--line-seam);font-weight:650;}
.cc-mosaic {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.8rem;align-items:start;margin-bottom:1.25rem;}
.cc-result-tile {padding:0;overflow:hidden;min-width:0;}.cc-result-open {width:100%;display:flex;flex-direction:column;align-items:stretch;text-align:start;cursor:pointer;}
.cc-cover {position:relative;display:block;min-height:1px;max-width:100%;}.cc-cover:has(img) {aspect-ratio:1.6;background:var(--layer-card);border-bottom:1px solid var(--line-hairline);overflow:hidden;}
.cc-cover .cc-thumb-probe{position:absolute;inset:0;}.cc-cover img {display:block;width:100%;height:100%;object-fit:contain;object-position:center;}
.cc-cover:has(img)::after {content:'';position:absolute;pointer-events:none;inset:0;box-shadow:inset 0 0 0 1px var(--line-hairline);}
.cc-state-mark,.cc-tile-owner {display:inline-flex;align-items:center;gap:4px;}.cc-tile-owner{flex-wrap:wrap;}
.cc-result-tile[data-needs-viewer='true'] {border-color:var(--brand-edge);box-shadow:inset 0 0 0 1px var(--brand-400);}
.cc-result-tile[data-needs-viewer='true'] .cc-state-mark {padding:1px 6px;border-radius:var(--radius-control,6px);background:var(--brand-400);color:var(--sticker-ink);font-weight:700;}
.cc-result-content {display:grid;gap:.32rem;padding:.65rem .7rem;}
.cc-result-content [data-slot='task-card-title'] {display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}
.cc-result-state {font-size:var(--text-caption);color:var(--foreground-muted);gap:4px;}.cc-result-state [data-slot='badge']{margin-inline-start:auto;}
.cc-result-sub {font-size:var(--text-caption);color:var(--foreground-muted);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}.cc-result-sub:empty,.cc-result-tile:has(.cc-cover img) .cc-result-sub {display:none;}
.cc-mosaic .cc-result-tile {order:2;}
.cc-mosaic .cc-result-tile:has(.cc-cover img) {order:1;}
.cc-mosaic .cc-result-tile:not(:has(.cc-cover img)) {grid-column:1/-1;border-width:0 0 1px;border-radius:0;}
.cc-mosaic .cc-result-tile:not(:has(.cc-cover img)) .cc-result-content {display:flex;align-items:baseline;gap:.7rem;flex-wrap:wrap;padding:.45rem .2rem;}
.cc-mosaic .cc-result-tile:not(:has(.cc-cover img)) [data-slot='task-card-title'] {order:-1;}
.cc-mosaic .cc-result-tile:not(:has(.cc-cover img)) .cc-result-sub {flex:1;min-width:0;}
.cc-mosaic .cc-result-tile[data-flow='decision'],.cc-mosaic .cc-result-tile[data-ranked='yes'] {order:0;}
.cc-cover .cc-native-cover-probe {position:absolute;inset:0;}.cc-cover:has(.cc-thumb-probe:not(.cc-artifact-cover) img) .cc-artifact-cover {display:none;}
.cc-result-open:focus-visible,.cc-hero-image:focus-visible {outline:2px solid var(--foreground);outline-offset:-2px;}
.cc-result-tile[data-flow='running'] .cc-result-state svg {color:var(--task-status-in-progress-strong);}.cc-result-tile[data-flow='decision'] .cc-result-state svg {color:var(--task-status-in-review-strong);}
.cc-row .cc-thumb-probe {flex:0 0 0;min-height:1px;}.cc-row .cc-thumb-probe:has(img){flex-basis:3.25rem;}.cc-row .cc-thumb-probe img{width:3.25rem;height:2.6rem;object-fit:contain;}
.cc-hero-image,.cc-discussion-image {position:relative;display:grid;place-items:center;max-width:100%;width:100%;cursor:zoom-in;background:var(--layer-card);border:1px solid var(--line-hairline);border-radius:var(--radius-container,10px);overflow:hidden;}
.cc-hero-image img,.cc-context-img {width:100%;height:auto;max-height:56dvh;object-fit:contain;}
.cc-zoom {position:absolute;bottom:.5rem;right:.5rem;display:grid;place-items:center;width:1.8rem;height:1.8rem;border-radius:var(--radius-control,7px);border:1px solid var(--line-hairline);background:var(--layer-card);color:var(--foreground);}
.cc-brief {display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:.5rem;}.cc-sources[open] p {margin:.45rem 0;white-space:pre-wrap;overflow-wrap:anywhere;}.cc-report-art {display:block;min-height:1px;}
.cc-people>ul {display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,10rem),1fr));align-items:start;gap:.5rem;margin-top:.65rem;}
.cc-person {padding:.55rem .65rem;border:1px solid var(--line-hairline);border-radius:var(--radius-control,7px);background:var(--layer-card);}
.cc-person summary {display:grid;grid-template-columns:2rem minmax(0,1fr);column-gap:.6rem;row-gap:0;font-size:var(--text-callout);}.cc-person summary>span:first-child{grid-row:span 2;}.cc-person summary>span:last-child{font-size:var(--text-caption);color:var(--foreground-hint);}.cc-person-detail{margin-top:.5rem;border-top:1px solid var(--line-hairline);padding-top:.5rem;overflow-wrap:anywhere;font-size:var(--text-footnote);}.cc-person-detail li{list-style:disc;margin-inline-start:1.125rem;}
@container center (min-width:820px){.cc-review .cc-columns {display:grid;grid-template-columns:minmax(0,1.55fr) minmax(280px,1fr);gap:var(--surface-inset,1rem);align-items:start;}.cc-review .cc-command{position:sticky;top:0;}.cc-review .cc-doc{padding-inline-end:var(--surface-inset,1rem);border-inline-end:1px solid var(--line-hairline);}}
@container center (max-width:1000px){.cc-mosaic{grid-template-columns:repeat(3,minmax(0,1fr));}}
@container center (max-width:640px){.cc-mosaic{grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;}.cc-boardhead .cc-livemode{order:3;flex-basis:100%;}.cc-row-facts{flex-basis:100%;justify-content:flex-start;}.cc-result-content{padding:.5rem;}.cc-cover:has(img){aspect-ratio:1.4;}}
@media(max-width:767px){.thread-layout-container:has(>.cc-host-side .cc-shell)>.thread-main-column{isolation:isolate;z-index:0;}.cc-host-side:has(.cc-shell){position:absolute;inset:var(--shell-header-height,var(--header-height,48px)) 0 0;z-index:10;background:var(--layer-canvas);border:0;}.cc-host-activity .cc-board,.cc-host-activity .cc-work,.cc-host-phone .cc-board,.cc-host-phone .cc-work{padding-bottom:calc(4.5rem + env(safe-area-inset-bottom));}.cc-launch{bottom:calc(4rem + env(safe-area-inset-bottom));}}
@media(prefers-reduced-motion:no-preference){.cc-work,.cc-board{animation:cc-enter .14s ease-out;}@keyframes cc-enter{from{transform:translateY(3px)}to{transform:none}}}

.cc-review-nav{display:flex;align-items:center;justify-content:space-between;flex-shrink:0;padding:.2rem var(--surface-inset,1rem);border-bottom:1px solid var(--line-seam);background:var(--layer-card);}
.cc-history{border-top:1px solid var(--line-seam);margin-block:1rem;padding-block:.65rem;font-size:var(--text-callout);}.cc-history summary{cursor:pointer;}.cc-history button{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;}
.cc-cited-figures{display:grid;align-items:start;gap:.5rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));}
.cc-source-link{font-size:var(--text-caption);overflow-wrap:anywhere;}
@container center (max-width:819px){
  .cc-review .cc-columns{display:flex;flex-direction:column;}
  .cc-review .cc-doc,.cc-review .cc-command{display:contents;}
  .cc-review .cc-doc>[data-testid="decision-evidence"]{order:0;}
  .cc-review .cc-command>.cc-card{order:1;}
  .cc-review .cc-doc>:not([data-testid="decision-evidence"]),.cc-review .cc-command>.cc-allocation{order:2;}
  .cc-review .cc-task-title{margin-block:.25rem .5rem;}
  .cc-review .cc-card>h2{font-size:var(--text-caption);margin:0 0 .25rem;}
}

.cc-board:not([hidden]){display:flex;flex-direction:column;overflow:hidden;gap:.4rem;}
.cc-boardhead{flex:none;margin-bottom:0;padding-bottom:.4rem;}
.cc-scope{padding:.35rem .55rem;color:var(--foreground);background:var(--layer-card);border:1px solid var(--line-seam);border-radius:var(--radius-control);font:inherit;font-size:var(--text-caption);}
.cc-secondary{min-height:0;overflow:auto;}
.cc-studio{flex:1;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto auto;gap:.5rem;}
.cc-spotlight{min-height:0;display:grid;grid-template-columns:minmax(0,1.75fr) minmax(14rem,.85fr);align-items:stretch;gap:clamp(.6rem,2cqw,1.5rem);padding-block:.4rem;}
.cc-studio-art{position:relative;min-height:0;min-width:0;display:grid;place-items:stretch;overflow:hidden;border:1px solid var(--line-hairline);border-radius:var(--radius-container,10px);background:var(--layer-card);}
.cc-studio-art>*{grid-area:1/1;}
.cc-studio-art .cc-report-art,.cc-studio-art .cc-hero-image,.cc-studio-art .cc-artifact-cover{min-height:0;display:grid;place-items:center;max-height:100%;height:100%;border:0;}
.cc-studio-art img{width:100%;height:100%;max-height:100%;min-height:0;object-fit:contain;}
.cc-studio-no-image{align-self:center;justify-self:center;display:grid;justify-items:center;gap:.7rem;max-width:38ch;padding:1rem;text-align:center;color:var(--foreground-muted);}
.cc-studio-art:has(img,.cc-report-notice) .cc-studio-no-image,.cc-studio-art:has(.cc-report-art img,.cc-report-notice) .cc-artifact-cover{display:none;}
.cc-report-notice{display:grid;align-content:center;justify-items:center;gap:.5rem;padding:1rem;text-align:center;color:var(--foreground);font-size:var(--text-callout);}
.cc-report-notice button{min-height:44px;}
.cc-studio-caption{display:flex;flex-direction:column;justify-content:center;gap:.65rem;min-width:0;}
.cc-studio-caption h2{overflow-wrap:anywhere;line-height:1.18;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
.cc-studio-controls{display:flex;align-items:center;justify-content:space-between;gap:.5rem;}
.cc-task-rail{display:flex;align-items:center;gap:.35rem;min-width:0;border-top:1px solid var(--line-seam);padding-top:.55rem;}
.cc-task-rail>button{flex:none;padding-inline:.3rem;}
.cc-task-portraits{display:grid;flex:1;gap:.35rem;min-width:0;}
.cc-portrait{display:grid;grid-template-rows:clamp(32px,7dvh,64px) auto;gap:.2rem;min-width:0;text-align:start;cursor:pointer;padding:.18rem;border:1px solid var(--line-hairline);border-radius:var(--radius-control,6px);background:var(--layer-card);}
.cc-portrait[aria-current='true']{border-color:var(--brand-edge);box-shadow:inset 0 0 0 2px var(--brand-400);}
.cc-portrait:focus-visible{outline:2px solid var(--foreground-link);outline-offset:1px;}
.cc-portrait-art{display:grid;min-height:0;place-items:center;overflow:hidden;position:relative;}
.cc-portrait-art svg{width:17px;color:var(--foreground-hint);}.cc-portrait-art .cc-thumb-probe{position:absolute;inset:0;}.cc-portrait-art img{width:100%;height:100%;object-fit:contain;background:var(--layer-card);}
.cc-portrait>span:last-child{font-size:var(--text-caption);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.cc-studio-position{margin:0;text-align:center;}
.cc-work[data-pane='source'] .cc-command>.cc-card,.cc-work[data-pane='source'] .cc-actions{display:none;}
.cc-work[data-pane='work'] .cc-allocation{display:none;}
@container center (max-width:700px){.cc-spotlight{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(50px,1fr) auto;gap:.4rem;}.cc-studio-caption{gap:.3rem;}.cc-studio-caption h2{font-size:var(--text-subhead);-webkit-line-clamp:2;}.cc-boardhead{gap:.25rem;}.cc-studio-art .cc-zoom{height:1.5rem;width:1.5rem;}}

.cc-option-pager{display:grid;gap:.25rem;min-width:0;touch-action:pan-y;}
.cc-option-names{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem;}
.cc-option-names button{min-height:2rem;padding:.2rem .5rem;border:1px solid var(--line-seam);border-radius:var(--radius-control,6px);font-size:var(--text-caption);cursor:pointer;}
.cc-option-names button[aria-pressed=true]{background:var(--brand-400);border-color:var(--brand-edge);color:var(--sticker-ink);}
.cc-option-pager input{border:1px solid var(--line-seam);border-radius:var(--radius-control);color:var(--foreground);background:var(--layer-canvas);padding:.25rem .5rem;min-width:0;}
.cc-browse-option{display:flex;align-items:center;justify-content:space-between;gap:.25rem;touch-action:pan-y;font-size:var(--text-callout);min-height:2rem;}
.cc-work.cc-review[data-pane='work']:has(.cc-option-pager){overflow:hidden;display:flex;flex-direction:column;gap:.25rem;padding-block:.45rem;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-task-title{max-height:2.6em;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-columns{flex:1;min-height:0;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-doc>.cc-section,.cc-review[data-pane='work']:has(.cc-option-pager) .cc-doc .cc-sources,.cc-review[data-pane='work']:has(.cc-option-pager) [data-testid='decision-evidence-progress'],.cc-review[data-pane='work']:has(.cc-option-pager) .cc-actions,.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card>h2,.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card [data-slot='message-embed-header'],.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card [data-slot='message-embed-content']>[data-action-card-stack],.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card [data-slot='message-action-card-properties']{display:none;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card .action-card{margin:0;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-card form{gap:.35rem;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-section,.cc-review[data-pane='work']:has(.cc-option-pager) [data-testid='decision-evidence']{padding-block:.25rem;}
.cc-review[data-pane='work']:has(.cc-option-pager) .cc-source-link{display:inline-block;}
@container center (max-width:819px){
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-columns{display:grid;grid-template-rows:minmax(0,1fr) auto;}
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-doc [data-testid='decision-evidence']{display:flex;min-height:0;flex-direction:column;gap:.2rem;}
 .cc-review[data-pane='work']:has(.cc-option-pager) [data-testid='decision-evidence-reason']{display:none;}
 .cc-review[data-pane='work']:has(.cc-option-pager) [data-testid='decision-evidence-plan']{min-height:0;display:flex;flex-direction:column;align-items:stretch;}
 .cc-review[data-pane='work']:has(.cc-option-pager) [data-testid='decision-evidence-plan']>h3{display:none;}
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-hero-image{min-height:0;flex:1;}
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-hero-image img{height:100%;min-height:0;object-fit:contain;max-height:100%;}
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-brief{font-size:var(--text-caption);margin:0;flex-shrink:0;}
 .cc-host-phone .cc-review[data-pane='work']:has(.cc-option-pager),.cc-host-activity .cc-review[data-pane='work']:has(.cc-option-pager){padding-bottom:calc(4rem + env(safe-area-inset-bottom));}
 .cc-review[data-pane='work']:has(.cc-option-pager) .cc-card{min-width:0;}
}

.cc-host-task-detail{position:relative;display:flex;flex:1;flex-direction:column;min-width:0;min-height:0;}
.cc-host-task-detail:has(.cc-shell)>.cc-host-base{display:none;}
.cc-header-trigger{display:inline-flex;align-items:center;gap:.2rem;border-radius:var(--radius-control);padding:.2rem .3rem;white-space:nowrap;color:inherit;font-size:var(--text-caption);font-weight:650;}
.cc-header-trigger:hover{background:var(--fill-muted);}.cc-header-trigger:focus-visible{outline:2px solid currentColor;}
.cc-picture-name{position:absolute;inset:auto auto .4rem .4rem;max-width:calc(100% - 3rem);padding:.1rem .35rem;border-radius:var(--radius-control);background:var(--layer-card);color:var(--foreground);font-size:var(--text-caption);text-align:start;}
.cc-panel-head [data-slot=button],.cc-panel-head [data-slot=panel-header-content]>span{color:inherit;}
.cc-hero-image{touch-action:pan-y;}

@media (max-width:767px), (pointer:coarse) {
  .cc-option-names button,
  .cc-browse-option button,
  .cc-review .cc-card [data-action-card-inline-submit],
  .cc-review-nav button,
  .cc-task-rail > button,
  .cc-studio-controls button,
  .cc-shell .cc-panel-head button,
  .cc-header-trigger,
  .cc-option-pager input {
    min-inline-size:44px;
    min-block-size:44px;
  }
  .cc-option-names { gap:6px; }
  .cc-review .cc-card [data-action-card-inline-submit] { padding-inline:12px; }
}

/* Explicit workspace focus uses the full viewport. Detail dialogs host the same
   surface locally so their existing focus restoration and lightbox still work. */
.cc-shell[data-fullscreen=true]{position:fixed;inset:0;z-index:45;inline-size:100%;block-size:100dvh;max-inline-size:none;max-block-size:none;margin:0;border:0;border-radius:0;box-sizing:border-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);background:var(--layer-canvas);}
[data-center-full-parent=true]{position:fixed!important;inset:0!important;inline-size:100vw!important;block-size:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0!important;transform:none!important;translate:none!important;}
[data-center-full-parent=true]>.cc-shell[data-fullscreen=true]{position:absolute;}
[data-center-full-parent=true]>:not(.cc-shell){visibility:hidden;}
.cc-shell[data-fullscreen=true] .cc-board,.cc-shell[data-fullscreen=true] .cc-work{padding-bottom:max(.65rem,env(safe-area-inset-bottom,0px));}
.cc-shell[data-fullscreen=true] .cc-board:not([hidden]){padding-inline:clamp(.8rem,2.2cqw,2rem);}
.cc-task-brief{display:grid;gap:.6rem;min-width:0;max-width:100%;font-size:var(--text-callout);line-height:1.45;color:var(--foreground);}
.cc-task-brief h3{font-weight:650;color:var(--foreground-muted);font-size:var(--text-caption);margin:0 0 .15rem;}
.cc-task-brief p,.cc-rich-text p{margin:0;}
.cc-task-brief :is(pre,code,a),.cc-rich-text :is(pre,code,a),.cc-studio-caption h2{overflow-wrap:anywhere;word-break:normal;}
.cc-task-brief pre,.cc-rich-text pre{white-space:pre-wrap;max-width:100%;}
.cc-task-brief :is(h1,h2,h3,h4,h5,h6){font-size:var(--text-callout);line-height:1.35;margin:0;}
.cc-task-brief h3:first-child{font-size:var(--text-caption);}
.cc-studio-caption{min-height:0;overflow-y:auto;overscroll-behavior:contain;}
.cc-studio-caption>h2{display:block;overflow:visible;-webkit-line-clamp:unset;}
.cc-spotlight{position:relative;}
.cc-spotlight:not(:has(.cc-studio-art img,.cc-report-notice)){grid-template-columns:1fr;grid-template-rows:1fr;}
.cc-spotlight:not(:has(.cc-studio-art img,.cc-report-notice)) .cc-studio-art{position:absolute;inset:0 auto auto 0;inline-size:1px;block-size:1px;opacity:0;}
.cc-spotlight:not(:has(.cc-studio-art img,.cc-report-notice)) .cc-studio-caption{max-width:76ch;inline-size:100%;justify-self:center;}
@container center (min-width:820px){.cc-shell[data-fullscreen=true] .cc-spotlight{grid-template-columns:minmax(0,1.4fr) minmax(20rem,1fr);gap:clamp(1rem,3cqw,3rem);}.cc-task-brief{font-size:var(--text-body,var(--text-callout));}.cc-studio-caption{gap:.8rem;}}
@container center (max-width:700px){.cc-task-brief{gap:.3rem;}.cc-spotlight{grid-template-rows:minmax(2rem,1fr) minmax(0,auto);}.cc-studio-caption{max-height:52dvh;}.cc-task-brief>.cc-source-link{justify-self:start;}.cc-shell[data-fullscreen=true] .cc-studio-caption{max-height:49dvh;}}

.cc-shell[data-fullscreen=true] .cc-panel-head{background-color:var(--layer-frame);color:var(--foreground-on-frame);border-bottom:1px solid var(--line-seam);}
.cc-shell[data-fullscreen=true] .cc-panel-head :is(h1,[data-slot=panel-title]){color:inherit;}

.cc-tasks-route,.cc-original-task-view{display:flex;flex:1;flex-direction:column;min-width:0;min-height:0;}
.cc-time-toolbar{display:flex;flex-shrink:0;align-items:center;gap:.5rem;padding:.5rem var(--surface-inset,1rem);border-bottom:1px solid var(--line-seam);}
.cc-native-time{min-width:0;min-height:0;flex:1;overflow:auto;padding:.7rem var(--surface-inset,1rem);}
@media(max-width:767px){.cc-native-time{padding-bottom:calc(4.5rem + env(safe-area-inset-bottom,0px));}.rtt-pages button,.rtt-task-link{min-height:44px;}}

.cc-originals{display:grid;gap:.5rem;align-content:start;min-height:0;min-width:0;max-height:clamp(9rem,40dvh,29rem);overflow:auto;overscroll-behavior:contain;padding:.45rem .35rem .4rem 0;scrollbar-width:thin;}
.cc-originals:focus-visible,.cc-load-control>button:focus-visible{outline:2px solid var(--foreground-link);outline-offset:-2px;}
.cc-original-row{min-width:0;border-inline-start:2px solid var(--line-seam);padding-inline-start:.65rem;}
.cc-original-row header{display:flex;align-items:baseline;gap:.45rem;margin-block-end:.2rem;font-size:var(--text-caption);color:var(--foreground-muted);}
.cc-original-row header strong{color:var(--foreground);}.cc-original-row time{font-variant-numeric:tabular-nums;}
.cc-original-row .cc-rich-text{font-size:var(--text-callout);line-height:1.5;overflow-wrap:anywhere;}
.cc-original-files{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.35rem;}.cc-original-image{height:5rem;max-width:100%;border:1px solid var(--line-seam);border-radius:var(--radius-control);cursor:zoom-in;}.cc-original-image img{height:100%;width:auto;max-width:100%;object-fit:contain;}
.cc-brief-disclosure,.cc-native-task-facts{font-size:var(--text-caption);color:var(--foreground-muted);}.cc-brief-disclosure summary,.cc-native-task-facts summary{cursor:pointer;}
.cc-native-task-facts{padding:.25rem .75rem;}.cc-host-task-detail .cc-originals{padding-inline:.65rem;}
.cc-load-meter{position:relative;display:inline-flex;align-items:flex-end;gap:3px;vertical-align:middle;block-size:18px;min-inline-size:38px;}
.cc-load-segment{inline-size:5px;block-size:7px;border:1px solid var(--line-strong);border-radius:2px;background:transparent;}
.cc-load-segment:nth-child(2){block-size:9px;}.cc-load-segment:nth-child(3){block-size:12px;}.cc-load-segment:nth-child(4){block-size:15px;}.cc-load-segment:nth-child(5){block-size:18px;}
.cc-load-meter[data-state=light]{--meter-ink:var(--success-graphic,#26723f);}.cc-load-meter[data-state=busy]{--meter-ink:var(--warning-graphic,#a35800);}.cc-load-meter[data-state=critical]{--meter-ink:var(--danger-graphic,#b83238);}
.cc-load-segment[data-on=true]{background:var(--meter-ink);border-color:var(--meter-ink);}
.cc-load-meter[data-state=unknown] .cc-load-segment,.cc-load-meter[data-state=unmapped] .cc-load-segment{border-style:dashed;background:repeating-linear-gradient(135deg,transparent 0 2px,var(--foreground-muted) 2px 3px);}
.cc-load-meter[data-state=unmapped]::after,.cc-load-backlog{content:'';width:6px;height:6px;border:1px solid currentColor;border-radius:50%;align-self:flex-start;}
.cc-load-meter[data-state=offline]{opacity:.55;}.cc-load-meter[data-state=offline]::after{content:'';position:absolute;inset:48% -1px auto;border-top:2px solid var(--foreground);transform:rotate(-21deg);}
.cc-load-control{display:inline-flex;align-items:center;gap:.4rem;min-width:0;}.cc-load-control>button{display:grid;place-items:center;min-width:44px;min-height:44px;}.cc-load-explanation{font:var(--text-caption) var(--font-sans);color:var(--foreground-muted);}
.cc-person summary>.cc-load-meter{grid-column:2;}.cc-spotlight:has(.cc-originals) .cc-studio-caption{overflow:visible;}.cc-spotlight:has(.cc-originals) .cc-meta{min-height:1.8rem;}
@container center (max-width:700px){.cc-spotlight:has(.cc-originals) .cc-studio-caption{max-height:58dvh;}.cc-spotlight .cc-originals{max-height:30dvh;min-height:4rem;}.cc-spotlight:has(.cc-originals) .cc-meta{min-height:1.6rem;}.cc-original-image{height:4rem;}}

.cc-work-identity{display:inline-flex;align-items:center;gap:.4rem;min-width:0;color:var(--foreground);font:600 var(--text-callout) var(--font-sans);}
.cc-load-meter{min-inline-size:48px;block-size:20px;gap:3px;}.cc-load-segment{inline-size:7px;}
.cc-load-meter[data-state=unknown]{min-inline-size:46px;block-size:13px;align-self:center;border:1px dashed var(--foreground-muted);border-radius:3px;background:repeating-linear-gradient(135deg,transparent 0 5px,var(--line-hairline) 5px 7px);}
.cc-load-meter[data-state=unknown] .cc-load-segment{visibility:hidden;}
.cc-decision-original{max-height:7.5rem;overflow:auto;min-height:0;flex-shrink:0;overscroll-behavior:contain;font-size:var(--text-callout);overflow-wrap:anywhere;}
.cc-decision-original header{display:flex;gap:.5rem;font-size:var(--text-caption);color:var(--foreground-muted);}
.cc-decision-original code,.cc-original-row code{white-space:pre-wrap;overflow-wrap:anywhere;}
@container center (max-width:700px){.cc-decision-original{max-height:4.25rem;font-size:var(--text-caption);}}

.cc-zoom.cc-zoom-animation{display:inline-flex;align-items:center;gap:.25rem;width:auto;min-height:1.65rem;padding-inline:.4rem;font-size:var(--text-caption);}
.cc-hero-image:has(.cc-zoom-animation) .cc-picture-name{max-width:calc(100% - 6.5rem);}
@container center (max-width:700px){
  .cc-spotlight:has(.cc-originals):has(.cc-studio-art img,.cc-report-notice){grid-template-rows:clamp(128px,32%,205px) minmax(0,1fr);}
  .cc-spotlight .cc-studio-caption:has(.cc-originals){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr) auto auto;grid-auto-rows:auto;align-items:center;align-content:stretch;gap:.22rem .4rem;max-height:none;min-height:0;overflow:hidden;}
  .cc-studio-caption:has(.cc-originals)>.cc-meta{grid-column:2;grid-row:1;justify-self:end;}
  .cc-studio-caption:has(.cc-originals)>h2{grid-column:1;grid-row:1;line-height:1.2;}
  .cc-studio-caption:has(.cc-originals)>.cc-originals{grid-column:1/-1;grid-row:2;align-self:stretch;min-height:0;max-height:none;}
  .cc-studio-caption:has(.cc-originals)>[data-testid=task-stage-strip]{grid-column:1;grid-row:3;}
  .cc-studio-caption:has(.cc-originals)>[data-testid=task-deadline-summary]{grid-column:1;grid-row:4;}
  .cc-studio-caption:has(.cc-originals)>.cc-studio-controls{grid-column:2;grid-row:3/span 2;}
  .cc-studio-caption:has(.cc-originals)>.cc-version-status{grid-column:1/-1;grid-row:5;}
  .cc-work-identity>span:first-child{overflow-wrap:anywhere;max-width:7rem;font-size:var(--text-caption);}
}

@media(max-width:767px){.cc-host-activity .cc-board,.cc-host-phone .cc-board{padding-bottom:calc(.5rem + max(var(--cc-nav-overlap,0px),env(safe-area-inset-bottom,0px)));}}
`],
  ["components/task/controlCenter/controlCenterModel.ts", "6fa80cd56a39e713af3ef0de5299442336667e5577f2ff7e25c7a95604bf91a3", `import type { Task } from "../../../store/taskStore";
import type { MessageSearchResult } from "../../../features/search/searchResultTypes";
import type { Decision } from "../../actions/pendingDecisionQueue";

export type Report = Pick<
  MessageSearchResult,
  "id" | "content" | "createdAt" | "senderName" | "channelId"
>;
export type ReportIndex = ReadonlyMap<string, Report>;
export type Source = {
  taskId?: string | null;
  channelId: string;
  parentChannelId?: string;
  parentMessageId?: string | null;
};
export type CenterItem = {
  key: string;
  task?: Task;
  decision?: Decision;
  report?: Report;
  title: string;
  place: string;
  state: "decision" | "running" | "human" | "unclaimed" | "unknown" | "done";
  stateLabel: string;
  signal: string;
  version: number;
  relevant: boolean;
};
export function sourceKey(channel: string, root: string) {
  return \`source:\${channel}:\${root}\`;
}
function time(value?: string | null) {
  return value ? Date.parse(value) || 0 : 0;
}
export function collectReports(
  previous: ReportIndex,
  hits: readonly MessageSearchResult[],
): ReportIndex {
  let result: Map<string, Report> | undefined;
  for (const hit of hits) {
    if (
      hit.senderType !== "agent" ||
      hit.delegatedBy ||
      hit.retracted ||
      !hit.content?.trim() ||
      hit.channelArchivedAt ||
      hit.parentChannelArchivedAt
    )
      continue;
    // A decision is carried by an agent chat row. Its authoritative card has its own queue and permissions.
    if (
      /^@[^,]+, [^\\n]+? asked you (?:a question|\\d+ questions):|^Request for @.+? to confirm:/i.test(
        hit.content,
      )
    )
      continue;
    const key =
      hit.channelType === "task"
        ? hit.taskId
          ? \`task:\${hit.taskId}\`
          : \`conversation:\${hit.channelId}\`
        : hit.channelType === "thread" &&
            hit.parentChannelId &&
            hit.parentMessageId
          ? sourceKey(hit.parentChannelId, hit.parentMessageId)
          : null;
    if (!key) continue;
    const prior = (result ?? previous).get(key);
    if (
      prior &&
      (time(prior.createdAt) > time(hit.createdAt) ||
        (prior.createdAt === hit.createdAt && prior.id >= hit.id))
    )
      continue;
    result ??= new Map(previous);
    result.set(key, {
      id: hit.id,
      content: hit.content,
      createdAt: hit.createdAt,
      senderName: hit.senderName,
      channelId: hit.channelId,
    });
  }
  return result ?? previous;
}
export function centerItems(
  tasks: readonly Task[],
  reports: ReportIndex,
  decisions: readonly Decision[],
  runs: ReadonlyMap<string, string | readonly string[]>,
  userId: string,
): CenterItem[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const byConversation = new Map(
    tasks
      .filter((t) => t.conversationChannelId)
      .map((t) => [t.conversationChannelId!, t]),
  );
  const roots = new Map<string, Task | null>();
  for (const task of tasks) {
    const root = task.sourceRecorded === false ? null : task.sourceMessageId || task.hostMessageId;
    if (!root) continue;
    const key = sourceKey(task.channelId, root);
    roots.set(key, roots.has(key) ? null : task);
  }
  function reportFor(task: Task) {
    const root = task.sourceRecorded === false ? null : task.sourceMessageId || task.hostMessageId;
    const key = root ? sourceKey(task.channelId, root) : "";
    return [
      reports.get(\`task:\${task.id}\`),
      reports.get(\`conversation:\${task.conversationChannelId}\`),
      roots.get(key)?.id === task.id ? reports.get(key) : undefined,
    ]
      .filter((r): r is Report => Boolean(r))
      .sort((a, b) => time(b.createdAt) - time(a.createdAt))[0];
  }
  const cardsByTask = new Set<string>();
  const items: CenterItem[] = decisions.map((d) => {
    const task =
      (d.taskId && byId.get(d.taskId)) ||
      byConversation.get(d.channelId) ||
      (d.parentMessageId
        ? roots.get(sourceKey(d.parentChannelId, d.parentMessageId))
        : undefined) ||
      undefined;
    if (task) cardsByTask.add(task.id);
    const a = d.metadata.action;
    const title =
      a.type === "question:ask"
        ? a.questions[0]?.text
        : a.type === "request:prepare"
          ? a.operation
          : undefined;
    return {
      key: \`decision:\${d.id}\`,
      decision: d,
      task,
      report: task ? reportFor(task) : undefined,
      title: title || "待确认操作",
      place: task
        ? \`\${task.channelName ? "#" + task.channelName + " · " : ""}任务 #\${task.taskNumber}\`
        : d.place,
      state: "decision",
      stateLabel: "待你拍板",
      version: time(d.createdAt),
      signal: d.id,
      relevant: true,
    };
  });
  for (const task of tasks) {
    if (cardsByTask.has(task.id)) continue;
    const report = reportFor(task);
    const mine = task.claimedByType === "user" && task.claimedById === userId;
    const relevant =
      mine ||
      (task.createdByType === "user" && task.createdById === userId) ||
      (task.sourceSenderType === "user" && task.sourceSenderId === userId) ||
      task.conversationFollowed === true;
    const terminal = task.status === "done" || task.status === "closed";
    const workers = runs.get(task.id);
    const run = typeof workers === 'string' ? workers : workers?.join('、');
    const state = terminal
      ? "done"
      : run
        ? "running"
        : task.claimedByType === "user"
          ? "human"
          : !task.claimedById
            ? "unclaimed"
            : "unknown";
    const stateLabel = terminal
      ? task.status === "closed"
        ? "已关闭"
        : "已完成"
      : state === "human"
        ? mine
          ? "等你处理"
          : \`等\${task.claimedByName || "负责人"}处理\`
        : state === "running"
          ? \`\${run} 正在推进\`
          : state === "unclaimed"
            ? "待认领"
            : "当前推进未确认";
    const changes = [
      { signal: report?.id ?? "", version: time(report?.createdAt) },
      {
        signal: mine ? \`handoff:\${task.claimedAt}\` : "",
        version: mine ? time(task.claimedAt) : 0,
      },
      {
        signal: terminal
          ? \`end:\${task.status}:\${task.completedAt ?? task.updatedAt}\`
          : "",
        version: terminal ? time(task.completedAt ?? task.updatedAt) : 0,
      },
    ];
    const latest = changes.sort((a, b) => b.version - a.version)[0]!;
    items.push({
      key: \`task:\${task.id}\`,
      task,
      report,
      title: task.title,
      place: task.channelName
        ? \`#\${task.channelName} · #\${task.taskNumber}\`
        : \`任务 #\${task.taskNumber}\`,
      state,
      stateLabel,
      relevant,
      ...latest,
    });
  }
  const rank = {
    decision: 0,
    human: 1,
    running: 2,
    unknown: 3,
    unclaimed: 4,
    done: 5,
  };
  return items.sort(
    (a, b) =>
      rank[a.state] - rank[b.state] ||
      b.version - a.version ||
      a.key.localeCompare(b.key),
  );
}
`],
  ["components/task/controlCenter/DecisionEvidence.tsx", "3a68b65fa6a34aa48fcf14f2f6532cb374fac5b0330481a60d5c0c01a5537b13", `import { useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import api from '../../../api/client';
import { useAuthStore } from '../../../store/authStore';
import { useServerStore } from '../../../store/serverStore';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import type { Task } from '../../../store/taskStore';
import type { Decision } from '../../actions/pendingDecisionQueue';
import { fetchInlineAttachmentUrl, invalidateInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import { citedImages, decisionCitations, type Citation, type CitedAttachment } from './evidenceCitation';
import { CenterSourceLink } from './CenterSourceLinks';
import { shortUpdate } from './centerDisplayText';
import { MessageMarkdownText } from '../../message/MessageMarkdownText';

type SourceMessage={id:string;channelId:string;senderName?:string;createdAt?:string;content?:string;attachments?:CitedAttachment[]};
type ReadState={key:string;message:SourceMessage|null};

function SourceFigure({images,index,label,scope}:{images:CitedAttachment[];index:number;label:string;scope:string}){
  const image=images[index];const [attempt,setAttempt]=useState(0);
  const key=\`\${scope}/\${image.id}/\${attempt}\`;const [resolved,setResolved]=useState<{key:string;url:string|null}|null>(null);
  useEffect(()=>{let live=true;void fetchInlineAttachmentUrl(image.id).then(url=>{if(live)setResolved({key,url});},()=>{if(live)setResolved({key,url:null});});return()=>{live=false;};},[key,image.id]);
  const url=resolved?.key===key?resolved.url:null;
  const name=image.filename||label;
  if(!url)return <p className="text-caption text-foreground-muted">{resolved?.key===key?'原图暂时无法读取':'正在读取原图…'}</p>;
  function open(){
    useImageLightboxStore.getState().open(images.map((a,i)=>({id:a.id,filename:a.filename||label,mimeType:a.mimeType||'image/*',sizeBytes:a.sizeBytes??0,...(i===index?{directUrl:url!}:{})})),index);
  }
  return <button type="button" className="cc-hero-image" aria-label={images.length===1?'放大本版方案图':\`放大第 \${index+1} 张方案图\`} onClick={open}>
    <img src={url} alt={name} data-testid="decision-evidence-image" onError={()=>{if(attempt===0){invalidateInlineAttachmentUrl(image.id);setAttempt(1);}else setResolved({key,url:null});}}/>
    <span className="cc-zoom" aria-hidden="true"><Maximize2 size={15}/></span>
  </button>;
}
function CitedPlan({citation,decision}:{citation:Citation;decision:Decision}){
  const userId=useAuthStore(s=>s.user?.id);const serverId=useServerStore(s=>s.current?.id);
  const key=JSON.stringify([userId,serverId,decision.channelId,citation.messageId,citation.attachmentId]);
  const [state,setState]=useState<ReadState|null>(null);
  useEffect(()=>{
    if(!userId||!serverId)return;
    const controller=new AbortController();
    void api.get<{targetMessageId?:string;messages:SourceMessage[]}>(\`/messages/context/\${encodeURIComponent(citation.messageId)}\`,{
      signal:controller.signal,headers:{'X-Server-Id':serverId},params:{before:0,after:0,...(citation.messageId.length===8?{channelId:decision.channelId}:{})}
    }).then(({data})=>{
      if(controller.signal.aborted)return;
      const full=data.targetMessageId??citation.messageId;
      const msg=data.messages.find(m=>m.id===full && m.id.toLowerCase().startsWith(citation.messageId.toLowerCase()));
      setState({key,message:msg??null});
    }).catch(()=>{if(!controller.signal.aborted)setState({key,message:null});});
    return()=>controller.abort();
  },[key,userId,serverId,decision.channelId,citation.messageId]);
  if(state?.key!==key)return <p className="text-caption text-foreground-muted">正在读取方案…</p>;
  const msg=state.message;
  if(!msg)return <p data-testid="decision-evidence-unavailable" className="text-caption text-foreground-muted">这条方案消息无法读取。</p>;
  const images=citedImages(citation,msg.attachments);
  const label=images.length?'查看方案原图来源':'查看方案原文';
  return <div data-testid="decision-evidence-plan"><h3>方案</h3>
    {images.length>0&&<div className={images.length>1?'cc-cited-figures':undefined}>{images.map((image,index)=><SourceFigure key={image.id} images={images} index={index} label={label} scope={key}/>)}</div>}
    {!images.length && citation.attachmentId && <p className="text-caption text-foreground-muted">指明的图片不属于这条消息或不可用。</p>}
    {msg.content&&<div className="cc-decision-original" tabIndex={0} aria-label="方案原消息">
      {msg.senderName&&<header><strong>{msg.senderName}</strong>{msg.createdAt&&Number.isFinite(Date.parse(msg.createdAt))&&<time dateTime={msg.createdAt}>{new Date(msg.createdAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}</time>}</header>}
      <MessageMarkdownText parts={[{type:'text',text:msg.content}]}/>
    </div>}
    {msg.channelId&&<CenterSourceLink item={{channelId:msg.channelId,messageId:msg.id,label}}/>}
  </div>;
}
export function DecisionEvidence({decision,task}:{decision:Decision;task?:Task}){
  const action=decision.metadata.action;const references=decisionCitations(action);
  const reason='reason' in action&&typeof action.reason==='string'?shortUpdate(action.reason):'';
  const date=task?new Date(task.updatedAt):null;
  return <section data-testid="decision-evidence">
    {references.length?references.map(ref=><CitedPlan key={ref.messageId+'/'+(ref.attachmentId??'')} citation={ref} decision={decision}/>):<div data-testid="decision-evidence-plan"><h3>方案</h3><p>{task?.description?shortUpdate(task.description):'发起人尚未关联方案资料。'}</p></div>}
    {reason&&<div data-testid="decision-evidence-reason"><h3>决策说明</h3><p>{reason}</p></div>}
    {task?.claimedByName&&<small data-testid="decision-evidence-progress">{task.claimedByName} 负责{date&&Number.isFinite(+date)?\` · \${date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})} 更新\`:''}</small>}
  </section>;
}
`],
  ["components/task/controlCenter/DecisionThreadContext.tsx", "b1666e778045786641f6e46894ce16ef1109749fae75af6c11c01d0b59f55aa7", `import { useEffect, useState } from "react";
import api from "../../../api/client";
import type { Message } from "../../../store/messageStore";
import type { Decision } from "../../actions/pendingDecisionQueue";
import InlineMarkdownPreview from "../../markdown/InlineMarkdownPreview";
import { fetchInlineAttachmentUrl } from "../../message/inlineAttachmentUrlCache";
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { parseCitation } from './evidenceCitation';

function DiscussionImage({ id, name }: { id: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchInlineAttachmentUrl(id)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return url ? (
    <button type="button" className="cc-discussion-image" aria-label={\`放大\${name || '讨论附图'}\`} onClick={()=>useImageLightboxStore.getState().openImage(url,name || '讨论附图')}>
      <img
        className="cc-context-img"
        src={url}
        alt={name || "原讨论中的图片"}
        loading="lazy"
      />
    </button>
  ) : null;
}

/** Context for older cards whose author did not attach a proposal reference. Only the same
 * task/thread, only messages before the card; distinguish discussion from version-bound evidence. */
export function DecisionThreadContext({ decision }: { decision: Decision }) {
  const scoped = Boolean(decision.taskId || decision.parentMessageId);
  const [rows, setRows] = useState<Message[]>([]);
  const [precedingId, setPrecedingId] = useState<string|null>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setRows([]);
    setPrecedingId(null);
    setOpened(false);
    if (scoped)
      void api
        .get<{ messages: Message[] }>(
          \`/messages/context/\${encodeURIComponent(decision.id)}\`,
          {
            params: { channelId: decision.channelId, before: 8, after: 0 },
            signal: controller.signal,
          },
        )
        .then(({ data }) => {
          const at = data.messages.findIndex((m) => m.id === decision.id);
          if (at < 0 || controller.signal.aborted) return;
          const before = data.messages
            .slice(0, at)
            .filter(
              (m) =>
                m.channelId === decision.channelId &&
                (m.senderType === "user" || m.senderType === "agent") &&
                m.messageType === "chat" &&
                !m.actionMetadata &&
                (m.content?.trim() || m.attachments?.length),
            );
          const previous=data.messages[at-1];
          const carrier=data.messages[at];
          setPrecedingId(previous?.senderType==='agent' && previous.senderId && previous.senderId===carrier?.senderId ? previous.id : null);
          setRows(before.slice(-3));
        })
        .catch(() => {});
    return () => controller.abort();
  }, [decision.id, decision.channelId, scoped]);
  if (!rows.length) return null;
  const action=decision.metadata.action;
  const authored=['reason' in action && typeof action.reason==='string'?action.reason:'', ...(action.type==='question:ask'?action.questions.flatMap(q=>[q.text,q.description??'']):[])];
  // An explicit source wins even if that message cannot be read. Never fill its place with another picture.
  const cited=authored.some(text=>Boolean(parseCitation(text)));
  const previousPhoto=cited ? undefined : rows.find(row=>row.id===precedingId)?.attachments?.find(a=>a.mimeType.startsWith('image/'));
  return (<>
    {previousPhoto && <figure className="cc-context-figure"><figcaption className="text-caption text-foreground-muted">发卡前的讨论附图</figcaption><DiscussionImage id={previousPhoto.id} name={previousPhoto.filename}/></figure>}
    <details
      className="cc-thread-context"
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary>查看发卡前的讨论（{rows.length} 条）</summary>
      {opened &&
        rows.map((m) => (
          <article key={m.id}>
            <small>
              {m.senderName} ·{" "}
              {new Date(m.createdAt).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <p>
              <InlineMarkdownPreview markdown={m.content} />
            </p>
            {m.attachments
              ?.filter((a) => a.mimeType.startsWith("image/"))
              .map((a) => (
                <DiscussionImage key={a.id} id={a.id} name={a.filename} />
              ))}
          </article>
        ))}
    </details></>
  );
}
`],
  ["components/task/controlCenter/evidenceCitation.ts", "e30852dbafd01922ef31b0cb8638d83f4c993971279319d2ad2348025a9773f8", `export interface Citation {messageId:string; attachmentId?:string}
const FULL='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const ID=\`(?:\${FULL}|[0-9a-f]{8})\`;
const messagePattern=()=>new RegExp(\`(?:\\\\bmsg=|/messages/)(\${ID})\\\\b\`,'gi');
const attachmentPattern=()=>new RegExp(\`\\\\battachment(?:=|/)(\${ID})\\\\b\`,'gi');

/** An attachment belongs only to the preceding source in the same authored field. */
export function citationsIn(text:string):Citation[] {
  const matches=[...text.matchAll(messagePattern())];
  return matches.flatMap((m,i)=>{
    const messageId=m[1].toLowerCase();
    const segment=text.slice(m.index!+m[0].length,matches[i+1]?.index);
    const attachments=[...segment.matchAll(attachmentPattern())];
    return attachments.length?attachments.map(a=>({messageId,attachmentId:a[1].toLowerCase()})):[{messageId}];
  });
}
export function parseCitation(text:string):Citation|undefined {return citationsIn(text)[0];}

type AuthoredAction={type:string;reason?:unknown;note?:unknown;questions?:readonly {text?:string;description?:string}[]};
export function decisionCitations(action:AuthoredAction):Citation[]{
  const groups=new Map<string,Map<string,Citation>>();
  const fields=[action.reason,action.note,...(action.questions??[]).flatMap(q=>[q.text,q.description])];
  for(const field of fields){
    if(typeof field!=='string')continue;
    for(const ref of citationsIn(field)){
      const group=groups.get(ref.messageId)??new Map<string,Citation>();group.set(ref.attachmentId??'',ref);groups.set(ref.messageId,group);
    }
  }
  return [...groups.values()].flatMap(group=>{if(group.size>1)group.delete('');return [...group.values()];});
}
export interface CitedAttachment{id:string;mimeType?:string;filename?:string;sizeBytes?:number}
/** With an explicit attachment, accept a single exact or unambiguous short match.
 * With a message alone, its own images are the source group, in their original order. */
export function citedImages<T extends CitedAttachment>(citation:Citation,attachments:readonly T[]|undefined):T[]{
  const images=(attachments??[]).filter(a=>a.mimeType?.startsWith('image/'));
  if(!citation.attachmentId)return images;
  const id=citation.attachmentId.toLowerCase();const matches=images.filter(a=>id.length===8?a.id.toLowerCase().startsWith(id):a.id.toLowerCase()===id);
  return matches.length===1?matches:[];
}
export function citedImage<T extends CitedAttachment>(citation:Citation,attachments:readonly T[]|undefined):T|undefined{return citedImages(citation,attachments)[0];}
`],
  ["components/task/controlCenter/TaskAdvance.tsx", "e9f9ea01eb49872e459e8e2dbea3d460231e0e8175d95e4bd82f94ee702f9c9f", `import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import api from "../../../api/client";
import { useChannelStore } from "../../../store/channelStore";
import { findStoredChannel } from "../../../store/storedChannel";
import { useServerStore } from "../../../store/serverStore";
import type { Task } from "../../../store/taskStore";
import ReadOnlyComposer from "../../message/ReadOnlyComposer";
import { MessageInput } from "../../../features/composer/MessageInput";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { directTaskConversationChannelId } from "../../../utils/taskConversation";

/**
 * The control center's way to advance one task: the task conversation's own
 * composer, not a second send path.
 *
 * Permission, delivery, failure and drafts are MessageInput's, the same ones
 * the task dialog uses through ThreadPanelComposer: a person who can post in
 * the task's channel gets the composer; anyone else gets the read-only one.
 *
 * A joint channel's canonical conversation is not the local one, so it is
 * resolved through the same idempotent POST the task dialog uses. A task
 * whose conversation does not exist yet keeps the composer on a pending
 * draft and creates the conversation on the first send, exactly as the task
 * dialog does. A failed send restores the typed text into the same draft and
 * never calls onAdvanced. onAdvanced runs only after the server has accepted
 * the message: MessageInput reports that through onChannelResolved.
 */
export function TaskAdvance({
  task,
  onAdvanced,
}: {
  task: Task;
  onAdvanced: () => void;
}) {
  const { formatMessage } = useIntl();
  const channels = useChannelStore((state) => state.channels);
  const dmChannels = useChannelStore((state) => state.dmChannels);
  const loungeChannels = useChannelStore((state) => state.loungeChannels);
  const parent = useMemo(
    () =>
      findStoredChannel(
        { channels, dmChannels, loungeChannels },
        task.channelId,
      ) ?? null,
    [channels, dmChannels, loungeChannels, task.channelId],
  );
  const role = useServerStore((state) => state.current?.role);
  const canonicalConversationId = directTaskConversationChannelId(task);
  const joint = task.channelType === "joint" || parent?.type === "joint";
  const [resolvedChannelId, setResolvedChannelId] = useState<string | null>(
    canonicalConversationId,
  );
  const [resolving, setResolving] = useState(false);

  // The dialog binds a joint channel's local conversation before composing.
  // Opening does not create one: this only runs when the task already has one.
  useEffect(() => {
    if (!joint) {
      setResolvedChannelId(canonicalConversationId);
      return;
    }
    if (!canonicalConversationId) {
      setResolvedChannelId(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    api
      .post(\`/tasks/\${task.id}/conversation\`)
      .then(({ data }) => {
        const local = (data as { conversationChannelId?: unknown } | null)
          ?.conversationChannelId;
        if (!cancelled)
          setResolvedChannelId(
            typeof local === "string" && local ? local : null,
          );
      })
      .catch(() => {
        if (!cancelled) setResolvedChannelId(null);
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canonicalConversationId, joint, task.id]);

  const canReply = useMemo(() => {
    if (task.readOnlyReason || !parent || resolving) return false;
    if (parent.archivedAt || isJointChannelReadOnly(parent)) return false;
    if (parent.type === "dm") return true;
    if (parent.loungeAgentId) return parent.canPost !== false;
    // Same tri-state as the thread composer: unknown membership stays quiet
    // rather than flashing a composer the person cannot use.
    return parent.joined === true && role !== undefined;
  }, [parent, resolving, role, task.readOnlyReason]);

  // First durable send of a task that has no conversation yet. The answer is
  // this server's local conversation; the composer binds it once accepted.
  const ensureConversation = useCallback(async () => {
    if (resolvedChannelId) return resolvedChannelId;
    const { data } = await api.post(\`/tasks/\${task.id}/conversation\`);
    const created = (data as { conversationChannelId?: unknown } | null)
      ?.conversationChannelId;
    if (typeof created !== "string" || !created)
      throw new Error("Task conversation creation did not return a channel id");
    return created;
  }, [resolvedChannelId, task.id]);

  const bindAcceptedConversation = useCallback((created: string) => {
    setResolvedChannelId(created);
    onAdvanced();
  }, [onAdvanced]);

  const advance = useCallback((created: string) => {
    bindAcceptedConversation(created);
  }, [bindAcceptedConversation]);

  if (!canReply) {
    return (
      <div data-testid="task-advance-readonly">
        <ReadOnlyComposer />
      </div>
    );
  }

  return (
    <div data-testid="task-advance">
      <MessageInput
        channelId={resolvedChannelId ?? \`pending-task:\${task.id}\`}
        channelName={formatMessage({
          id: "message.composer.threadChannelName",
        })}
        placeholder={formatMessage({
          id: "message.threadPanel.taskComposerPlaceholder",
        })}
        mentionChannelId={task.channelId}
        isChannelThread={parent?.type !== "dm"}
        asTaskShortcutDisabled
        resolveChannelId={resolvedChannelId ? undefined : ensureConversation}
        onChannelResolved={advance}
        migrateDraftFromChannelId={
          resolvedChannelId ? \`pending-task:\${task.id}\` : undefined
        }
        autoFocus={false}
      />
    </div>
  );
}
`],
  ["components/task/controlCenter/TaskControlCenter.tsx", "663ab3657c25b3b56326682880760bfe27a570d78ed9018a7de0f30b953ed1cd", `import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Circle,
  Clock3,
  Inbox,
  LayoutGrid,
  X,
} from "lucide-react";
import { useMatch, useLocation } from "react-router-dom";
import {createPortal} from 'react-dom';
import {OPEN_CENTER_EVENT,useCenterWorkspaceSlot} from './CenterWorkspaceSlot';
import { Badge, Button, Checkbox, PanelAction, PanelActions, PanelHeaderContent, PanelSectionHeader, PanelTitle, SegmentedControl, SegmentedControlItem, SegmentedControlLabel } from "@botiverse/raft-ui";
import { subscribeMessageUpdated } from "../../../store/messageUpdatedApply";
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { ActionCard } from "../../actions/ActionCard";
import {
  watchPendingDecisions,
  type Decision,
} from "../../actions/pendingDecisionQueue";
import { useOpenTask } from "../useOpenTask";
import { useTaskConversationTask } from "../useTaskConversationTask";
import {
  collectReports,
  centerItems,
  sourceKey,
  type CenterItem,
  type ReportIndex,
} from "./controlCenterModel";
import { useControlCenterBoard } from "./useControlCenterBoard";
import { useTaskRuns } from "./useTaskRuns";
import { TaskAdvance } from "./TaskAdvance";
import {
  AgentCapacity,
  TaskResources,
  useTaskPriorities,
  useOwnerStates,
} from "./TaskResources";
import { DecisionEvidence } from "./DecisionEvidence";
import { DecisionThreadContext } from "./DecisionThreadContext";
import { CenterThumbnail } from './CenterThumbnail';
import MarkdownContent from '../../markdown/MarkdownContent';
import { briefMarkdown, taskBrief } from './TaskBrief';
import { TaskOriginalMessages } from './TaskOriginalMessages';
import { TaskLoadMeter } from './TaskLoadMeter';
import { TaskStudio } from './TaskStudio';
import { useNativeTimeHost } from './TaskTimeSlot';
import { TaskTimeView } from './TaskTimeView';
import { timelineRows } from './timelineRows';
import { TaskStageStrip } from './TaskStageStrip';
import { stageReportsFor } from './stageReportsFor';
import { ReviewQueue } from './ReviewQueue';
import { useHorizontalBrowse } from './useHorizontalBrowse';
import { CenterQuestionContext } from './DecisionPager';
import { CenterSourceLink } from './CenterSourceLinks';
import { useDecisionTrail } from './useDecisionTrail';
import { displayCardMetadata, shortUpdate } from './centerDisplayText';
import "./controlCenter.css";

type View = { mode: "closed" | "board" } | { mode: "focus"; key: string };
type Seen = Record<string, { signal: string; version: number }>;
function readSeen(key: string): Seen {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([k, v]) =>
          /^(task|decision):/.test(k) &&
          v &&
          typeof v.signal === "string" &&
          typeof v.version === "number",
      ),
    );
  } catch {
    return {};
  }
}
function stamp(iso: string) {
  const date = new Date(iso);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString("zh-CN", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";
}
function iconFor(state: CenterItem["state"]) {
  return state === "running"
    ? Activity
    : state === "decision" || state === "human"
      ? Inbox
      : state === "done"
        ? Check
        : state === "unclaimed"
          ? Circle
          : Clock3;
}
function StateLabel({ item, label }: { item: CenterItem; label?: string }) {
  const Icon = iconFor(item.state);
  return (
    <Badge appearance="soft" variant={item.state==='running'?'busy':item.state==='decision'||item.state==='human'?'warning':item.state==='done'?'success':'muted'}>
      <Icon size={12} aria-hidden="true" />
      {label ?? item.stateLabel}
    </Badge>
  );
}
function canInterrupt() {
  const el = document.activeElement;
  if (
    document.hidden ||
    document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not(.cc-shell)')
  )
    return false;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    return !el.value.trim();
  return !(
    el instanceof HTMLElement &&
    el.isContentEditable &&
    el.textContent?.trim()
  );
}
export function TaskControlCenter({
  serverId,
  userId,
  handle,
}: {
  serverId: string;
  userId: string;
  handle: string;
}) {
  const storageKey = \`raft.controlCenter.handled.v1.\${serverId}.\${userId}\`;
  const [seen, setSeen] = useState<Seen>(() => readSeen(storageKey));
  // New arrivals interrupt once. Previously reported work stays in the board; open decisions surface on first visit.
  const [initialSince] = useState(() => {
    const now = Date.now();
    try {
      const key = storageKey + ".start";
      const saved = Number(localStorage.getItem(key));
      if (saved > 0 && saved <= now) return saved;
      localStorage.setItem(key, String(now));
      return now;
    } catch {
      return now;
    }
  });
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const trail = useDecisionTrail(serverId,userId,decisions);
  const [reports, setReports] = useState<ReportIndex>(() => new Map());
  const nativeTimeHost=useNativeTimeHost();
  const [boardTab,setBoardTab]=useState<'tasks'|'time'|'people'|'history'>('tasks');
  const [selectedByTime,setSelectedByTime]=useState<string|null>(null);
  const board = useControlCenterBoard(serverId,Boolean(nativeTimeHost)||boardTab==='time');
  const priorities = useTaskPriorities(serverId, userId, board.tasks);
  const openTask = useOpenTask();
  const host=useCenterWorkspaceSlot();
  const location=useLocation();
  const activity = Boolean(useMatch('/s/:serverSlug/activity/*')) && !['open','thread','task','msg'].some(k=>new URLSearchParams(location.search).has(k));
  const [fullScreen,setFullScreen]=useState(()=>new URLSearchParams(location.search).get('center')==='focus');
  const fullTrigger=useRef<HTMLElement|null>(null);
  function enterFullScreen(){if(!fullScreen)fullTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setFullScreen(true);}
  const [view, setView] = useState<View>(
    activity ? { mode: "board" } : { mode: "closed" },
  );
  const runtimeTasks = useMemo(
    () =>
      board.tasks.map((t) =>
        t.sourceRecorded !== false && t.sourceMessageId
          ? {
              ...t,
              sourceThreadId: reports.get(
                sourceKey(t.channelId, t.sourceMessageId),
              )?.channelId,
            }
          : t,
      ),
    [board.tasks, reports],
  );
  const ownerStates=useOwnerStates(serverId,(view.mode!=='closed'||Boolean(nativeTimeHost))&&board.status==='ready');
  function ownerUnavailable(t: CenterItem['task']) {
    return Boolean(t && t.status!=='done' && t.status!=='closed' && t.claimedByType==='agent' && t.claimedById && ownerStates.get(t.claimedById)==='unavailable');
  }
  const runs = useTaskRuns(
    runtimeTasks,
    (view.mode !== "closed"||Boolean(nativeTimeHost)) && board.status === "ready",
  );
  const [all, setAll] = useState(()=>{try{return localStorage.getItem(storageKey+'.scope')!=='mine';}catch{return true;}});
  const [pendingOnly,setPendingOnly]=useState(false);
  const [detailTab,setDetailTab]=useState<'work'|'source'>('work');
  const [pausedSignals, setPausedSignals] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [expandReports, setExpandReports] = useState(() => {
    try {
      return localStorage.getItem(storageKey + ".expandReports") === "true";
    } catch {
      return false;
    }
  });
  const [, wake] = useState(0);
  const routeKey=location.pathname+location.search;
  const previousRoute=useRef(routeKey);
  const openCenter=useCallback(()=>{
    enterFullScreen();
    if(trail.lastId && trail.ids.includes(trail.lastId) && (!decisions.length || decisions.some(d=>d.id===trail.lastId)))setView({mode:'focus',key:\`decision:\${trail.lastId}\`});
    else if(decisions.length)setView({mode:'focus',key:\`decision:\${decisions[0].id}\`});
    else setView({mode:'board'});
  },[trail.lastId,trail.ids,fullScreen,decisions]);
  useEffect(()=>{window.addEventListener(OPEN_CENTER_EVENT,openCenter);return()=>window.removeEventListener(OPEN_CENTER_EVENT,openCenter);},[openCenter]);
  useEffect(
    () =>
      watchPendingDecisions(userId, handle, serverId, setDecisions, (hits) =>
        setReports((r) => collectReports(r, hits)),
      ),
    [userId, handle, serverId],
  );
  useEffect(() => {
    const resume = () => wake((n) => n + 1);
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) setSeen(readSeen(storageKey));
    };
    window.addEventListener("storage", sync);
    document.addEventListener("focusout", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener("storage", sync);
      document.removeEventListener("focusout", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [storageKey]);
  const items = useMemo(
    () => centerItems(board.tasks, reports, decisions, runs, userId),
    [board.tasks, reports, decisions, runs, userId],
  );
  const autoItems = items.filter(
    (item) =>
      item.relevant &&
      item.signal &&
      (item.decision ||
        (board.status === "ready" && item.version >= initialSince)) &&
      (!seen[item.key] ||
        seen[item.key].version < item.version ||
        (seen[item.key].version === item.version &&
          seen[item.key].signal !== item.signal)),
  );
  autoItems.sort((a, b) => priorities.compare(a.task?.id, b.task?.id));
  const next = autoItems.find(
    (i) =>
      !pausedSignals.has(\`\${i.key}/\${i.signal}\`) &&
      (i.decision ||
        (i.state === "human" && i.task?.claimedById === userId) ||
        expandReports),
  );
  const historyItems=useMemo(()=>centerItems(board.tasks,reports,[...trail.reviewed.values()],runs,userId).filter(i=>i.decision),[board.tasks,reports,trail.reviewed,runs,userId]);
  const current = view.mode==='focus' ? items.find(i=>i.key===view.key) ?? historyItems.find(i=>i.key===view.key) : undefined;
  const answered=Boolean(current?.decision && trail.reviewed.has(current.decision.id));
  const focusDecision=useCallback((id:string)=>setView({mode:'focus',key:\`decision:\${id}\`}),[]);
  const activeId=current?.decision?.id;
  useEffect(()=>setDetailTab('work'),[current?.key]);
  useEffect(()=>{if(activeId && trail.lastId!==activeId)trail.remember(activeId);},[activeId,trail.lastId,trail.remember]);
  const cardMetadata=useMemo(()=>current?.decision ? displayCardMetadata(current.decision.metadata) : undefined,[current?.decision?.metadata]);
  const byTask = new Map<string, CenterItem[]>();
  for (const i of items) {
    if (!i.task || !i.decision) continue;
    const siblings = byTask.get(i.task.id) ?? [];
    siblings.push(i);
    byTask.set(i.task.id, siblings);
  }
  const siblings = current?.task ? byTask.get(current.task.id) ?? [] : [];
  const full = useTaskConversationTask({
    taskId: current?.task?.id,
    parentChannelId: current?.task?.channelId,
  });
  const task =
    full?.id === current?.task?.id ? (full ?? current?.task) : current?.task;
  useEffect(() => {
    if (view.mode === "focus") {
      if (
        !current &&
        (view.key.startsWith("decision:") || board.status === "ready")
      )
        setView({ mode: "board" });
      return;
    }
    if (host && previousRoute.current===routeKey && next && canInterrupt()) {
      const resume=autoItems.find(i=>i.decision?.id===trail.lastId && !pausedSignals.has(\`\${i.key}/\${i.signal}\`));
      setView({mode:'focus',key:resume?.key??next.key});
    }
  });
  useEffect(()=>{
    if(previousRoute.current===routeKey)return;
    previousRoute.current=routeKey;
    setFullScreen(new URLSearchParams(location.search).get('center')==='focus');
    setPausedSignals(new Set(autoItems.map(i=>\`\${i.key}/\${i.signal}\`)));
    setView({mode:activity?'board':'closed'});
  },[routeKey,activity,autoItems]);
  const acknowledge = useCallback(
    (item?: CenterItem) => {
      if (!item?.signal) return;
      setSeen((old) => {
        const merged = {...old};
        for (const [id, record] of Object.entries(readSeen(storageKey))) {
          if (!merged[id] || merged[id].version <= record.version) merged[id] = record;
        }
        if (!merged[item.key] || merged[item.key].version <= item.version) {
          merged[item.key] = {signal:item.signal,version:item.version};
        }
        const kept = Object.fromEntries(
          Object.entries(merged).filter(
            ([, v]) => v.version > Date.now() - 32 * 86400000,
          ),
        );
        try {
          localStorage.setItem(storageKey, JSON.stringify(kept));
        } catch {}
        return kept;
      });
    },
    [storageKey],
  );
  useEffect(
    () =>
      subscribeMessageUpdated((message) => {
        if (
          message.actionMetadata?.kind !== "action-card" ||
          message.actionMetadata.state !== "executed"
        )
          return;
        const item = items.find((i) => i.decision?.id === message.id);
        if(item && view.mode==='focus' && view.key===item.key){
          const at=trail.ids.indexOf(message.id);
          const after=[...trail.ids.slice(at+1),...trail.ids.slice(0,Math.max(0,at))];
          const following=after.find(id=>decisions.some(d=>d.id===id));
          if(following)focusDecision(following); else setView({mode:'board'});
        }
        if (!item?.task) return;
        const key = \`task:\${item.task.id}\`,
          version = Date.now();
        acknowledge({ ...item, key, signal: "answered", version });
      }),
    [items, acknowledge, view, trail.ids, decisions,focusDecision],
  );
  function back(mode: "closed" | "board") {
    if(mode==='closed')setFullScreen(false);
    acknowledge(current);
    setPausedSignals(new Set(autoItems.map((i) => \`\${i.key}/\${i.signal}\`)));
    setView({ mode });
  }
  function advance(item: CenterItem) {
    acknowledge({...item,signal:'replied',version:Date.now()});
    setView({ mode: "board" });
  }
  const returnRef = useRef<HTMLElement | null>(null);
  const shell = useRef<HTMLElement>(null);
  const browse=useHorizontalBrowse(stepReview);
  function stepReview(direction:number){if(!activeId)return;const pos=trail.ids.indexOf(activeId);const id=pos>=0?trail.ids[pos+direction]:null;if(id)focusDecision(id);}
  const showing = view.mode !== "closed";
  useEffect(() => {
    if (!showing) return;
    const focus = document.activeElement;
    returnRef.current = focus instanceof HTMLElement ? focus : null;
    shell.current?.focus({ preventScroll: true });
    return () => {
      if (returnRef.current?.isConnected)
        returnRef.current.focus({ preventScroll: true });
    };
  }, [showing]);
  useLayoutEffect(()=>{
    const el=shell.current;
    if(!el||!showing||fullScreen)return;
    const nav=el.ownerDocument.querySelector<HTMLElement>('[data-testid="mobile-tab-bar"]');
    const measure=()=>{
      const box=el.getBoundingClientRect(),bar=nav?.getBoundingClientRect();
      const overlap=bar&&bar.width>0&&bar.height>0&&bar.right>box.left&&bar.left<box.right?Math.max(0,Math.min(box.bottom,bar.bottom)-Math.max(box.top,bar.top)):0;
      el.style.setProperty('--cc-nav-overlap',\`\${Math.ceil(overlap)}px\`);
    };
    measure();const observer=new ResizeObserver(measure);observer.observe(el);if(nav)observer.observe(nav);
    window.addEventListener('resize',measure);
    return()=>{observer.disconnect();window.removeEventListener('resize',measure);el.style.removeProperty('--cc-nav-overlap');};
  },[showing,fullScreen,host,routeKey]);
  const fullHost=host?.node.closest<HTMLElement>('[role="dialog"],dialog[open]')??host?.node.closest<HTMLElement>('[data-testid="task-thread-modal"]')??document.body;
  useLayoutEffect(()=>{
    if(!fullScreen||!showing||!host)return;
    const workspace=document.querySelector<HTMLElement>('[data-slot="app-shell-root"]');
    const previousInert=workspace?.inert;
    const translate=fullHost.style.getPropertyValue('translate');
    const priority=fullHost.style.getPropertyPriority('translate');
    if(fullHost===document.body && workspace)workspace.inert=true;
    else if(fullHost!==document.body){
      fullHost.dataset.centerFullParent='true';
      // The native dialog's layered !important translate normally centers it.
      // Full focus uses the viewport origin, then restores the original positioning.
      fullHost.style.setProperty('translate','none','important');
    }
    shell.current?.focus({preventScroll:true});
    return()=>{
      if(fullHost===document.body && workspace)workspace.inert=previousInert??false;
      else if(fullHost!==document.body){
        delete fullHost.dataset.centerFullParent;
        if(translate)fullHost.style.setProperty('translate',translate,priority);else fullHost.style.removeProperty('translate');
      }
      if(fullTrigger.current?.isConnected)fullTrigger.current.focus({preventScroll:true});
    };
  },[fullScreen,showing,fullHost,host]);
  const uniqueSource=(item:CenterItem)=>{const task=item.task;const source=task?.sourceMessageId??task?.hostMessageId;return Boolean(source && task && task.sourceRecorded!==false && board.status==='ready' && board.tasks.filter(t=>t.channelId===task.channelId&&t.sourceRecorded!==false&&(t.sourceMessageId??t.hostMessageId)===source).length===1);};
  const taskLoad=(item:CenterItem)=>{
    const t=item.task,workers=t?runs.get(t.id):undefined;
    const activeRuns=workers?.length??0;
    const owner=t?.claimedByType==='agent'&&t.claimedById?ownerStates.get(t.claimedById):undefined;
    return {activeRuns,confirmed:activeRuns>0||owner==='idle'||item.state==='done',availability:!activeRuns&&owner==='unavailable'?'offline' as const:undefined};
  };
  const filtered = items.filter((i) => all || i.relevant);
  function awaiting(i:CenterItem) {
    const receipt=seen[i.key];
    return Boolean(i.task && !i.decision && i.state!=='running' && i.state!=='done' && receipt && (['answered','replied'].includes(receipt.signal) || (i.state==='human' && receipt.signal===i.signal && Boolean(i.signal))) && receipt.version>=i.version);
  }
  function stateText(i: CenterItem) { return awaiting(i) ? (seen[i.key]?.signal==='replied'||seen[i.key]?.signal==='answered'?'已回复，等待新进展':'已看，等待新进展') : i.stateLabel; }
  const minute=Math.floor(Date.now()/60000);
  const timeRows=useMemo(()=>timelineRows(items,minute*60000),[items,minute]);
  const timeOrder=new Map(timeRows.map((t,index)=>[t.id,index]));
  const rows=filtered.filter(i=>!i.decision||!i.task||byTask.get(i.task.id)?.[0].key===i.key).sort((a,b)=>Number(Boolean(b.decision))-Number(Boolean(a.decision)) || priorities.compare(a.task?.id,b.task?.id) || (timeOrder.get(a.task?.id??'')??Infinity)-(timeOrder.get(b.task?.id??'')??Infinity));
  const openTimelineTask=(id:string)=>{const item=items.find(i=>i.task?.id===id);if(!item)return;setBoardTab('tasks');setPendingOnly(false);setAll(true);setSelectedByTime(item.key);if(item.decision)focusDecision(item.decision.id);};
  const nativeTimeline=nativeTimeHost?createPortal(<TaskTimeView tasks={timeRows} onOpenTask={id=>{const task=board.tasks.find(t=>t.id===id);if(task)nativeTimeHost.open(task);}}/>,nativeTimeHost.node):null;
  const lane=(i:CenterItem)=>i.decision||(i.state==='human'&&i.task?.claimedById===userId&&!awaiting(i))?'待你处理':i.state==='done'?'已完成':i.state==='running'?'正在推进':'其余在办';
  const studioRows=pendingOnly?rows.filter(i=>lane(i)==='待你处理'):rows;
  if (!host) return nativeTimeline;
  if(!showing && host.kind==='task-detail')return nativeTimeline;
  if(!showing && host.kind==='side' && /\\/(?:channel|dm)\\//.test(location.pathname))return nativeTimeline;
  if (!showing)
    return <>{nativeTimeline}{createPortal(
      <Button
        className="cc-launch"
        size="md" variant="outline" type="button"
        onClick={openCenter}
        aria-label="打开任务中控台"
      >
        <LayoutGrid size={15} />
        任务中控台{autoItems.length > 0 && <span className="font-mono text-mono-meta">{autoItems.length}</span>}
      </Button>,host.node
    )}</>;
  return <>{nativeTimeline}{createPortal(
    <section
      className="cc-shell"
      role={fullScreen?'dialog':'region'} aria-modal={fullScreen||undefined} data-fullscreen={fullScreen||undefined} tabIndex={-1} ref={shell}
      aria-label="任务中控台"
      data-testid="task-control-center"
      {...(activeId?browse:{})}
      onKeyDown={(e) => {
        if(e.defaultPrevented||useImageLightboxStore.getState().isOpen||Array.from(document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"]')).some(dialog=>!dialog.contains(shell.current)))return;
        if(activeId && !e.altKey&&!e.ctrlKey&&!e.metaKey && (e.key==='ArrowLeft'||e.key==='ArrowRight')&&!(e.target as HTMLElement).closest('input,textarea,select,form,[role=radio],[contenteditable=true]')){e.preventDefault();stepReview(e.key==='ArrowLeft'?-1:1);return;}
        if (e.key === 'Escape') {
          e.stopPropagation();
          back(fullScreen?'closed':view.mode==='focus'?'board':'closed');
        }
      }}
    >
      <PanelSectionHeader data-tab-root-bar="" className={fullScreen?"cc-panel-head frame-decor-top":"cc-panel-head"}>
        <PanelHeaderContent><PanelTitle render={<h1>{view.mode==='focus'?'任务进展':fullScreen?'中控台':'任务图板'}</h1>} />{view.mode==='board'&&<span className="font-mono text-mono-meta text-foreground-hint">{rows.length} 项</span>}</PanelHeaderContent>
        <PanelActions>
          {!fullScreen&&<Button type="button" variant="ghost" size="sm" onClick={enterFullScreen} aria-label="进入全屏中控台">全屏</Button>}
          {view.mode==='focus' && <Button type="button" variant="ghost" size="sm" onClick={()=>setDetailTab(t=>t==='work'?'source':'work')}>{detailTab==='work'?'详情':'返回任务'}</Button>}
          {view.mode === "focus" && (
            <Button type="button" variant="ghost" size="md" onClick={() => back("board")}>
              <ArrowLeft aria-hidden="true" />返回队列
              {decisions.length > 1 && <span className="font-mono text-mono-meta">{decisions.length}</span>}
            </Button>
          )}
          {fullScreen?<Button type="button" variant="ghost" size="sm" aria-label="收起中控台" onClick={()=>back('closed')}><X aria-hidden="true"/>退出专注</Button>:<PanelAction onClick={()=>back('closed')} aria-label="收起中控台"><X aria-hidden="true"/></PanelAction>}
        </PanelActions>
      </PanelSectionHeader>
      {view.mode==='focus' && activeId && <ReviewQueue ids={trail.ids} selected={activeId} onSelect={focusDecision} answered={answered}/>}
      {view.mode === "focus" && current && (
        <main
          className={\`cc-work\${current.decision ? " cc-review" : ""}\`}
          key={current.key}
          data-testid="center-focus" data-pane={detailTab}
        >
          <div className="cc-meta">
            {current.task?.channelName || shortUpdate(current.place)}
            {current.decision?<StateLabel item={current} label={answered?'已答 · 可回看':stateText(current)} />:<TaskLoadMeter input={taskLoad(current)} inspect/>}
          </div>
          <h2 className="cc-task-title text-headline font-bold text-foreground">{shortUpdate(current.decision?current.title:current.task?.title || current.title)}</h2>
          <div className="cc-columns">
            <div className="cc-doc">
              {current.decision ? <DecisionEvidence decision={current.decision} task={task}/> : <CenterThumbnail item={current} expanded/>}
              {task && detailTab==='source'&&<TaskStageStrip task={task} reports={stageReportsFor(current)} variant="detail"/>}
              {task&&!current.decision&&<TaskOriginalMessages task={task} report={current.report} uniqueSource={uniqueSource(current)}/>}
              {current.report && (current.decision||detailTab==='source') && (
                <section className="cc-section">
                  <h2>最近进展</h2>
                  <div className="cc-rich-text"><MarkdownContent source={detailTab==='source'?briefMarkdown(current.report.content):taskBrief(current.report.content,'').progress}/></div>
                  <CenterSourceLink item={{channelId:current.report.channelId,messageId:current.report.id,label:"查看这条进展"}}/>
                  <small>
                    {current.report.senderName} ·{" "}
                    {stamp(current.report.createdAt)}
                  </small>
                </section>
              )}
              {detailTab==='source' && current.decision && <DecisionThreadContext decision={current.decision}/>}
              {task && !current.decision && !current.report && (
                <p className="cc-empty">暂未取得这项任务的进展回复。</p>
              )}
            </div>
            <div className="cc-command">
              {current.decision && (
                <section className="cc-section cc-card">
                  <h2>{answered?'已答记录':'现在要决定'}</h2>
                  {siblings.length > 1 && <label className="cc-questions">本任务的待拍板项<select value={current.key} onChange={event=>setView({mode:'focus',key:event.target.value})}>{siblings.map(i=><option key={i.key} value={i.key}>{i.title}</option>)}</select></label>}
                  <CenterQuestionContext.Provider value={detailTab==='work'}><ActionCard
                    key={current.decision.id}
                    messageId={current.decision.id}
                    channelId={current.decision.channelId}
                    parentChannelId={current.decision.parentChannelId}
                    metadata={cardMetadata ?? current.decision.metadata}
                  /></CenterQuestionContext.Provider>
                </section>
              )}
              {task && !current.decision && (
                <section className="cc-section">
                  <h2>推进这件事</h2>
                  <TaskAdvance
                    task={task}
                    onAdvanced={() => advance(current)}
                  />
                </section>
              )}
              {task && (
                <details className="cc-allocation">
                  <summary>{ownerUnavailable(task) ? '负责人暂不可用 · 查看交接' : '优先顺序与负责人'}</summary>
                  <TaskResources task={task} report={current.report} priorities={priorities} />
                </details>
              )}
            </div>
          </div>
          <footer className="cc-actions">
            {current.task && (
              <Button variant="outline" size="md" type="button" onClick={() => { back("closed"); openTask(current.task!); }}>
                打开原任务<ArrowUpRight aria-hidden="true" />
              </Button>
            )}
            <Button type="button" variant="ghost" size="md" onClick={() => back("board")}>
              {current.decision && !answered ? "稍后决定" : "已看，回到队列"}
            </Button>
          </footer>
        </main>
      )}
        <main className="cc-board" hidden={view.mode==='focus' && !!current} data-testid="center-board">
          <div className="cc-boardhead">
            <SegmentedControl value={boardTab} onValueChange={v=>setBoardTab(v as typeof boardTab)} aria-label="中控台视图">
              <SegmentedControlItem value="tasks"><SegmentedControlLabel>任务</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="time"><SegmentedControlLabel>时间</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="people"><SegmentedControlLabel>人员</SegmentedControlLabel></SegmentedControlItem>
              <SegmentedControlItem value="history"><SegmentedControlLabel>已答</SegmentedControlLabel></SegmentedControlItem>
            </SegmentedControl>
            {boardTab==='tasks' && <select aria-label="任务范围" className="cc-scope" value={pendingOnly?'pending':all?'all':'mine'} onChange={e=>{const v=e.target.value;setPendingOnly(v==='pending');if(v!=='pending'){setAll(v==='all');try{localStorage.setItem(storageKey+'.scope',v);}catch{}}}}><option value="all">全部可见</option><option value="mine">与我相关</option><option value="pending">待你处理</option></select>}
          </div>
          {board.status === 'loading' && <p role="status">正在读取任务…</p>}
          {board.status === 'stale' && <p role="status">任务列表暂未同步，正在重试。</p>}
          {boardTab==='tasks'&&<TaskStudio workersOf={i=>i.task?runs.get(i.task.id)??[]:[]} uniqueSource={uniqueSource} taskLoad={taskLoad} initialKey={selectedByTime} openDecisionOnPick={fullScreen} items={studioRows} storageKey={storageKey+'.selected'} open={i=>setView({mode:'focus',key:i.key})} stateText={stateText} rankOf={priorities.rankOf}/>}
          {boardTab==='time'&&<div className="cc-secondary"><TaskTimeView tasks={timeRows} onOpenTask={openTimelineTask}/></div>}
          {boardTab==='people'&&<div className="cc-secondary"><AgentCapacity serverId={serverId} tasks={board.tasks} runs={runs} boardStatus={board.status}/>
            <label className="cc-livemode text-caption text-foreground-muted"><Checkbox checked={expandReports} onCheckedChange={v=>{setExpandReports(v);try{localStorage.setItem(storageKey+'.expandReports',String(v));}catch{}}}/>与我相关的新进展也自动展开</label></div>}
          {boardTab==='history'&&(historyItems.length?<TaskStudio workersOf={i=>i.task?runs.get(i.task.id)??[]:[]} uniqueSource={uniqueSource} taskLoad={taskLoad} openDecisionOnPick={fullScreen} items={historyItems} storageKey={storageKey+'.history'} open={i=>focusDecision(i.decision!.id)} stateText={()=> '已答 · 可回看'} rankOf={()=>null}/>:<p className="cc-empty">还没有可回看的已答记录。</p>)}
          {board.status === "ready" && !filtered.length && (
            <p className="cc-empty">
              {all
                ? "当前没有可见的任务或拍板项。"
                : "当前没有与你相关的任务或拍板项。"}
            </p>
          )}
        </main>
    </section>,fullScreen?fullHost:host.node
  )}</>;
}
`],
  ["components/task/controlCenter/TaskResources.tsx", "da3aea9b97fa3f93e240546340c4b6edfdc35e0de5ef3125a0130f8392b3406b", `import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@botiverse/raft-ui";
import { AgentAvatar } from "../../agent/PixelAvatar";
import api from "../../../api/client";
import {
  connectedSocketServerId,
  getSocket,
  onSocketCreated,
} from "../../../api/socket";
import { isSendAlreadyEchoed } from "../../../features/composer/echoedSend";
import { useServerPermissions } from "../../../hooks/useServerPermissions";
import { useAgentActivitySubscription } from "../../../store/agentActivitySubscriptions";
import {
  isAgentInMemberLists,
  selectAgentDisplayState,
  useAgentCurrentActivityState,
  useAgentDisplayState,
  useAgentStore,
  type Agent,
} from "../../../store/agentStore";
import { useAuthStore } from "../../../store/authStore";
import { useMessageStore } from "../../../store/messageStore";
import {
  getPresenceClockNowMs,
  subscribePresenceClock,
} from "../../../store/presenceClock";
import {
  TASK_V2_CONVERSATIONS_FLAG_KEY,
  useServerFeatureFlag,
} from "../../../store/serverFeatureFlags";
import { useServerStore } from "../../../store/serverStore";
import { useTaskStore, type Task } from "../../../store/taskStore";
import { authorizeTaskAction } from "@botiverse/raft-shared";
import { TaskLoadMeter } from "./TaskLoadMeter";
import { TaskDeadline } from "./TaskDeadline";
import { deadlineFactsFor } from "./deadlineFactsFor";
import { useStoredChannel } from "../../../store/useStoredChannel";
import { isJointChannelReadOnly } from "../../../utils/jointChannelLimit";
import { readinessHolds } from "../../../utils/readinessCopy";
import {
  directTaskConversationChannelId,
  opensAsTaskConversation,
} from "../../../utils/taskConversation";
import { canWriteTasksInChannel } from "../taskChannelWrite";
import TaskProperties from "../TaskProperties";
import {
  capacityState,
  mapAgentWork,
  movePriority,
  openTask,
  readPriorityIds,
  type AgentWork,
  type PriorityMove,
} from "./taskResourceModel";

const PRIORITIES_CHANGED = "raft:control-center-priorities";
const emptySnapshot = () => null;

/** A one-based rank for explicitly prioritised, visible open tasks. Equal ranks retain the caller's order. */
export function useTaskPriorities(
  serverId: string,
  userId: string,
  tasks: readonly Task[],
) {
  const key = \`raft.controlCenter.priorities.v1.\${JSON.stringify([serverId, userId])}\`;
  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);
  const subscribe = useCallback(
    (changed: () => void) => {
      const storage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) changed();
      };
      window.addEventListener("storage", storage);
      window.addEventListener(PRIORITIES_CHANGED, changed);
      return () => {
        window.removeEventListener("storage", storage);
        window.removeEventListener(PRIORITIES_CHANGED, changed);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(subscribe, getSnapshot, emptySnapshot);
  const openIds = useMemo(
    () => new Set(tasks.filter(openTask).map((t) => t.id)),
    [tasks],
  );
  const ranks = useMemo(
    () =>
      new Map(
        readPriorityIds(raw)
          .filter((id) => openIds.has(id))
          .map((id, i) => [id, i + 1]),
      ),
    [raw, openIds],
  );
  const rankOf = (id?: string): number | null =>
    id ? (ranks.get(id) ?? null) : null;
  function compare(a?: string, b?: string): number {
    return (rankOf(a) ?? ranks.size + 1) - (rankOf(b) ?? ranks.size + 1);
  }
  function move(id: string, direction: PriorityMove): boolean {
    if (!serverId || !userId || !openIds.has(id)) return false;
    try {
      const latest = readPriorityIds(window.localStorage.getItem(key));
      window.localStorage.setItem(
        key,
        JSON.stringify(movePriority(latest, openIds, id, direction)),
      );
      window.dispatchEvent(new Event(PRIORITIES_CHANGED));
      return true;
    } catch {
      return false;
    }
  }
  return { serverId, userId, rankOf, compare, count: ranks.size, move };
}
export type TaskPriorities = ReturnType<typeof useTaskPriorities>;

/** Resolve the same local destination as the original task dialog, only on explicit send. */
async function priorityNoteDestination(
  task: Task,
  joint: boolean,
  taskV2: boolean,
): Promise<string> {
  if (opensAsTaskConversation(task, taskV2)) {
    const direct = !joint && directTaskConversationChannelId(task);
    if (direct) return direct;
    const { data } = await api.post(\`/tasks/\${task.id}/conversation\`);
    if (
      typeof data?.conversationChannelId === "string" &&
      data.conversationChannelId
    )
      return data.conversationChannelId;
  } else if (!task.isLegacy && task.messageId) {
    const { data } = await api.post(\`/channels/\${task.channelId}/threads\`, {
      parentMessageId: task.messageId,
    });
    if (typeof data?.threadChannelId === "string" && data.threadChannelId)
      return data.threadChannelId;
  }
  throw new Error("Task discussion unavailable");
}

function PriorityNote({
  task,
  rank,
  serverId,
  userId,
  joint,
}: {
  task: Task;
  rank: number | null;
  serverId: string;
  userId: string;
  joint: boolean;
}) {
  const taskV2 = useServerFeatureFlag(TASK_V2_CONVERSATIONS_FLAG_KEY).enabled;
  const message =
    rank === null
      ? "这项任务目前未列入我的优先队列。"
      : \`我把这项任务列在我的优先队列第 \${rank} 位，请按这个顺序安排。\`;
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    message: string;
    posted: boolean;
  } | null>(null);
  const pending = useRef(false);
  const lastAttempt = useRef<{ message: string; randomId: string } | null>(
    null,
  );
  const posted = receipt?.message === message && receipt.posted;
  async function send() {
    if (pending.current || posted) return;
    pending.current = true;
    setBusy(true);
    setReceipt(null);
    let destination: string | undefined;
    try {
      const epoch = useServerStore.getState().serverEpoch;
      const sameViewer = () =>
        useAuthStore.getState().user?.id === userId &&
        useServerStore.getState().current?.id === serverId &&
        useServerStore.getState().serverEpoch === epoch;
      if (!sameViewer()) throw new Error("Task viewer changed");
      destination = await priorityNoteDestination(task, joint, taskV2);
      if (!sameViewer()) throw new Error("Task viewer changed");
      const attempt =
        lastAttempt.current?.message === message
          ? lastAttempt.current
          : { message, randomId: crypto.randomUUID() };
      lastAttempt.current = attempt;
      await useMessageStore
        .getState()
        .sendMessage(
          destination,
          message,
          undefined,
          undefined,
          undefined,
          attempt.randomId,
        );
      setReceipt({ message, posted: true });
    } catch {
      const attempt = lastAttempt.current;
      const echoed =
        !!destination &&
        attempt?.message === message &&
        isSendAlreadyEchoed(destination, attempt.randomId);
      setReceipt({ message, posted: echoed });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-callout">
        向原任务说明优先级
      </summary>
      <blockquote className="cc-copy mt-2 border-l-2 border-line-seam pl-3">
        {message}
      </blockquote>
      <div className="cc-actions">
        <Button variant="outline" size="md" type="button" disabled={busy || posted} onClick={send}>
          {busy ? "正在发送…" : "将这条消息发到原任务"}
        </Button>
      </div>
      {receipt?.message === message && (
        <p role="status" className="cc-state mt-2">
          {receipt.posted ? "已发到原任务讨论。" : "未能确认发送，请重试。"}
        </p>
      )}
    </details>
  );
}

/** Focus view for a task or a task-backed decision. Mount outside a clickable board tile. */
export function TaskResources({
  task,
  priorities,
  report,
}: {
  task: Task;
  priorities: TaskPriorities;
  report?:import("./controlCenterModel").Report;
}) {
  const currentServer = useServerStore((s) => s.current?.id);
  const currentUser = useAuthStore((s) => s.user?.id);
  const parent = useStoredChannel(task.channelId);
  const { capabilities, role } = useServerPermissions();
  const amendTask=useTaskStore(s=>s.amendTask);
  const [saveError, setSaveError] = useState<string | null>(null);
  if (
    currentServer !== priorities.serverId ||
    currentUser !== priorities.userId
  )
    return null;
  const active = openTask(task);
  const rank = priorities.rankOf(task.id);
  const writable =
    !task.isLegacy &&
    !task.readOnlyReason &&
    !!parent &&
    canWriteTasksInChannel(parent) &&
    !isJointChannelReadOnly(parent) &&
    (parent.type === "dm" || !!parent.loungeAgentId || parent.joined === true);
  const canAssign =
    writable &&
    task.status !== "done" &&
    (capabilities.assignTasks || role === "guest");
  function change(move: PriorityMove) {
    setSaveError(priorities.move(task.id, move) ? null : task.id);
  }
  return (
    <>
      <TaskDeadline task={task} {...deadlineFactsFor({task,report})} nowMs={Date.now()} amendTask={amendTask} canAmend={role!=="guest" && authorizeTaskAction({action:"amend",canReadChannel:true,canWriteChannel:writable,readOnlyReason:task.readOnlyReason})}/>
      {active && (
        <section className="cc-section" aria-label="我的优先顺序">
          <h2>我的优先顺序</h2>
          <p className="cc-state" aria-live="polite">
            {rank === null ? "未列入优先队列" : \`优先队列第 \${rank} 位\`} ·
            仅保存在这台设备
          </p>
          <div className="cc-actions">
            {rank !== 1 && (
              <Button variant="outline" size="md" type="button" onClick={() => change("first")}>
                排到第一位
              </Button>
            )}
            {rank !== null && (
              <>
                <Button variant="outline" size="md"
                  type="button"
                  disabled={rank === 1}
                  onClick={() => change("up")}
                >
                  上移一位
                </Button>
                <Button variant="outline" size="md"
                  type="button"
                  disabled={rank === priorities.count}
                  onClick={() => change("down")}
                >
                  下移一位
                </Button>
                <Button variant="outline" size="md" type="button" onClick={() => change("remove")}>
                  移出优先队列
                </Button>
              </>
            )}
          </div>
          {saveError === task.id && (
            <p role="alert" className="cc-state">
              无法保存顺序，请检查浏览器存储权限。
            </p>
          )}
          {writable && (
            <PriorityNote
              key={JSON.stringify([
                priorities.serverId,
                priorities.userId,
                task.id,
              ])}
              task={task}
              rank={rank}
              joint={parent?.type === "joint"}
              serverId={priorities.serverId}
              userId={priorities.userId}
            />
          )}
        </section>
      )}
      <section className="cc-section" aria-label="任务负责人">
        <h2>任务负责人</h2>
        {canAssign ? (
          <TaskProperties key={task.id} task={task} />
        ) : (
          <p className="cc-state">
            {task.claimedById
              ? \`\${task.claimedByType === "agent" ? "Agent" : task.claimedByType === "user" ? "成员" : "负责人"} · \${task.claimedByName || task.claimedById}\`
              : "尚未分配"}
          </p>
        )}
      </section>
    </>
  );
}

function subscribeConnection(changed: () => void) {
  let socket = getSocket();
  const detach = () => {
    socket.off("connect", changed);
    socket.off("disconnect", changed);
  };
  const attach = () => {
    socket.on("connect", changed);
    socket.on("disconnect", changed);
  };
  attach();
  const stop = onSocketCreated((next) => {
    detach();
    socket = next;
    attach();
    changed();
  });
  return () => {
    stop();
    detach();
  };
}

const noSubscription = () => () => {};
/** This is an assignee's availability, not a task execution signal. Only name an
 * outage when a visible, current observation on this server confirms it. */
export function useOwnerStates(serverId: string, enabled: boolean): ReadonlyMap<string,ReturnType<typeof capacityState>> {
  const agents = useAgentStore(s => s.agents);
  const activity = useAgentStore(s => s.agentActivities);
  const observations = useAgentStore(s => s.agentActivityObservedAt);
  const connection = useSyncExternalStore(enabled ? subscribeConnection : noSubscription, connectedSocketServerId, emptySnapshot);
  const now = useSyncExternalStore(enabled ? subscribePresenceClock : noSubscription, getPresenceClockNowMs, getPresenceClockNowMs);
  return useMemo(() => {
    const states=new Map<string,ReturnType<typeof capacityState>>();
    if (!enabled || connection !== serverId) return states;
    const snapshot = useAgentStore.getState();
    for (const agent of agents) {
      if ((agent.serverId && agent.serverId !== serverId) || !isAgentInMemberLists(agent)) continue;
      const state = capacityState({agent, activity:activity[agent.id], observedAt:observations[agent.id],
        display:selectAgentDisplayState(snapshot,agent.id,agent,now), connected:true, now,
        held:readinessHolds(agent.readiness), mappedRuns:0});
      states.set(agent.id,state);
    }
    return states;
  },[enabled,connection,serverId,agents,activity,observations,now]);
}

const CAPACITY_TEXT = {
  busy: "已证实在忙",
  idle: "空闲",
  unavailable: "当前不可用",
  unknown: "未知",
} as const;
function AgentCapacityRow({
  agent,
  work,
  assignments,
  connected,
  now,
  boardReady,
}: {
  agent: Agent;
  work: AgentWork;
  assignments: readonly Task[];
  connected: boolean;
  now: number;
  boardReady: boolean;
}) {
  const display = useAgentDisplayState(agent.id, agent);
  const activity = useAgentCurrentActivityState(agent.id);
  const observedAt = useAgentStore((s) => s.agentActivityObservedAt[agent.id]);
  const state = capacityState({
    agent,
    activity,
    display,
    connected,
    now,
    observedAt,
    held: readinessHolds(agent.readiness),
    mappedRuns: work.running.length,
  });
  const name = agent.displayName || agent.name;
  const tasks = [...work.running];
  return (
    <li className="cc-person" data-capacity={state}>
      <details>
        <summary className="flex cursor-pointer items-center gap-2">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-md">
            <AgentAvatar avatarUrl={agent.avatarUrl} />
          </span>
          <strong className="text-foreground">{name}</strong>
          <TaskLoadMeter scope="person" name={name} input={{confirmed:tasks.length>0||state==='idle',activeRuns:tasks.length,availability:state==='unavailable'?'offline':state==='busy'?'busy':undefined}}/>
        </summary>
        <div className="cc-person-detail"><p className="cc-state">{tasks.length?\`正在推进 \${tasks.length} 项可见任务\`:CAPACITY_TEXT[state]}</p>
          {boardReady && assignments.length>0 && <ul aria-label="负责的任务">{assignments.map(t=><li key={t.id}>{t.title}</li>)}</ul>}
          <p className="cc-state">
            {boardReady
              ? \`负责的可见未结任务 \${work.assigned} 项\`
              : "任务分配待同步"}
          </p>
          {boardReady && state === "busy" && (
            <p className="mt-1 break-words text-callout">
              {tasks.length
                ? \`正在推进 \${tasks.map((task) => \`#\${task.taskNumber} \${task.title}\`).join("、")}\`
                : "当前工作尚未关联到可见任务。"}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}

export interface AgentCapacityProps {
  serverId: string;
  tasks: readonly Task[];
  /** The existing useTaskRuns result, keyed by task id, with agent handles as values. */
  runs: ReadonlyMap<string, readonly string[]>;
  boardStatus: "loading" | "stale" | "ready";
}
function AgentCapacityList({
  serverId,
  tasks,
  runs,
  boardStatus,
}: AgentCapacityProps) {
  const agents = useAgentStore((s) => s.agents);
  const loading = useAgentStore((s) => s.loading);
  const server = useServerStore((s) => s.current?.id);
  const socketServer = useSyncExternalStore(
    subscribeConnection,
    connectedSocketServerId,
    emptySnapshot,
  );
  const now = useSyncExternalStore(
    subscribePresenceClock,
    getPresenceClockNowMs,
    getPresenceClockNowMs,
  );
  const roster = useMemo(
    () =>
      agents.filter(
        (a) =>
          server === serverId &&
          (!a.serverId || a.serverId === serverId) &&
          isAgentInMemberLists(a) &&
          !a.raftbenchService,
      ),
    [agents, serverId, server],
  );
  useAgentActivitySubscription(roster.map((a) => a.id).join(","));
  const work = useMemo(
    () => mapAgentWork(agents, tasks, runs),
    [agents, tasks, runs],
  );
  const byOwner=useMemo(()=>{
    const map=new Map<string,Task[]>();
    for(const task of tasks){if(task.claimedByType!=='agent'||!task.claimedById||!openTask(task)) continue;const group=map.get(task.claimedById)??[];group.push(task);map.set(task.claimedById,group);}
    return map;
  },[tasks]);
  if (!roster.length)
    return (
      <p className="cc-empty" role="status">
        {loading ? "正在读取 Agent…" : "暂无可显示的 Agent 状态。"}
      </p>
    );
  return (
    <ul aria-label="Agent 工作状态">
      {roster.map((agent) => (
        <AgentCapacityRow
          key={agent.id}
          agent={agent}
          work={work.get(agent.id)!}
          assignments={byOwner.get(agent.id)??[]}
          connected={socketServer === serverId}
          now={now}
          boardReady={boardStatus === "ready"}
        />
      ))}
    </ul>
  );
}

/** Board disclosure. Detailed activity is subscribed only while the roster is visible. */
export function AgentCapacity(props: AgentCapacityProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <details open={expanded}
      className="cc-section cc-people"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        Agent 工作状态与任务分配
      </summary>
      {expanded && <AgentCapacityList {...props} />}
    </details>
  );
}
`],
  ["components/task/controlCenter/taskRunMatch.ts", "d7b07a42516999e2029007eda6fafa0ac1e3b76b1168fab5260768bcab16ecdc", `import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import type { Task } from "../../../store/taskStore";

const FRESH_MS = 2 * 60 * 1000;

function uniqueOpenTaskId(matches: readonly Task[]): string | null {
  const task = matches.length === 1 ? matches[0] : null;
  return task && task.status !== 'done' && task.status !== 'closed' ? task.id : null;
}

export interface RunObservation {
  request: number;
  serverTime: number | null;
  hasCurrent: boolean;
  taskId: string | null;
}

/** Client-issued request order is per reader. A late reply must not replace a
 * more recent run or reopen an ended one. Only compare server times to each other. */
export function newestRunObservation<T extends RunObservation>(previous: T | undefined, next: T): T {
  if (!previous) return next;
  if (next.request <= previous.request) return previous;
  if (next.hasCurrent && next.serverTime !== null && previous.serverTime !== null && next.serverTime < previous.serverTime) {
    return { ...previous, request: next.request };
  }
  if (!next.taskId && previous.serverTime !== null && (next.serverTime === null || next.serverTime < previous.serverTime)) {
    return { ...next, serverTime: previous.serverTime };
  }
  return next;
}

export interface TaskRunTarget {
  conversationId: string | null;
  sourceThreadId: string | null;
  sourceMessageId: string | null;
}

export type TaskRunInput = Task & { sourceThreadId?: string | null };

/** The task conversation, or the one recorded source thread. A missing id matches nothing. */
export function taskRunTarget(task: TaskRunInput): TaskRunTarget {
  return {
    conversationId: task.conversationChannelId ?? null,
    sourceThreadId:
      task.sourceRecorded === false ? null : (task.sourceThreadId ?? null),
    sourceMessageId:
      task.sourceRecorded === false ? null : (task.sourceMessageId ?? null),
  };
}

/**
 * Names the one task a running turn belongs to. A hidden, unresolved, stale,
 * disconnected, or ambiguous trigger matches nothing.
 */
export function taskIdForRunningTurn(
  tasks: readonly TaskRunInput[],
  turn: RunningTurnView | undefined,
  now: number,
  connected: boolean,
): string | null {
  if (!connected || !turn?.running) return null;
  // endedAt on a running turn is when the server read it, not when it finished.
  if (!Number.isFinite(turn.endedAt) || Math.abs(now - turn.endedAt) > FRESH_MS)
    return null;
  const trigger = turn.trigger;
  if (!trigger || trigger.hidden || trigger.unresolved || !trigger.channelId)
    return null;
  const matches = tasks.filter((task) => {
    const target = taskRunTarget(task);
    if (trigger.channelId === target.conversationId) return true;
    if (target.sourceThreadId && trigger.channelId === target.sourceThreadId)
      return true;
    return Boolean(
      target.sourceMessageId &&
        trigger.channelId === task.channelId &&
        trigger.messageId === target.sourceMessageId,
    );
  });
  return uniqueOpenTaskId(matches);
}

/** A live typing signal names a task only when it is in that task's own conversation. */
export function taskIdForTyping(
  tasks: readonly TaskRunInput[],
  channelId: string,
): string | null {
  const matches = tasks.filter(
    (task) => task.conversationChannelId === channelId,
  );
  return uniqueOpenTaskId(matches);
}
`],
  ["components/task/controlCenter/useControlCenterBoard.ts", "909a7bbfe133b66227238a7f66131a8b22e00fa015f713c1564d6d07f20afc4a", `import { useEffect, useState } from "react";
import api from "../../../api/client";
import { useTaskStore, type Task } from "../../../store/taskStore";
import {
  serverTaskPageParams,
  type ServerTaskBoardFilters,
} from "../tasksPage/tasksPageApi";

type Board = { tasks: Task[]; status: "loading" | "ready" | "stale" };
export function useControlCenterBoard(serverId: string, includeAllCompleted=false): Board {
  const [board, setBoard] = useState<Board>({ tasks: [], status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    const options = {
      signal: controller.signal,
      headers: { "X-Server-Id": serverId },
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let busy = false,
      again = false;
    async function list(filters: ServerTaskBoardFilters) {
      const result: Task[] = [];
      let cursor: string | null = null;
      do {
        const params = serverTaskPageParams({
          filters,
          sort: "activity",
          detail: "full",
          limit: 100,
          cursor,
        });
        const { data } = await api.get<{
          tasks: Task[];
          next_cursor?: string | null;
        }>(\`/tasks/server?\${params}\`, options);
        if (!Array.isArray(data.tasks)) throw new Error("Invalid task board");
        result.push(...data.tasks);
        const next = data.next_cursor ?? null;
        if (next && next === cursor) throw new Error("Repeated task page");
        cursor = next;
      } while (cursor && !controller.signal.aborted);
      return result;
    }
    async function refresh() {
      if (controller.signal.aborted || document.hidden) return;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const [open, done] = await Promise.all([
          list({ statuses: ["todo", "in_progress", "backlog"] }),
          list({
            statuses: ["done", "closed"],
            ...(includeAllCompleted?{}:{completedSince:new Date(Date.now()-7*86400000).toISOString()}),
          }),
        ]);
        if (!controller.signal.aborted)
          setBoard({
            tasks: [
              ...new Map([...open, ...done].map((t) => [t.id, t])).values(),
            ],
            status: "ready",
          });
      } catch (e) {
        if (!controller.signal.aborted) {
          const status = (e as { response?: { status?: number } }).response
            ?.status;
          setBoard((b) => ({
            tasks: status === 403 || status === 401 ? [] : b.tasks,
            status: "stale",
          }));
        }
      } finally {
        busy = false;
        if (again) {
          again = false;
          schedule();
        }
      }
    }
    function schedule() {
      if (!controller.signal.aborted && !timer)
        timer = setTimeout(() => {
          timer = undefined;
          void refresh();
        }, 450);
    }
    const unsub = useTaskStore.subscribe((s, p) => {
      if (
        s.liveRevision !== p.liveRevision ||
        s.serverTasksGeneration !== p.serverTasksGeneration
      )
        schedule();
    });
    const interval = setInterval(schedule, 30000);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("focus", schedule);
    void refresh();
    return () => {
      controller.abort();
      unsub();
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("focus", schedule);
    };
  }, [serverId,includeAllCompleted]);
  return board;
}
`],
  ["components/task/controlCenter/useTaskRuns.ts", "a721d31cfddcc3e6e0e1fe591d7fa5f2b13d65385f341e629f4f174fbf01e9c4", `import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../../api/client";
import { getSocket, onSocketCreated } from "../../../api/socket";
import { useAgentTypingStore } from "../../../store/agentTypingStore";
import { useAgentStore } from "../../../store/agentStore";
import type { RunningTurnView } from "../../agent/AgentActivityOverview";
import {
  taskIdForRunningTurn,
  taskIdForTyping,
  newestRunObservation,
  type RunObservation,
  type TaskRunInput,
} from "./taskRunMatch";

export {
  taskIdForRunningTurn,
  taskIdForTyping,
  taskRunTarget,
} from "./taskRunMatch";
export type { TaskRunInput, TaskRunTarget } from "./taskRunMatch";
const POLL_MS = 30_000;
const EMPTY: ReadonlyMap<string, readonly string[]> = new Map();
type Observed = RunObservation & {
  agentId: string;
  name: string;
  until: number;
};

export function useTaskRuns(
  tasks: readonly TaskRunInput[],
  enabled: boolean,
): ReadonlyMap<string, readonly string[]> {
  const typing = useAgentTypingStore((s) => s.byChannel);
  const agents = useAgentStore((s) => s.agents);
  const global = useAgentStore((s) => s.agentActivities);
  const activitySeen = useAgentStore((s) => s.agentActivityObservedAt);
  const [observed, setObserved] = useState<Observed[]>([]);
  const [clock, setClock] = useState(Date.now);
  const nextRequest = useRef(0);
  const names = useMemo(
    () => new Map(agents.map((a) => [a.id, a.name])),
    [agents],
  );
  const candidates = useMemo(() => {
    const owners = new Map<string, string>();
    for (const t of tasks) {
      if (
        t.status !== "done" &&
        t.status !== "closed" &&
        t.claimedByType === "agent" &&
        t.claimedById
      )
        owners.set(
          t.claimedById,
          names.get(t.claimedById) || t.claimedByName || "",
        );
    }
    // A collaborator actively replying may be working on a task assigned to someone else.
    for (const a of agents) {
      const kind = global[a.id]?.activity;
      if ((kind === "working" || kind === "thinking") && a.status === "active")
        owners.set(a.id, a.name);
    }
    return [...owners]
      .filter(([, name]) => Boolean(name))
      .sort(([a], [b]) => a.localeCompare(b));
  }, [tasks, agents, global, names]);
  // A new streamed row must not cancel all pending reads: compare the identifiers that affect attribution.
  const taskSignature = JSON.stringify(
    tasks.map((t) => [
      t.id,
      t.status,
      t.channelId,
      t.conversationChannelId,
      t.sourceRecorded,
      t.sourceMessageId,
      t.sourceThreadId,
    ]),
  );
  const candidateSignature = JSON.stringify(candidates);
  const input = useRef({ tasks, candidates });
  useEffect(() => {
    input.current = { tasks, candidates };
  }, [tasks, candidates]);
  useEffect(() => {
    if (!enabled) {
      setObserved([]);
      return;
    }
    const controller = new AbortController();
    const { tasks: readTargets, candidates: readers } = input.current;
    let busy = false,
      revision = 0;
    async function read() {
      if (busy || document.hidden || controller.signal.aborted) return;
      busy = true;
      const epoch = revision;
      const request = ++nextRequest.current;
      const result: Observed[] = [];
      try {
        for (
          let i = 0;
          i < readers.length && !controller.signal.aborted;
          i += 3
        ) {
          await Promise.all(
            readers.slice(i, i + 3).map(async ([agentId, name]) => {
              try {
                const { data } = await api.get<{ current?: RunningTurnView; summaries?: { endedAt: number }[] }>(
                  \`/agents/\${agentId}/activity-summaries\`,
                  {
                    params: { limit: 1 },
                    signal: controller.signal,
                    timeout: 8000,
                  },
                );
                const taskId = taskIdForRunningTurn(
                  readTargets,
                  data.current,
                  Date.now(),
                  true,
                );
                const serverTime = data.current?.endedAt ?? data.summaries?.[0]?.endedAt;
                result.push({
                  request, serverTime: typeof serverTime === 'number' && Number.isFinite(serverTime) ? serverTime : null,
                  hasCurrent: Boolean(data.current?.running), taskId, agentId, name,
                  until: Date.now() + POLL_MS * 2,
                });
              } catch {
                /* No visible fresh run for this agent. */
              }
            }),
          );
        }
        if (!controller.signal.aborted && revision === epoch) {
          setClock(Date.now());
          setObserved(previous => {
            const byAgent = new Map(previous.map(sample => [sample.agentId, sample]));
            return result.map(sample => newestRunObservation(byAgent.get(sample.agentId), sample));
          });
        }
      } finally {
        busy = false;
      }
    }
    function disconnected() {
      revision++;
      setObserved([]);
    }
    let detach = () => {};
    function bind(s: ReturnType<typeof getSocket>) {
      detach();
      s.on("disconnect", disconnected);
      s.on("connect", read);
      detach = () => {
        s.off("disconnect", disconnected);
        s.off("connect", read);
      };
    }
    bind(getSocket());
    const stopSocket = onSocketCreated(bind);
    const poll = setInterval(read, POLL_MS),
      expiry = setInterval(() => setClock(Date.now()), 5000);
    document.addEventListener("visibilitychange", read);
    void read();
    return () => {
      controller.abort();
      clearInterval(poll);
      clearInterval(expiry);
      detach();
      stopSocket();
      document.removeEventListener("visibilitychange", read);
    };
  }, [enabled, taskSignature, candidateSignature]);
  return useMemo(() => {
    if (!enabled) return EMPTY;
    const result = new Map<string, string[]>();
    function add(id: string, name: string) {
      const people = result.get(id) ?? [];
      if (!people.includes(name)) result.set(id, [...people, name]);
    }
    const openIds = new Set(tasks.filter(t => t.status !== 'done' && t.status !== 'closed').map(t => t.id));
    for (const o of observed) {
      if (!o.taskId || !openIds.has(o.taskId)) continue;
      const activity = global[o.agentId]?.activity;
      const newerState = (activitySeen[o.agentId] ?? 0) >= o.until - POLL_MS * 2;
      const stopped = newerState && (activity === "error" || activity === "offline" || activity === "online");
      if (o.until > clock && !stopped) add(o.taskId, o.name);
    }
    for (const [channelId, entries] of Object.entries(typing)) {
      const id = taskIdForTyping(tasks, channelId);
      if (!id) continue;
      for (const entry of entries) {
        if (entry.deadline <= Date.now()) continue;
        const name =
          names.get(entry.agentId) ||
          tasks.find((t) => t.claimedById === entry.agentId)?.claimedByName;
        if (name) add(id, name);
      }
    }
    return result;
  }, [enabled, observed, clock, global, activitySeen, typing, tasks, names]);
}
`],
  ["components/task/controlCenter/CenterArtifactCover.tsx", null, `import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArtifactCard } from '@botiverse/raft-shared';
import { objectRefKey } from '../../../objects/objectSummaryLoader';
import { artifactObjectRefOf } from '../../../apps/artifacts/apiArtifactSource';
import { artifactLinkTarget, useArtifactAppHosts } from '../../../apps/artifacts/artifactLinks';
import { useArtifactLinkSummaries } from '../../../apps/artifacts/artifactSource';
import { useArtifactCardPicture } from '../../../apps/artifacts/artifactCardPicture';

/** Never substitute a newer revision of a deliverable for the one being reviewed. */
export function CenterArtifactCover({text}:{text:string}) {
  const hosts=useArtifactAppHosts();
  const targets=useMemo(()=>{
    for(const match of text.matchAll(/https?:\\/\\/[^\\s)\\]）<>，。；]+/gi)) {
      const target=artifactLinkTarget(match[0],hosts);
      if(target?.version && target.version>0)return [target];
    }
    return [];
  },[text,hosts]);
  const probe=useRef<HTMLSpanElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!probe.current||!targets.length)return;
    if(typeof IntersectionObserver==='undefined'){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'96px'});
    observer.observe(probe.current);return()=>observer.disconnect();
  },[targets]);
  const results=useArtifactLinkSummaries(targets,visible);
  const target=targets[0]; if(!target)return null;
  const result=results?.get(objectRefKey(artifactObjectRefOf(target)));
  return <span className="cc-thumb-probe cc-artifact-cover" ref={probe}>{result?.status==='ok' && result.summary.version===target.version && <Cover card={result.summary}/>}</span>;
}
function Cover({card}:{card:ArtifactCard}) {
  const [picture,ref]=useArtifactCardPicture(card);
  return <span ref={ref} className="cc-native-cover-probe">{picture?.src&&<img src={picture.src} alt="" data-testid="center-thumbnail"/>}</span>;
}
`],
  ["components/task/controlCenter/centerDisplayText.ts", null, `/**
 * Display-only cleanup for the control center. The source text, card
 * permissions and submitted values stay untouched; callers render the copy.
 */

import { reportVersions } from './reportVersion';

const MESSAGE_REF = /msg=(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{8})\\b/gi;
const ATTACHMENT_REF = /attachment=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\b/gi;
const RAFT_MESSAGE_LINK = /https?:\\/\\/[^\\s)]+\\/(?:messages\\/[^\\s)]+|s\\/[^\\s)]+[?&](?:msg|thread)=[^\\s)]+)/gi;
const SCOPED_MESSAGE = /#[^\\s#:]+(?::[\\da-f]{8}\\b|\\s+msg=[\\da-f-]+\\b)/gi;
const ID = /\\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\b/gi;
const MENTION = /(^|[^\\w@.])@([\\p{L}\\p{N}_.-]{1,40})/gu;

function tidy(value: string) {
  return value
    .replace(/\\[([^\\]\\n]+)\\]\\(https?:\\/\\/[^\\s)]+\\)/gi, '$1')
    .replace(RAFT_MESSAGE_LINK, ' ')
    .replace(SCOPED_MESSAGE, ' ')
    .replace(/(?:^|(?<=[\\s。；;]))(?:方案|来源)\\s*(?=msg=)/g,'')
    .replace(MESSAGE_REF, " ")
    .replace(ATTACHMENT_REF, " ")
    .replace(ID, ' ')
    .replace(/[（(]\\s*[）)]/g, '')
    .replace(/https?:\\/\\/[^\\s)]+\\/artifacts\\/[^\\s)]+/gi, '方案预览')
    .replace(MENTION, "$1$2")
    .replace(/[ \\t]{2,}/g, " ")
    .replace(/ *\\n */g, "\\n")
    .trim();
}

/** The one-line progress a person reads: no message ids, links or raw mentions. */
export function shortUpdate(text: string) {
  const first = tidy(text).split("\\n").find((line) => line.trim()) ?? "";
  return first.length > 96 ? \`\${first.slice(0, 95).trimEnd()}…\` : first;
}

export function versionLabel(text:string):string {
  const {published}=reportVersions(text);
  return published?\`线上 \${published}\`:'';
}

/** Copy on write: guard operation ids, form values and the original action.
 * Only human-facing text nodes in the native server-built presentation change. */
function cleanPresentation(node:unknown):unknown{
  if(!node||typeof node!=='object')return node;
  if(Array.isArray(node)){const next=node.map(cleanPresentation);return next.some((v,i)=>v!==node[i])?next:node;}
  const source=node as Record<string,unknown>;
  let result:Record<string,unknown>|undefined;
  for(const [k,value] of Object.entries(source)){
    let clean=value;
    if((k==='text'||k==='t')&&typeof value==='string'&&/(?:msg=|attachment=|https?:\\/\\/[^ ]+[?&]msg=)/i.test(value))clean=tidy(value)||'见本题方案';
    else if(value&&typeof value==='object')clean=cleanPresentation(value);
    if(clean!==value){result??={...source};result[k]=clean;}
  }
  return result??node;
}
export function displayCardMetadata<T>(metadata:T):T{
  if(!metadata||typeof metadata!=='object'||!('presentation' in metadata))return metadata;
  const next=cleanPresentation(metadata.presentation);
  return next===metadata.presentation?metadata:{...metadata,presentation:next};
}
`],
  ["components/task/controlCenter/CenterSourceLinks.tsx", null, `import { useEffect, useState } from 'react';
import { useServerStore } from '../../../store/serverStore';
import { buildMessagePath } from '../../../utils/messagePath';
import { openMessagePlace, resolveMessagePlace, type MessagePlace } from '../../../utils/messagePlace';
import { formatTaskConversationParam } from '../../../utils/taskConversation';
import { useAppNavigate } from '../../../hooks/useAppNavigate';
import { shareableWebOrigin } from '../../../utils/desktopShell';

export interface CenterSourceLinkItem { channelId:string; messageId:string; label:string }
/** Read the destination from Raft, then give the person a genuine copyable href behind a short, human-readable name. */
export function CenterSourceLink({item}:{item:CenterSourceLinkItem}) {
  const server=useServerStore(s=>s.current); const epoch=useServerStore(s=>s.serverEpoch);const nav=useAppNavigate();
  const key=JSON.stringify([server?.id,epoch,item.channelId,item.messageId]);
  const [target,setTarget]=useState<{key:string;place:MessagePlace}|null>(null);
  useEffect(()=>{
    if(!server?.id||!item.channelId||!item.messageId)return;
    let alive=true;void resolveMessagePlace(item.channelId,item.messageId).then(place=>{if(alive)setTarget({key,place});}).catch(()=>{});
    return()=>{alive=false;};
  },[key,server?.id,item.channelId,item.messageId]);
  const place=target?.key===key?target.place:null;
  if(!server?.slug||!place)return <span>{item.label}</span>;
  const base=\`/s/\${encodeURIComponent(server.slug)}\`;
  let path:string;
  if(place.kind==='thread')path=buildMessagePath(base,place.parentChannelId,place.messageId,{routeKind:place.parentRouteKind,threadParentMessageId:place.parentMessageId});
  else if(place.kind==='task'){
    const params=new URLSearchParams({task:formatTaskConversationParam(place.parentChannelId,place.taskId)});
    if(place.messageId)params.set('msg',place.messageId);
    path=\`\${base}/\${place.parentRouteKind}/\${place.parentChannelId}?\${params}\`;
  } else path=buildMessagePath(base,place.channelId,place.messageId,{routeKind:place.kind});
  return <a href={new URL(path,shareableWebOrigin()||window.location.origin).href} className="cc-source-link text-foreground-link underline underline-offset-2" data-testid="center-source-link" onClick={event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();openMessagePlace(place,nav);
  }}>{item.label}</a>;
}
`],
  ["components/task/controlCenter/CenterThumbnail.tsx", null, `import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import api from '../../../api/client';
import { useAuthStore } from '../../../store/authStore';
import { useServerStore } from '../../../store/serverStore';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { fetchInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import type { CenterItem } from './controlCenterModel';
import { citedImages, decisionCitations } from './evidenceCitation';
import { hasPreview, selectReportPhoto, reportVersions } from './reportVersion';

type Attachment={id:string;filename?:string;mimeType?:string;rasterPreviewUrl?:string|null;thumbnailUrl?:string|null};
type SourceMessage={id:string;channelId?:string;content?:string;retracted?:boolean;attachments?:Attachment[]};
type Picture={url:string;filename:string;caption:string;animated:boolean};
type Preview={key:string;picture?:Picture;notice?:string;reference?:Picture};
const pending:Array<()=>void>=[];
let available=3;
async function limited<T>(read:()=>Promise<T>){
  if(available>0)available--;else await new Promise<void>(resume=>pending.push(resume));
  try{return await read();}finally{const next=pending.shift();if(next)next();else available++;}
}
async function picture(attachment:Attachment,caption:string):Promise<Picture|undefined>{
  const url=attachment.mimeType?.startsWith('image/')?await fetchInlineAttachmentUrl(attachment.id):attachment.rasterPreviewUrl||attachment.thumbnailUrl;
  if(!url)return undefined;
  const filename=attachment.filename||'进展附图';
  return {url,filename,animated:/^image\\/gif(?:;|$)/i.test(attachment.mimeType??''),caption:caption||(/[㐀-鿿]/u.test(filename)?filename.replace(/\\.(?:png|webp|jpe?g|avif)$/i,''):'')};
}

/** Decision figures follow their citation. A versioned report uses the reviewed
 * attachment on that report; only unversioned task reports can fall back to earlier work. */
export function CenterThumbnail({item,expanded=false}:{item:CenterItem;expanded?:boolean}){
  const action=item.decision?.metadata.action;
  const citation=action?decisionCitations(action)[0]:undefined;
  const messageId=item.decision?citation?.messageId:item.report?.id;
  const attachmentId=item.decision?citation?.attachmentId:undefined;
  const channelId=item.decision?item.decision.channelId:item.report?.channelId;
  const taskHistory=Boolean(!item.decision&&item.task?.conversationChannelId&&item.task.conversationChannelId===channelId);
  const reportText=item.decision?'':item.report?.content??'';
  const userId=useAuthStore(s=>s.user?.id),serverId=useServerStore(s=>s.current?.id);
  const [revision,setRevision]=useState(0);
  const key=JSON.stringify([serverId,userId,messageId,attachmentId,channelId,taskHistory,revision,reportText]);
  const anchor=useRef<HTMLSpanElement>(null);
  const [preview,setPreview]=useState<Preview|null>(null);
  useEffect(()=>{const refresh=()=>{if(!document.hidden)setRevision(r=>r+1);};window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};},[]);
  useEffect(()=>subscribeMessageUpdated(m=>{if(messageId&&m.id.toLowerCase().startsWith(messageId.toLowerCase())&&m.channelId===channelId)setRevision(r=>r+1);}),[messageId,channelId]);
  useEffect(()=>{
    if(!messageId||!channelId||!userId||!serverId||!anchor.current)return;
    const stop=new AbortController();
    const visible=()=>!stop.signal.aborted&&useAuthStore.getState().user?.id===userId&&useServerStore.getState().current?.id===serverId;
    const publish=(value:Omit<Preview,'key'>)=>{if(visible())setPreview({key,...value});};
    const read=async()=>{
      if(!visible())return;
      const {data}=await api.get<{targetMessageId?:string;messages:SourceMessage[]}>(\`/messages/context/\${encodeURIComponent(messageId)}\`,{
        signal:stop.signal,headers:{'X-Server-Id':serverId},params:{...(messageId.length===8?{channelId}:{}),before:taskHistory?10:0,after:0},
      });
      if(!visible())return;
      const expected=data.targetMessageId??messageId;
      const index=data.messages.findIndex(m=>m.id===expected&&m.id.toLowerCase().startsWith(messageId.toLowerCase()));
      if(index<0||data.messages[index].retracted)return;
      const source=data.messages[index];
      if(item.decision){
        const image=citedImages({messageId,attachmentId},source.attachments)[0];
        if(image)publish({picture:await picture(image,'')});return;
      }
      if(source.channelId && source.channelId!==channelId)return;
      const selection=selectReportPhoto(source.content??reportText,source.attachments??[]);
      if(selection.ambiguousReview){publish({notice:'有多个待审版本，请查看进展原文。'});return;}
      if(selection.pending){
        const badge=\`待审 \${selection.pending}\`;
        if(!selection.image){
          publish({notice:\`\${badge} 暂无图\`});
          if(expanded&&selection.reference)publish({notice:\`\${badge} 暂无图\`,reference:await picture(selection.reference,\`线上 \${selection.published} 参考图\`)});
          return;
        }
        const shown=await picture(selection.image,badge);
        publish(shown?{picture:shown}:{notice:\`\${badge} 图片暂时无法读取\`});return;
      }
      const prior=taskHistory?data.messages.slice(0,index).reverse().filter(m=>m.channelId===channelId&&!m.retracted):[];
      const image=selection.image??prior.flatMap(m=>m.attachments??[]).find(hasPreview);
      if(image)publish({picture:await picture(image,'')});
    };
    const load=()=>{void limited(read).catch(()=>{const pending=reportVersions(reportText).pending;if(pending)publish({notice:\`待审 \${pending} 图片暂时无法读取\`});});};
    let observer:IntersectionObserver|undefined;
    if(typeof IntersectionObserver==='undefined')load();else{
      observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{rootMargin:'96px'});observer.observe(anchor.current);
    }
    return()=>{stop.abort();observer?.disconnect();};
  },[key,attachmentId,messageId,channelId,taskHistory,reportText,serverId,userId,expanded,Boolean(item.decision)]);
  if(!messageId||!channelId||!userId||!serverId)return null;
  const current=preview?.key===key?preview:null,shown=current?.picture;
  const open=(pic:Picture)=>useImageLightboxStore.getState().openImage(pic.url,pic.caption&&pic.caption!==pic.filename?\`\${pic.caption} · \${pic.filename}\`:pic.filename);
  return <span ref={anchor} className={expanded?'cc-report-art':'cc-thumb-probe'}>
    {expanded&&current?.notice&&<span className="cc-report-notice" data-testid="review-version-notice"><span>{current.notice}</span>{current.reference&&<button type="button" className="cc-source-link text-foreground-link underline" onClick={()=>open(current.reference!)}>查看{current.reference.caption}</button>}</span>}
    {shown&&(expanded?<button type="button" className="cc-hero-image" aria-label={shown.animated?'放大动图':'放大进展附图'} onClick={()=>open(shown)}><img src={shown.url} alt={shown.filename}/>{shown.caption&&<span className="cc-picture-name">{shown.caption}</span>}<span className={shown.animated?"cc-zoom cc-zoom-animation":"cc-zoom"} aria-hidden="true"><Maximize2 size={15}/>{shown.animated&&'放大动图'}</span></button>:<img src={shown.url} alt="" data-testid="center-thumbnail"/>)}
  </span>;
}
`],
  ["components/task/controlCenter/CenterWorkspaceSlot.tsx", null, `import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { MobileNavItem, MobileNavLabel } from '@botiverse/raft-ui';
import { LayoutGrid } from 'lucide-react';
import Tooltip from '../../ui/Tooltip';
import { RailTabButton } from '../../layout/RailTabButton';
export const OPEN_CENTER_EVENT='raft:open-task-center';
export function CenterHeaderTrigger({testId='open-center-in-chat'}:{testId?:string}){return <Tooltip content="返回中控台"><button className="cc-header-trigger" type="button" aria-label="打开任务中控台" data-testid={testId} onClick={()=>window.dispatchEvent(new Event(OPEN_CENTER_EVENT))}><LayoutGrid size={16} aria-hidden="true"/>中控台</button></Tooltip>;}

export function CenterNavigationEntry({mobile=false}:{mobile?:boolean}){
  const open=()=>window.dispatchEvent(new Event(OPEN_CENTER_EVENT));
  if(mobile)return <MobileNavItem selected={false} onClick={open} aria-label="返回中控台" data-testid="mobile-tab-control-center"><LayoutGrid size={19}/><MobileNavLabel>中控台</MobileNavLabel></MobileNavItem>;
  return <RailTabButton icon={<LayoutGrid size={18}/>} label="中控台" active={false} onClick={open} testId="left-rail-control-center"/>;
}

type SlotKind = 'activity' | 'side' | 'phone' | 'task-detail';
type Host = { kind: SlotKind; node: HTMLDivElement };
const hosts = new Set<Host>();
const listeners = new Set<() => void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
function current(){const slots=[...hosts];return slots.find(h=>h.kind==='task-detail') ?? slots.find(h=>h.kind==='activity') ?? slots.find(h=>h.kind==='phone') ?? slots[0] ?? null;}
export const useCenterWorkspaceSlot=()=>useSyncExternalStore(subscribe,current,()=>null);

/** The host lives inside the existing Raft shell. It never takes over global navigation. */
export function CenterWorkspaceSlot({kind,children}:{kind:SlotKind;children?:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    if(!ref.current)return;
    const host={kind,node:ref.current};hosts.add(host);listeners.forEach(f=>f());
    return()=>{hosts.delete(host);listeners.forEach(f=>f());};
  },[kind]);
  return <div className={\`cc-host cc-host-\${kind}\`} data-center-host={kind}>
    {children&&<div className="cc-host-base">{children}</div>}
    <div ref={ref} className="cc-host-mount"/>
  </div>;
}
`],
  ["components/task/controlCenter/deadlineFactsFor.ts", null, `import type { CenterItem } from './controlCenterModel';
import { normalizeDeadline, type DeadlineCommitment, type DeadlineEstimate } from './taskDeadlineModel';

export function deadlineFactsFor({task,report,decision}:Partial<Pick<CenterItem,'task'|'report'|'decision'>>){
  let commitment:DeadlineCommitment|null=null;
  let estimate:DeadlineEstimate|null=null;
  let forecastAt:string|null=null;
  for(const source of [{id:task?.id,at:task?.updatedAt,text:task?.description},{id:report?.id,at:report?.createdAt,text:report?.content}]){
    if(!source.id||!source.text||!source.at)continue;
    for(const line of source.text.split('\\n')){
      const due=/(?:交付期限|交期|截止(?:日期|时间)?)\\s*[：:]\\s*(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2}))/.exec(line);
      if(due&&normalizeDeadline(due[1]))commitment={dueAt:due[1],evidence:{id:source.id,quote:line.trim()}};
      const stated=/^(?:预计完成|预计完工|预计交付)\\s*[：:]\\s*(\\S+)/.exec(line.trim());
      if(stated){const instant=normalizeDeadline(stated[1].split(/[。；，]/)[0]);if(instant)forecastAt=instant;}
      const duration=/(?:预计|还需|还差)\\s*(\\d{1,4})\\s*(小时|分钟)(?:内|后)?\\s*(?:完成|交付|可交付|可交接)/.exec(line);
      if(duration)estimate={asOf:source.at,stage:'剩余工作',evidenceId:source.id,remaining:[{label:duration[0],minutes:Number(duration[1])*(duration[2]==='小时'?60:1)}]};
    }
  }
  // When a task has actually entered review the remaining review step can be
  // estimated as one working day. Keep the estimate anchored to its recorded
  // creation time if there is no newer review observation, never the page clock.
  if(!estimate && task?.status==='in_review' && report && /(?:进入|提交|开始)(?:独立)?(?:验证|复核|验收)/.test(report.content)){
    estimate={asOf:report.createdAt,stage:'验证',evidenceId:report.id,remaining:[{label:'复核交付物',minutes:8*60}]};
  }
  return {commitment,estimate,forecastAt,ownerId:task?.claimedById,cardExpiresAt:decision?.metadata.expiresAt};
}
`],
  ["components/task/controlCenter/DecisionPager.tsx", null, `import { createContext, useContext, useRef } from 'react';
import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCardChoiceValue, ActionCardSpecField } from '@botiverse/raft-shared';
import { useActionCardMsgTextResolver } from '../../actions/ActionCardSpecRenderer';

export const CenterQuestionContext=createContext(false);
export const useCenterQuestion=()=>useContext(CenterQuestionContext);
/** Browsing writes only to the native form draft. Only the native form's submit button sends. */
export function DecisionPager({field,value,setValue,disabled}:{field:Extract<ActionCardSpecField,{type:'Choice'}>;value:ActionCardChoiceValue;setValue:(v:ActionCardChoiceValue)=>void;disabled:boolean}){
  const textOf=useActionCardMsgTextResolver();const start=useRef<{x:number;y:number}|null>(null);
  const other=Boolean(field.other && value.other!==undefined);const at=other?field.options.length:field.options.findIndex(o=>value.selected.includes(o.value));const index=Math.max(at,0);
  const total=field.options.length+(field.other?1:0);
  const change=(i:number)=>{if(disabled||i<0||i>=total)return;if(i===field.options.length){setValue({selected:[],other:value.other??''});}else{setValue({selected:[field.options[i].value]});}};
  return <div className="cc-option-pager" aria-label="浏览方案" onPointerDown={e=>{if(!(e.target as HTMLElement).closest('input,button'))start.current={x:e.clientX,y:e.clientY};}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const v=start.current;start.current=null;if(!v)return;const dx=e.clientX-v.x;if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(e.clientY-v.y)*1.5)change(index+(dx<0?1:-1));}} onKeyDown={e=>{if(e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();change(index+(e.key==='ArrowLeft'?-1:1));}}}>
    <div className="cc-option-names" role="group" aria-label="本题选项">{field.options.map((o,i)=><button key={o.value} type="button" disabled={disabled} aria-pressed={at===i} onClick={()=>change(i)}>{textOf(o.label)}</button>)}{field.other&&<button type="button" disabled={disabled} aria-pressed={other} onClick={()=>change(field.options.length)}>{textOf(field.other.label)}</button>}</div>
    <div className="cc-browse-option"><Button type="button" variant="ghost" size="sm" disabled={disabled||index<=0} aria-label="上一个方案" onClick={()=>change(index-1)}><ChevronLeft/></Button><span aria-live="polite">{other?'其他想法':textOf(field.options[index].description??field.options[index].label)}</span><Button type="button" variant="ghost" size="sm" disabled={disabled||index+1>=total} aria-label="下一个方案" onClick={()=>change(index+1)}><ChevronRight/></Button></div>
    {other&&field.other&&<input aria-label={textOf(field.other.label)} data-action-card-form-other="" placeholder="写下你的想法" maxLength={field.other.maxLength} disabled={disabled} value={value.other||''} onChange={e=>setValue({selected:[],other:e.target.value})}/>}
  </div>;
}
`],
  ["components/task/controlCenter/reportVersion.ts", null, `const VERSION = String.raw\`v\\d+(?:\\.\\d+)*\`;
const REVIEW = '(?:待审(?:核|阅)?|待评审|待复核|等待评审|待验收)';
const RELEASED = '(?:已发布|已上线)';
const WITHDRAWN = '(?:已撤回|已作废|已取消评审|取消送审)';
const token = String.raw\`(?<![a-z\\d])(\${VERSION})(?![a-z\\d]|\\.\\d)\`;
const separator = String.raw\`[\\s·:：-]*(?:版本[\\s·:：-]*)?\`;
function statusPattern(status:string){return new RegExp(\`\${token}\${separator}\${status}|\${status}\${separator}\${token}\`,'gi');}
const patterns={pending:statusPattern(REVIEW),published:statusPattern(RELEASED),withdrawn:statusPattern(WITHDRAWN)};

/** A review or release needs an explicit affirmative statement. Two candidate
 * versions are ambiguous; a later release or withdrawal resolves that version. */
export function reportVersions(text:string){
  const pending=new Set<string>(), published=new Set<string>();
  for(const sentence of text.split(/[。；;！!\\n]/)){
    if(/如果|假如|是否|若是|假设|并非|不是|不能确认|不确定|可能|[？?]/u.test(sentence))continue;
    for(const clause of sentence.split(/[，,]/)){
      if(/尚未|没有|未曾|不要|从未|并未|计划|预计|准备|否认/u.test(clause))continue;
      for(const match of clause.matchAll(patterns.pending))pending.add((match[1]??match[2]).toLowerCase());
      for(const match of clause.matchAll(patterns.published)){const v=(match[1]??match[2]).toLowerCase();published.add(v);pending.delete(v);}
      for(const match of clause.matchAll(patterns.withdrawn)){const v=(match[1]??match[2]).toLowerCase();pending.delete(v);published.delete(v);}
    }
  }
  return {pending:pending.size===1?[...pending][0]:null,published:published.size===1?[...published][0]:null,ambiguousReview:pending.size>1};
}

type Attachment={id:string;filename?:string;mimeType?:string;rasterPreviewUrl?:string|null;thumbnailUrl?:string|null};
export function hasPreview(a:Attachment){return Boolean(a.mimeType?.startsWith('image/')||a.rasterPreviewUrl||a.thumbnailUrl);}
function onlyVersion(filename:string,expected:string){
  const tags=[...filename.matchAll(new RegExp(token,'gi'))].map(m=>m[1].toLowerCase());
  return tags.length>0&&tags.every(v=>v===expected);
}
/** Apply version matching only to attachments on the already-authorized report. */
export function selectReportPhoto<T extends Attachment>(text:string,attachments:readonly T[]){
  const versions=reportVersions(text), images=attachments.filter(hasPreview);
  const matching=(version:string)=>images.find(a=>onlyVersion(a.filename??'',version));
  const image=versions.ambiguousReview?undefined:versions.pending?matching(versions.pending):images[0];
  const reference=versions.pending && !image && versions.published?matching(versions.published):undefined;
  return {...versions,image,reference};
}
`],
  ["components/task/controlCenter/ResultTile.tsx", null, `import { Activity, Check, Clock3, Inbox, UserRoundSearch } from 'lucide-react';
import { TaskCard, TaskCardTitle, Badge } from '@botiverse/raft-ui';
import { TaskAssignee } from '../TaskAssignee';
import type { CenterItem } from './controlCenterModel';
import { CenterThumbnail } from './CenterThumbnail';
import { CenterArtifactCover } from './CenterArtifactCover';
import { parseCitation } from './evidenceCitation';
import { shortUpdate } from './centerDisplayText';

const icons = {decision:Inbox,human:Inbox,running:Activity,done:Check,unknown:Clock3,unclaimed:UserRoundSearch};
export function ResultTile({item,label,needsViewer,ownerUnavailable,rank,open}:{item:CenterItem;label:string;needsViewer:boolean;ownerUnavailable:boolean;rank:number|null;open:()=>void}) {
  const Icon=icons[item.state];
  const action=item.decision?.metadata.action;
  const links=action ? ('reason' in action && typeof action.reason==='string'?action.reason:'') : item.report?.content??'';
  const title=shortUpdate(item.task?.title||item.title)||'任务';
  return <TaskCard className="cc-result-tile" data-flow={item.state} data-needs-viewer={needsViewer || undefined} data-ranked={rank!==null?'yes':undefined}>
    <button type="button" onClick={open} className="cc-result-open" aria-label={\`\${title}，\${label}\${rank?\`，优先 \${rank}\`:''}\`}>
      <span className="cc-cover"><CenterThumbnail item={item}/>{links.includes('/artifacts/')&&!parseCitation(links)?.attachmentId&&<CenterArtifactCover text={links}/>}</span>
      <span className="cc-result-content">
        <span className="cc-result-state"><span className="cc-state-mark"><Icon size={12} aria-hidden="true"/>{label}</span>{rank!==null&&<Badge variant="warning" appearance="soft">优先 {rank}</Badge>}</span>
        <TaskCardTitle render={<span/>}>{title}</TaskCardTitle>
        <span className="cc-result-sub">{shortUpdate(item.decision?.metadata.action.type==='question:ask'?item.title:item.report?.content||'')}</span>
        {item.task?.claimedById&&<span className="cc-tile-owner"><TaskAssignee task={item.task}/>{ownerUnavailable&&<Badge variant="warning" appearance="soft">负责人暂不可用</Badge>}</span>}
      </span>
    </button>
  </TaskCard>;
}
`],
  ["components/task/controlCenter/ReviewQueue.tsx", null, `import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function ReviewQueue({ids,selected,onSelect,answered}:{
  ids:readonly string[];
  selected:string;
  onSelect:(id:string)=>void;
  answered:boolean;
}) {
  const index=ids.indexOf(selected);
  if(index<0)return null;
  return <nav aria-label="审阅队列" className="cc-review-nav">
    <Button type="button" variant="ghost" size="sm" disabled={index===0} onClick={()=>onSelect(ids[index-1])}><ChevronLeft aria-hidden="true"/>上一项</Button>
    <span role="status" className="text-caption text-foreground-muted">第 {index+1}/{ids.length} 项{answered?' · 已答':''}</span>
    <Button type="button" variant="ghost" size="sm" disabled={index+1>=ids.length} onClick={()=>onSelect(ids[index+1])}>下一项<ChevronRight aria-hidden="true"/></Button>
  </nav>;
}
`],
  ["components/task/controlCenter/stageReportsFor.ts", null, `import type { CenterItem } from './controlCenterModel';
import type { StageKey, TaskStageReport } from './TaskStageStrip';
const stages:Record<string,StageKey>={明确:'clarify',方案:'plan',设计:'plan',执行:'build',实施:'build',验证:'verify',交付:'deliver'};
/** Only a report already bound to this task with an explicit stage declaration
 * establishes a phase. A dated delivery receipt and native task status are separate facts. */
export function stageReportsFor(item:CenterItem):TaskStageReport[]{
  const report=item.report;if(!report)return [];
  const results:TaskStageReport[]=[];
  for(const line of report.content.split(/\\n/)){
    const match=/^\\s*(?:当前)?阶段[：:]\\s*(明确|方案|设计|执行|实施|验证|交付)(?:阶段)?\\s*[·，,、（(：:\\s-]*\\s*(已完成|进行中|待做|待验证)?/.exec(line);
    if(!match)continue;
    results.push({stage:stages[match[1]],state:match[2]==='已完成'?'done':match[2]?.startsWith('待')?'todo':'active',note:line.trim(),evidence:{kind:'message',id:report.id,at:report.createdAt,label:line.trim()}});
  }
  if(!results.length){
    // An explicit completed design deliverable establishes design work only.
    // Keep the author's exact milestone, including later work still outstanding.
    const design=report.content.match(/(?:原理图|布局图|元件布局|设计图)[^。！？\\n]{0,30}(?:已完成|已出图)[^。！？\\n]*/u);
    if(design && !/(?:如果|假如|是否|尚未|并非|没有)/u.test(report.content.slice(0,report.content.indexOf(design[0]))+design[0].split(/已完成|已出图/u)[0])){
      results.push({stage:'plan',state:'active',note:design[0],evidence:{kind:'message',id:report.id,at:report.createdAt,label:design[0]}});
    }
  }
  return results;
}
`],
  ["components/task/controlCenter/TaskBrief.tsx", null, `import MarkdownContent from '../../markdown/MarkdownContent';
import { CenterSourceLink } from './CenterSourceLinks';
import type { CenterItem } from './controlCenterModel';

/** Keep full identifiers, link destinations, and code spans. Discard machine
 * citations only in prose: their actual destination is available as a named source. */
export function briefMarkdown(text:string){
  const chunks=text.split(/(\`\`\`[\\s\\S]*?\`\`\`|~~~[\\s\\S]*?~~~|\`[^\`\\n]+\`|\\[[^\\]\\n]+\\]\\([^\\s)]+\\))/g);
  return chunks.map((chunk,i)=>i%2?chunk:chunk.replace(/\\b(?:msg|attachment)=[a-f\\d]{8}(?:-[a-f\\d]{4}-[a-f\\d]{4}-[a-f\\d]{4}-[a-f\\d]{12})?\\b/gi,'').replace(/[（(]\\s*[）)]/g,'')).join('').trim();
}
const nextLine=/^\\s*(?:[-*+]\\s+|#{1,6}\\s+)?(?:\\*\\*)?(?:下一步|下一关|接下来|尚需|待办)(?:\\*\\*)?\\s*[:：·-]?\\s*(?:\\*\\*)?\\s*/u;
export function taskBrief(report:string,description:string){
  const material=(report||description).trim();
  const lines=material.split(/\\r?\\n/);const all=[...lines,...(report?description.split(/\\r?\\n/):[])];
  let next='';for(let i=0;i<all.length;i++){if(nextLine.test(all[i])){next=all[i].replace(nextLine,'').trim()||all.slice(i+1).find(l=>l.trim())?.trim()||'';if(next)break;}}
  if(!next){
    const phrasing=/(?:^|[。；;\\n])\\s*((?:接下来|继续(?:核对|验证|测试|完成|排查)|还需|尚需|待(?:实测|布线|验证|交付|复核))[^。；;\\n]*[。]?)/u;
    next=phrasing.exec(report)?.[1]?.trim()||phrasing.exec(description)?.[1]?.trim()||'';
  }
  // Report text is authored content. Show its first substantive paragraph along
  // with any heading and keep code intact. Do not cut through a long model id.
  const paragraphs=lines.join('\\n').split(/\\n\\s*\\n/).filter(p=>p.trim()&&!nextLine.test(p));
  const leading=paragraphs[0]??'';
  const snippet=/^\\s*#{1,6}[^\\n]*$/.test(leading)&&paragraphs[1]?leading+'\\n\\n'+paragraphs[1]:leading;
  const progress=snippet.split(/\\r?\\n/).filter(l=>!nextLine.test(l)).join('\\n').trim();
  return {progress:briefMarkdown(progress),next:briefMarkdown(next)};
}
export function TaskBrief({item}:{item:Pick<CenterItem,'task'|'report'>}){
  const {progress,next}=taskBrief(item.report?.content??'',item.task?.description??'');
  if(!progress&&!next)return null;
  return <section className="cc-task-brief" aria-label="任务摘要" data-testid="task-brief">
    {progress&&<div><h3>{item.report?'最新进展':'任务说明'}</h3><MarkdownContent source={progress}/></div>}
    {next&&<div><h3>下一步</h3><MarkdownContent source={next}/></div>}
    {item.report&&<CenterSourceLink item={{channelId:item.report.channelId,messageId:item.report.id,label:'查看这条进展的原文'}}/>}
  </section>;
}
`],
  ["components/task/controlCenter/TaskDeadline.tsx", null, `import { Button, Input } from "@botiverse/raft-ui";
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
`],
  ["components/task/controlCenter/taskDeadlineModel.ts", null, `// Pure deadline model. No network, wall clock, storage, or notification side effects.
const TOOL_LINE = /^任务交期（人工设置）：(不设期限|\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z)$/u;
const ISO = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3}))?)?(Z|[+-]\\d{2}:\\d{2})$/u;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export type DeadlineSource = "human" | "commitment" | "suggested" | "unset";
export type DeadlineUrgency = "overdue" | "near" | "normal" | "none";
export type DeadlineOverride = { dueAt: string | null };

/** Already-resolved explicit user/owner promise, not an inferred time in casual chat. */
export interface DeadlineCommitment {
  dueAt: string;
  evidence: { id: string; quote: string };
}

/** Remaining steps and durations supplied by a known stage/template, anchored to a stable observation. */
export interface DeadlineEstimate {
  asOf: string;
  stage: string;
  remaining: readonly { label: string; minutes: number }[];
  evidenceId: string;
}

export interface TaskDeadlineFacts {
  description?: string | null;
  commitment?: DeadlineCommitment | null;
  estimate?: DeadlineEstimate | null;
  /** Independently reported forecast or calculated from the supplied estimate. */
  forecastAt?: string | null;
  /** This belongs to a decision card, not the task's delivery. */
  cardExpiresAt?: string | null;
  /** A known original lead time, never the time since the page opened. */
  originalLeadMinutes?: number | null;
  status: string;
  ownerId?: string | null;
  nowMs: number;
}

/** Strict timestamp with an explicit zone. JS's Date accepts impossible dates by rolling over. */
export function normalizeDeadline(value?: string | null): string | null {
  const parts = typeof value === "string" ? ISO.exec(value) : null;
  if (!parts) return null;
  const [, year, month, day, hour, minute, second = "0", , zone] = parts;
  const y = Number(year), m = Number(month), d = Number(day);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()
      || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
  if (zone !== "Z" && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59)) return null;
  const instant = new Date(value!);
  return Number.isFinite(instant.getTime())
    && instant.getUTCFullYear() >= 1900 && instant.getUTCFullYear() <= 9999 ? instant.toISOString() : null;
}

function parseOverrideLine(line: string): DeadlineOverride | null {
  const match = TOOL_LINE.exec(line.trimEnd());
  if (!match) return null;
  if (match[1] === "不设期限") return { dueAt: null };
  const dueAt = normalizeDeadline(match[1]);
  return dueAt ? { dueAt } : null;
}

function overrideLines(lines: readonly string[]): { index: number; value: DeadlineOverride }[] {
  const matches: { index: number; value: DeadlineOverride }[] = [];
  let fence: string | null = null;
  for (const [index, line] of lines.entries()) {
    const open = /^ {0,3}(\`{3,}|~{3,})(.*)$/u.exec(line.trimEnd());
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length && !open[2].trim()) fence = null;
      continue;
    }
    if (open) { fence = open[1]; continue; }
    const value = parseOverrideLine(line);
    if (value) matches.push({ index, value });
  }
  return matches;
}

/** Recognize the ledger line outside code fences, even if a later edit adds prose below it. */
export function readDeadlineOverride(description?: string | null): DeadlineOverride | null {
  return overrideLines((description ?? "").split("\\n")).at(-1)?.value ?? null;
}

/** undefined restores auto; null explicitly disables the deadline. Preserves unrelated description text. */
export function withDeadlineOverride(description: string | null, value?: DeadlineOverride): string {
  const lines = (description ?? "").split("\\n");
  const indexes = new Set(overrideLines(lines).map(({ index }) => index));
  const body = lines.filter((_, index) => !indexes.has(index)).join("\\n").trimEnd();
  if (value === undefined) return body;
  const dueAt = value.dueAt === null ? "不设期限" : normalizeDeadline(value.dueAt);
  if (!dueAt) throw new Error("交期格式不正确。");
  const line = \`任务交期（人工设置）：\${dueAt}\`;
  const suffix = body ? \`\${body}\\n\\n\${line}\` : line;
  // An unclosed code fence would hide a new suffix from the reader. Put the
  // metadata before that body rather than changing how the person's text renders.
  return readDeadlineOverride(suffix) ? suffix : \`\${line}\\n\\n\${body}\`;
}

export function estimateTaskFinish(estimate?: DeadlineEstimate | null): string | null {
  if (!estimate?.stage.trim() || !estimate.evidenceId.trim() || !estimate.remaining.length) return null;
  const anchor = normalizeDeadline(estimate.asOf);
  if (!anchor) return null;
  let minutes = 0;
  for (const step of estimate.remaining) {
    if (!step.label.trim() || !Number.isSafeInteger(step.minutes) || step.minutes <= 0) return null;
    minutes += step.minutes;
  }
  if (minutes > 365 * 24 * 60) return null;
  return normalizeDeadline(new Date(Date.parse(anchor) + minutes * MINUTE).toISOString());
}

export function isTerminalTask(status: string): boolean {
  return status === "done" || status === "closed";
}

export function resolveTaskDeadline(facts: TaskDeadlineFacts) {
  const manual = readDeadlineOverride(facts.description);
  const explicit = facts.commitment?.evidence.id.trim() && facts.commitment.evidence.quote.trim()
    ? normalizeDeadline(facts.commitment.dueAt) : null;
  const terminal = isTerminalTask(facts.status);
  const estimateAt = terminal ? null : estimateTaskFinish(facts.estimate);
  const forecastAt = normalizeDeadline(facts.forecastAt) ?? estimateAt;
  const source: DeadlineSource = manual ? "human" : explicit ? "commitment" : estimateAt ? "suggested" : "unset";
  const dueAt = manual ? manual.dueAt : explicit ?? estimateAt;
  const firm = source === "human" || source === "commitment";
  const remainingMs = dueAt && Number.isFinite(facts.nowMs) ? Date.parse(dueAt) - facts.nowMs : null;
  const originalLead = facts.originalLeadMinutes;
  const nearByLead = typeof originalLead === "number" && Number.isFinite(originalLead) && originalLead > 0
    && remainingMs !== null && remainingMs <= originalLead * MINUTE * 0.25;
  const urgency: DeadlineUrgency = terminal || remainingMs === null ? "none"
    : remainingMs <= 0 ? "overdue" : remainingMs <= DAY || nearByLead ? "near" : "normal";
  const atRisk = !terminal && firm && dueAt !== null && forecastAt !== null && Date.parse(forecastAt) > Date.parse(dueAt);
  return {
    dueAt, source, urgency, atRisk, manual,
    confidence: source === "suggested" ? "low" as const : null,
    forecastAt,
    cardExpiresAt: normalizeDeadline(facts.cardExpiresAt),
    // Hints only; the owner is the recipient, never the workspace owner by default.
    // Suggestions, terminal tasks and normal/not-yet-due targets don't produce a reminder.
    reminderOwnerId: !terminal && firm && (atRisk || urgency === "overdue" || urgency === "near")
      ? facts.ownerId ?? null : null,
    evidence: source === "commitment" ? facts.commitment!.evidence : null,
    estimateEvidenceId: source === "suggested" ? facts.estimate!.evidenceId : null,
  };
}

export function displayLocalDeadline(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(value));
}

export function deadlineLocalInput(value: string | null): string {
  if (!value) return "";
  const instant = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return \`\${instant.getFullYear()}-\${pad(instant.getMonth() + 1)}-\${pad(instant.getDate())}T\${pad(instant.getHours())}:\${pad(instant.getMinutes())}\`;
}

/** Convert local form input into an absolute instant; reject DST gaps and ambiguous repeated times. */
export function parseDeadlineLocalInput(value: string): string | null {
  if (!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/u.test(value)) return null;
  const date = new Date(value);
  const t = date.getTime();
  if (!Number.isFinite(t) || deadlineLocalInput(date.toISOString()) !== value) return null;
  const otherOffsetSteps = [t - DAY, t + DAY].map((instant) => new Date(instant).getTimezoneOffset() - date.getTimezoneOffset());
  if (otherOffsetSteps.some((step) => step !== 0 && deadlineLocalInput(new Date(t + step * MINUTE).toISOString()) === value)) return null;
  return normalizeDeadline(date.toISOString());
}
`],
  ["components/task/controlCenter/taskDeadlineWrite.ts", null, `import { isTerminalTask, withDeadlineOverride } from "./taskDeadlineModel.ts";
import type { DeadlineOverride } from "./taskDeadlineModel.ts";

export interface DeadlineTaskSnapshot {
  id: string;
  status: string;
  revision?: number;
  description?: string | null;
  hasDescription?: boolean;
  isLegacy?: boolean;
  readOnlyReason?: string | null;
}

export type DeadlineTaskPatch = { description: string } | { clearDescription: true };
export interface DeadlineEditBase { taskId: string; description: string | null; revision: number }
export type DeadlineWritePlan =
  | { kind: "write"; taskId: string; patch: DeadlineTaskPatch; expectedRevision: number }
  | { kind: "unchanged" | "denied" | "conflict" | "tooLong" };

/** A board's summary can omit the body; missing data is not an empty description. */
export function getDeadlineEditBase(task: DeadlineTaskSnapshot, canAmend: boolean): DeadlineEditBase | null {
  if (!canAmend || task.isLegacy || task.readOnlyReason || isTerminalTask(task.status)
      || typeof task.revision !== "number" || !Number.isSafeInteger(task.revision) || task.revision < 0
      || (task.description === undefined && task.hasDescription !== false)) return null;
  return { taskId: task.id, description: task.description ?? null, revision: task.revision };
}

/** Preserve the full description; only the reserved line changes. No automatic writes or stale retries. */
export function planDeadlineWrite(task: DeadlineTaskSnapshot, canAmend: boolean, base: DeadlineEditBase,
  value?: DeadlineOverride, descriptionLimit = 50_000): DeadlineWritePlan {
  const current = getDeadlineEditBase(task, canAmend);
  if (!current) return { kind: "denied" };
  if (current.taskId !== base.taskId || current.description !== base.description || current.revision < base.revision) {
    return { kind: "conflict" };
  }
  const next = withDeadlineOverride(current.description, value);
  if (next === (current.description ?? "")) return { kind: "unchanged" };
  if (next.length > descriptionLimit) return { kind: "tooLong" };
  return {
    kind: "write", taskId: current.taskId,
    patch: next ? { description: next } : { clearDescription: true },
    expectedRevision: current.revision,
  };
}
`],
  ["components/task/controlCenter/TaskLoadMeter.tsx", null, `import { useId, useState } from 'react';

export interface LoadInput {
  confirmed:boolean;
  activeRuns:number;
  queued?:number;
  availability?:'active'|'busy'|'offline'|'error';
  lastActionAt?:string|number|Date|null;
}
export const LOAD_HOT_MS=120000;
const count=(n:number|undefined)=>Number.isFinite(n)?Math.max(0,Math.trunc(n!)):0;
export function deriveLoad(input:LoadInput,now=Date.now()){
  const runs=count(input.activeRuns),backlog=count(input.queued);
  const state=input.availability==='offline'||input.availability==='error'?'offline':!input.confirmed?(input.availability==='busy'?'unmapped':'unknown'):runs===0?'idle':runs===1?'light':runs===2?'busy':'critical';
  const filled=state==='critical'?5:state==='busy'?4:state==='light'?2:0;
  const last=input.lastActionAt==null?NaN:new Date(input.lastActionAt).getTime();
  return {state,filled,hot:state==='critical'&&last<=now&&now-last<=LOAD_HOT_MS,backlog,runs};
}
export function TaskLoadMeter({input,scope='task',inspect=false,name}:{input:LoadInput;scope?:'task'|'person';inspect?:boolean;name?:string}){
  const [open,setOpen]=useState(false),id=useId();const load=deriveLoad(input);
  const label=load.state==='unknown'?'当前执行情况未确认':load.state==='unmapped'?'已确认在忙，暂无法核实可见任务数量':load.state==='offline'?'当前不可用':load.state==='idle'?(scope==='task'?'当前无在途执行':'已确认空闲'):scope==='task'?\`\${load.runs} 位 Agent 正在推进这项任务\`:\`正在推进 \${load.runs} 项可见任务\`;
  const text=(name?\`\${name} · \`:'')+label+(load.backlog?\`，另有 \${load.backlog} 项等待\`:'');
  const bars=<span className="cc-load-meter" data-state={load.state} data-filled={load.filled} data-hot={load.hot||undefined} data-testid={\`load-meter-\${scope}\`} role="img" aria-label={text} title={text}>
    {[0,1,2,3,4].map(i=><span className="cc-load-segment" key={i} data-on={i<load.filled||undefined} aria-hidden="true"/>)}
    {load.backlog>0&&<span className="cc-load-backlog" aria-hidden="true"/>}
  </span>;
  if(!inspect)return bars;
  return <span className="cc-load-control"><button type="button" aria-label={text} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}>{bars}</button>{open&&<span id={id} className="cc-load-explanation">{text}</span>}</span>;
}
`],
  ["components/task/controlCenter/TaskOriginalMessages.tsx", null, `import { useEffect, useMemo, useState } from 'react';
import api from '../../../api/client';
import { getSocket, onSocketCreated } from '../../../api/socket';
import { useAuthStore } from '../../../store/authStore';
import type { Message, MessageAttachment } from '../../../store/messageStore';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { useServerStore } from '../../../store/serverStore';
import { useTaskStore, type Task } from '../../../store/taskStore';
import { taskSourceDisplay } from '../../../utils/taskConversation';
import { useImageLightboxStore } from '../../../store/imageLightboxStore';
import { fetchInlineAttachmentUrl } from '../../message/inlineAttachmentUrlCache';
import { downloadAttachmentById } from '../../message/downloadAttachment';
import { MessageMarkdownText } from '../../message/MessageMarkdownText';
import { TaskBrief } from './TaskBrief';
import { CenterSourceLink } from './CenterSourceLinks';
import type { Report } from './controlCenterModel';

type ReadState={key:string;rows:Message[];sourceMissing:boolean;conversationMissing:boolean};
function original(m:Message){return (m.senderType==='user'||m.senderType==='agent')&&(!m.messageType||m.messageType==='chat')&&!m.deletedAt&&!m.actionMetadata&&Boolean(m.content?.trim()||m.attachments?.length);}
function compare(a:Message,b:Message){return Date.parse(a.createdAt)-Date.parse(b.createdAt)||(a.seq??0)-(b.seq??0);}

export function chooseOriginals(source:Message|null,conversation:readonly Message[],instructionOnly:boolean){
  const rows=[...new Map(conversation.filter(original).map(m=>[m.id,m])).values()].sort(compare);
  const human=rows.filter(m=>m.senderType==='user').at(-1)??(source?.senderType==='user'?source:null);
  const result=rows.filter(m=>m.senderType==='agent'&&(!human||compare(m,human)>=0)).at(-1);
  // Lead with the actual latest instruction and the following authored output.
  // The first source remains readable below them when the task changed direction.
  return [...new Map([human,...(instructionOnly?[]:[result]),source].filter((m):m is Message=>!!m&&original(m)).map(m=>[m.id,m])).values()];
}
function OriginalFile({file,scope}:{file:MessageAttachment;scope:string}){
  const [image,setImage]=useState<{key:string;url:string|null}|null>(null);
  const isImage=/^image\\/(?:png|jpeg|gif|webp|avif)(?:;|$)/i.test(file.mimeType??'');
  const key=scope+'/'+file.id;
  useEffect(()=>{if(!isImage)return;let live=true;void fetchInlineAttachmentUrl(file.id).then(url=>{if(live)setImage({key,url});},()=>{if(live)setImage({key,url:null});});return()=>{live=false;};},[isImage,file.id,key]);
  const url=image?.key===key?image.url:null;
  if(isImage&&url)return <button type="button" className="cc-original-image" aria-label={\`放大\${file.filename}\`} onClick={()=>useImageLightboxStore.getState().openImage(url,file.filename)}><img src={url} alt={file.filename}/></button>;
  return <button type="button" className="cc-source-link text-foreground-link underline" onClick={()=>void downloadAttachmentById(file).catch(()=>setImage({key,url:null}))}>{file.filename}</button>;
}
function OriginalRow({message,scope,source}:{message:Message;scope:string;source:boolean}){
  const parts=useMemo(()=>[{type:'text' as const,text:message.content??''}],[message.content]);
  const date=new Date(message.createdAt);const stamp=Number.isFinite(+date)?date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'';
  return <article className="cc-original-row" data-message-id={message.id}>
    <header><strong>{message.senderName||'成员'}</strong><time dateTime={message.createdAt}>{stamp}</time>{source&&<span>最初来源</span>}</header>
    {message.content&&<div className="cc-rich-text"><MessageMarkdownText parts={parts}/></div>}
    {!!message.attachments?.length&&<div className="cc-original-files">{message.attachments.map(f=><OriginalFile key={f.id} file={f} scope={scope}/>)}</div>}
  </article>;
}
export function TaskOriginalMessages({task,report,localConversationId,instructionOnly=false,uniqueSource=false}:{task:Task;report?:Report;localConversationId?:string|null;instructionOnly?:boolean;uniqueSource?:boolean}){
  const serverId=useServerStore(s=>s.current?.id);const userId=useAuthStore(s=>s.user?.id);
  const src=taskSourceDisplay(task);const sourceId=src?.kind==='message'?src.id:null;
  const convo=localConversationId??(task.channelType==='joint'?null:task.conversationChannelId);
  const reportId=report?.id,reportChannel=report?.channelId;
  const knownUnique=useTaskStore(s=>{const rows=s.tasksByChannelId[task.channelId];return Boolean(sourceId&&s.loadedByChannelId[task.channelId]&&rows?.filter(t=>t.sourceRecorded!==false&&(t.sourceMessageId??t.hostMessageId)===sourceId).length===1);});
  const readSourceThread=uniqueSource||knownUnique;
  const key=JSON.stringify([serverId,userId,task.id,sourceId,convo,reportId,instructionOnly,readSourceThread]);
  const [state,setState]=useState<ReadState|null>(null);
  useEffect(()=>{
    if(!userId||!serverId)return;
    let revision=0;let handle:ReturnType<typeof setTimeout>|undefined;let current:AbortController|undefined;let closed=false,busy=false,again=false;
    const relevant=new Set<string>([convo,reportChannel].filter((s):s is string=>Boolean(s)));
    async function load(){
      if(document.hidden||closed)return;
      if(busy){again=true;return;}busy=true;
      const controller=new AbortController();current=controller;const ref=++revision;
      const options={headers:{'X-Server-Id':serverId},signal:controller.signal};
      async function context(id:string,ch:string,before=0){const {data}=await api.get<{targetMessageId?:string;messages:Message[]}>(\`/messages/context/\${encodeURIComponent(id)}\`,{...options,params:{channelId:ch,before,after:0}});const found=data.messages?.find(m=>m.id===id);if(!found||!original(found)||(id!==sourceId&&found.channelId!==ch&&!(task.channelType==='joint'&&found.channelId===task.conversationChannelId)))return [];return [found,...(before?data.messages.filter(m=>m.id!==id&&m.channelId===found.channelId&&original(m)):[])];}
      const rootPromise=sourceId?context(sourceId,task.channelId).then(rows=>rows[0]??null):Promise.resolve(null);
      async function readChannel(channelId:string){
        const path=\`/messages/channel/\${encodeURIComponent(channelId)}\`;
        const {data}=await api.get<{messages:Message[];hasMore?:boolean}>(path,{...options,params:{limit:36}});
        const allowed=(m:Message)=>m.channelId===channelId||(channelId===convo&&task.channelType==='joint'&&m.channelId===task.conversationChannelId);
        const rows=(data.messages??[]).filter(m=>allowed(m)&&original(m));
        if(data.hasMore&&!rows.some(m=>m.senderType==='user')){
          const {data:index}=await api.get<{items?:Array<{id:string}>}>(path+'/human-outline',{...options,params:{limit:1}});
          if(index.items?.[0]?.id)rows.push(...(await context(index.items[0].id,channelId)).filter(m=>allowed(m)&&m.senderType==='user'));
        }
        return rows;
      }
      const taskPromise=convo?readChannel(convo):Promise.resolve([]);
      const linkedPromise=rootPromise.then(source=>{
        if(!readSourceThread||!source?.threadId||source.threadId===convo)return [];
        relevant.add(source.threadId);return readChannel(source.threadId);
      });
      // A hit locates its original. A shared source thread never supplies adjacent replies as this task's work.
      const latestPromise=reportId&&reportChannel&&reportChannel!==convo?context(reportId,reportChannel):Promise.resolve([]);
      const [root,taskRows,latest,linked]=await Promise.allSettled([rootPromise,taskPromise,latestPromise,linkedPromise]);
      busy=false;if(again&&!closed){again=false;schedule();}
      if(closed||controller.signal.aborted||revision!==ref)return;
      const origin=root.status==='fulfilled'?root.value:null;
      const accepted=taskRows.status==='fulfilled'?taskRows.value:[];
      const additional=[...(latest.status==='fulfilled'?latest.value:[]),...(linked.status==='fulfilled'?linked.value:[])];
      setState({key,rows:chooseOriginals(origin,[...accepted,...additional],instructionOnly),sourceMissing:Boolean(sourceId&&!origin),conversationMissing:taskRows.status==='rejected'||latest.status==='rejected'||linked.status==='rejected'});
    }
    function schedule(){if(closed||handle)return;handle=setTimeout(()=>{handle=undefined;void load();},100);}
    const changed=(m:{id?:string;channelId?:string})=>{if(m?.id===sourceId||m?.id===reportId||(m?.channelId&&relevant.has(m.channelId)))schedule();};
    const off=subscribeMessageUpdated(changed);let unbind=()=>{};
    const bind=(socket:ReturnType<typeof getSocket>)=>{unbind();socket.on('message:new',changed);socket.on('connect',schedule);unbind=()=>{socket.off('message:new',changed);socket.off('connect',schedule);};};
    bind(getSocket());const offSocket=onSocketCreated(bind);const interval=setInterval(schedule,30000);window.addEventListener('focus',schedule);document.addEventListener('visibilitychange',schedule);void load();
    return()=>{closed=true;current?.abort();clearTimeout(handle);clearInterval(interval);off();offSocket();unbind();window.removeEventListener('focus',schedule);document.removeEventListener('visibilitychange',schedule);};
  },[key,userId,serverId,task.id,task.channelId,task.channelType,task.conversationChannelId,sourceId,convo,reportId,reportChannel,instructionOnly,readSourceThread]);
  const current=state?.key===key?state:null;
  const lastReport=current?.rows.find(m=>m.senderType==='agent');
  const verifiedReport=lastReport?{id:lastReport.id,channelId:lastReport.channelId,senderName:lastReport.senderName??'成员',content:lastReport.content,createdAt:lastReport.createdAt}:undefined;
  return <section tabIndex={0} className="cc-originals" aria-label="任务原消息" data-testid="task-original-messages">
    {!current?<p role="status">正在读取原消息…</p>:<>
      {current.rows.map(m=><OriginalRow key={m.id} message={m} source={m.id===sourceId&&current.rows.length>1} scope={key}/>)}
      {(current.sourceMissing||current.conversationMissing)&&<p className="text-caption text-foreground-muted">{current.sourceMissing?'最初来源消息当前不可读。':'部分任务原消息暂时无法读取。'}</p>}
      {!current.rows.length&&!current.sourceMissing&&!current.conversationMissing&&<p className="text-caption text-foreground-muted">此任务尚无可读的原消息。</p>}
      {current.rows.length>0&&<CenterSourceLink item={{channelId:current.rows[0].channelId,messageId:current.rows[0].id,label:'在原会话中定位'}}/>}
      {!instructionOnly&&current.rows.length>0&&<details className="cc-brief-disclosure"><summary>任务摘要</summary><TaskBrief item={{task,report:verifiedReport}}/></details>}
    </>}
  </section>;
}
`],
  ["components/task/controlCenter/TaskStageStrip.tsx", null, `import { useMemo } from "react";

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
 * - A milestone without an explicit \`stage\` is dropped; its text is never
 *   mined for keywords (so "布局已完成" cannot silently mean the build stage).
 * - The report id and original sentence are preserved on the evidence.
 * - \`task_fact\` only supplies what the native status proves: done → deliver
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
        note: input.note ?? (input.completed ? undefined : \`待做：\${input.text}\`),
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
  if (owner.availability === "error") return \`负责人：@\${owner.name}（不可用）\`;
  if (owner.availability === "offline") return \`负责人：@\${owner.name}（离线）\`;
  return \`负责人：@\${owner.name}\`;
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
    current.note && current.evidence ? current.note : current.state==='unconfirmed' ? '阶段待确认' : \`\${current.label} · \${STATE_LABEL[current.state]}\`,
    next?.evidence ? \`下一步：\${next.note??next.evidence.label??next.label}\` : undefined,
    blocker ?? ownerLine(owner),
  ].filter(Boolean);

  if (variant === "detail") {
    return (
      <section
        className={\`flex flex-col gap-2 \${className}\`}
        data-testid="task-stage-strip"
        data-variant="detail"
        aria-label={\`任务阶段：\${task.title}\`}
      >
        <ol className="flex flex-col gap-2">
          {stages.map((stage) => (
            <li key={stage.key} className="flex items-start gap-2" data-testid={\`task-stage-\${stage.key}\`} data-state={stage.state}>
              <span aria-hidden className={\`mt-1.5 h-2 w-2 shrink-0 rounded-full \${dotClass(stage.state)}\`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-callout font-medium text-foreground">{stage.label}</span>
                  <span className={\`text-footnote \${stateTextClass(stage.state)}\`}>{STATE_LABEL[stage.state]}</span>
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
      className={\`flex flex-col gap-1 \${className}\`}
      data-testid="task-stage-strip"
      data-variant="compact"
      aria-label={\`任务阶段：\${task.title}\`}
    >
      <ol className="flex items-center gap-1" aria-label="任务阶段">
        {stages.map((stage) => (
          <li key={stage.key} className="min-w-0 flex-1" title={\`\${stage.label}：\${STATE_LABEL[stage.state]}\${stage.note ? \`（\${stage.note}）\` : ""}\`}>
            <span
              role={onSelectStage ? "button" : undefined}
              tabIndex={onSelectStage ? 0 : undefined}
              className={\`block h-1.5 w-full rounded-full \${stageFill(stage.state)} \${onSelectStage ? "cursor-pointer" : ""}\`}
              data-testid={\`task-stage-\${stage.key}\`}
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
              <span className="sr-only">{\`\${stage.label}：\${STATE_LABEL[stage.state]}\`}</span>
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
`],
  ["components/task/controlCenter/TaskStudio.tsx", null, `import { useEffect, useRef, useState } from 'react';
import { useAgentActivitySubscription } from '../../../store/agentActivitySubscriptions';
import { useHorizontalBrowse } from './useHorizontalBrowse';
import { Button } from '@botiverse/raft-ui';
import { ChevronLeft, ChevronRight, ClipboardList, MessageSquare } from 'lucide-react';
import { TaskOriginalMessages } from './TaskOriginalMessages';
import { TaskLoadMeter, type LoadInput } from './TaskLoadMeter';
import { briefMarkdown } from './TaskBrief';
import InlineMarkdownPreview from '../../markdown/InlineMarkdownPreview';
import { CenterThumbnail } from './CenterThumbnail';
import { CenterArtifactCover } from './CenterArtifactCover';
import { TaskDeadline } from './TaskDeadline';
import { deadlineFactsFor } from './deadlineFactsFor';
import { shortUpdate } from './centerDisplayText';
import { reportVersions } from './reportVersion';
import { TaskStageStrip } from './TaskStageStrip';
import { stageReportsFor } from './stageReportsFor';
import type { CenterItem } from './controlCenterModel';

export function TaskStudio({items,storageKey,open,stateText,rankOf,taskLoad,workersOf,uniqueSource,openDecisionOnPick=false,initialKey}:{
  items:readonly CenterItem[];storageKey:string;workersOf:(i:CenterItem)=>readonly string[];uniqueSource:(i:CenterItem)=>boolean;taskLoad:(item:CenterItem)=>LoadInput;openDecisionOnPick?:boolean;initialKey?:string|null;open:(i:CenterItem)=>void;stateText:(i:CenterItem)=>string;rankOf:(id:string|undefined)=>number|null;
}){
  const [selected,setSelected]=useState<string|null>(()=>{if(initialKey)return initialKey;try{return sessionStorage.getItem(storageKey);}catch{return null;}});
  const container=useRef<HTMLDivElement>(null);const [pageSize,setPageSize]=useState(4);
  useEffect(()=>{const el=container.current;if(!el)return;const measure=()=>{if(el.clientWidth>0)setPageSize(Math.min(8,Math.max(2,Math.floor((el.clientWidth-76)/78))));};measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[]);
  const index=Math.max(0,items.findIndex(i=>i.key===selected));const item=items[index];
  useAgentActivitySubscription(item?.task?.claimedByType==='agent'?(item.task.claimedById??''):'');
  const pages=Math.ceil(items.length/pageSize),page=Math.floor(index/pageSize);
  function select(i:CenterItem){setSelected(i.key);try{sessionStorage.setItem(storageKey,i.key);}catch{}}
  const browse=useHorizontalBrowse(by=>{const target=items[index+by];if(target)select(target);});
  if(!item)return <p className="cc-empty">当前没有符合条件的任务。</p>;
  const title=briefMarkdown(item.decision?item.title:item.task?.title||item.title);
  const workers=workersOf(item);
  const personLabel=workers.length?workers.slice(0,2).join('、')+(workers.length>2?\` +\${workers.length-2}\`:''):item.task?.claimedByName??'';
  const report=shortUpdate(item.report?.content||item.task?.description||'');
  const versions=reportVersions(item.decision?'':item.report?.content??'');
  const artifact=!item.decision&&!versions.pending&&!versions.ambiguousReview&&item.report?.content.includes('/artifacts/')?item.report.content:null;
  return <div className="cc-studio" ref={container} data-testid="task-studio">
    <section {...browse} className="cc-spotlight" aria-label="当前任务" key={item.key}>
      <div className="cc-studio-art">
        <CenterThumbnail item={item} expanded/>{artifact&&<CenterArtifactCover text={artifact}/>}
        <div className="cc-studio-no-image"><ClipboardList size={36} aria-hidden="true"/><p>{report||title}</p></div>
      </div>
      <div className="cc-studio-caption">
        <div className="cc-meta">{!item.decision&&item.task?<span className="cc-work-identity"><span title={workers.length?workers.join('、'):\`负责人 \${personLabel}\`}>{personLabel}</span><TaskLoadMeter input={taskLoad(item)} inspect name={item.task.title}/></span>:<span>{stateText(item)}</span>}{rankOf(item.task?.id) && <span>优先 {rankOf(item.task?.id)}</span>}</div>
        <h2 className="text-headline font-bold text-foreground"><InlineMarkdownPreview markdown={title}/></h2>
        {item.task&&!item.decision&&<TaskOriginalMessages task={item.task} report={item.report} uniqueSource={uniqueSource(item)}/>}
        {versions.published&&<span className="cc-version-status text-caption text-foreground-muted">线上 {versions.published}</span>}
        {item.task&&<TaskStageStrip task={item.task} reports={stageReportsFor(item)} variant="compact"/>}
        {item.task&&<TaskDeadline compact task={item.task} {...deadlineFactsFor(item)} nowMs={Date.now()}/>}
        <div className="cc-studio-controls"><span className="text-caption text-foreground-muted">{item.decision?.place}</span><Button type="button" variant={item.decision?'default':'outline'} size="sm" onClick={()=>open(item)}><MessageSquare size={14}/>{item.decision?'查看并决定':'回复与分配'}</Button></div>
      </div>
    </section>
    <nav className="cc-task-rail" aria-label="选择任务">
      <Button type="button" size="sm" variant="ghost" disabled={page===0} aria-label="上一组任务" onClick={()=>select(items[(page-1)*pageSize])}><ChevronLeft/></Button>
      <div className="cc-task-portraits" style={{gridTemplateColumns:\`repeat(\${Math.min(pageSize,items.length)},minmax(0,1fr))\`}}>
        {items.slice(page*pageSize,(page+1)*pageSize).map(i=><button type="button" key={i.key} className="cc-portrait" aria-current={i.key===item.key?'true':undefined} aria-label={shortUpdate(i.decision?i.title:i.task?.title||i.title)} onClick={()=>{select(i);if(openDecisionOnPick&&i.decision)open(i);}}>
          <span className="cc-portrait-art"><ClipboardList aria-hidden="true"/><CenterThumbnail item={i}/></span><span>{shortUpdate(i.task?.title||i.title)}</span>
        </button>)}
      </div>
      <Button type="button" size="sm" variant="ghost" disabled={page+1>=pages} aria-label="下一组任务" onClick={()=>select(items[(page+1)*pageSize])}><ChevronRight/></Button>
    </nav>
    <p className="cc-studio-position text-caption text-foreground-muted" aria-live="polite">第 {index+1}/{items.length} 项</p>
  </div>;
}
`],
  ["components/task/controlCenter/taskTimeData.ts", null, `import { isTerminalTask, normalizeDeadline } from "./taskDeadlineModel.ts";
import type { resolveTaskDeadline } from "./taskDeadlineModel.ts";

export type TaskTimeDeadline = Pick<ReturnType<typeof resolveTaskDeadline>,
  "dueAt" | "forecastAt" | "source" | "urgency" | "atRisk">;

/** Do not pass task createdAt, assignment, or online/working status as a start. */
export interface ObservedTaskDate {
  at: string;
  evidence: { id: string; label: string };
}

export interface TaskTimeRow {
  id: string;
  title: string;
  status: string;
  /** Pass the same resolved facts used by the task deadline component. */
  deadline: TaskTimeDeadline;
  stageLabel?: string | null;
  ownerLabel?: string | null;
  started?: ObservedTaskDate | null;
  finished?: ObservedTaskDate | null;
}

export type TimeMarkKind = "start" | "forecast" | "due" | "finish";
export interface TimeMark { kind: TimeMarkKind; at: string; label: string; evidence?: ObservedTaskDate["evidence"] }
export interface TimeSpan { from: string; to: string; kind: "observed" | "forecast" }
export interface ResolvedTimeRow extends TaskTimeRow {
  marks: TimeMark[];
  span: TimeSpan | null;
  timeConflict: boolean;
  rank: number;
  orderDueAt: number;
  urgencyLabel: string;
}

export interface TimeAxis { startMs: number; endMs: number; ticksMs: readonly number[]; stepMs: number }
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const AXIS_STEPS = [HOUR, 2*HOUR, 4*HOUR, 6*HOUR, 12*HOUR, DAY, 2*DAY, 4*DAY, 7*DAY, 14*DAY, 28*DAY, 56*DAY, 112*DAY, 365*DAY];

function observation(kind: "start" | "finish", record?: ObservedTaskDate | null): TimeMark | null {
  if (!record?.evidence.id.trim() || !record.evidence.label.trim()) return null;
  const at = normalizeDeadline(record.at);
  return at ? { kind, at, label: kind === "start" ? "已知开始" : "实际完成", evidence: record.evidence } : null;
}

/** Chronology at each row is independent of urgency ordering. No synthesized dates. */
export function resolveTimeRow(task: TaskTimeRow): ResolvedTimeRow {
  const terminal = isTerminalTask(task.status);
  const start = observation("start", task.started);
  const finish = observation("finish", task.finished);
  const forecastAt = normalizeDeadline(task.deadline.forecastAt);
  const dueAt = task.deadline.source === "unset" ? null : normalizeDeadline(task.deadline.dueAt);
  const suggested = task.deadline.source === "suggested";
  const forecast: TimeMark | null = forecastAt ? { kind: "forecast", at: forecastAt, label: "预计完成" } : null;
  const due: TimeMark | null = dueAt ? { kind: "due", at: dueAt,
    label: suggested ? "建议交期" : task.deadline.source === "human" ? "交期（人工）" : task.deadline.source === "commitment" ? "交期（承诺）" : "交期" } : null;
  // A due date is not a work endpoint. No elapsed work is inferred from the current clock.
  // Don't carry a projected interval past closing the task or a confirmed actual finish.
  const end = finish ?? (terminal ? null : forecast);
  const timeConflict = Boolean(start && end && Date.parse(end.at) < Date.parse(start.at));
  const span: TimeSpan | null = start && end && Date.parse(end.at) > Date.parse(start.at)
    ? { from: start.at, to: end.at, kind: finish ? "observed" : "forecast" } : null;

  let rank: number;
  let urgencyLabel: string;
  if (terminal) { rank = 6; urgencyLabel = task.status === "done" ? "已完成" : "已关闭"; }
  else if (!due) { rank = 5; urgencyLabel = "交期未定"; }
  else if (!suggested && task.deadline.urgency === "overdue") { rank = 0; urgencyLabel = "已逾期"; }
  else if (!suggested && task.deadline.atRisk) { rank = 1; urgencyLabel = "预计误期"; }
  else if (!suggested && task.deadline.urgency === "near") { rank = 2; urgencyLabel = "临近交期"; }
  else if (suggested && (task.deadline.urgency === "overdue" || task.deadline.urgency === "near")) {
    rank = 3; urgencyLabel = task.deadline.urgency === "overdue" ? "建议时间已过" : "临近建议时间";
  } else { rank = 4; urgencyLabel = suggested ? "建议时间" : "交期已定"; }
  return { ...task, marks: [start, forecast, due, finish].filter((mark): mark is TimeMark => mark !== null), span,
    timeConflict, rank, urgencyLabel, orderDueAt: dueAt ? Date.parse(dueAt) : Number.POSITIVE_INFINITY };
}

/** Actual urgency first, then an earlier due date, then input order (stable sort). */
export function rankTimeRows(tasks: readonly TaskTimeRow[]): ResolvedTimeRow[] {
  return tasks.map(resolveTimeRow).sort((a, b) => a.rank - b.rank || (a.orderDueAt === b.orderDueAt ? 0 : a.orderDueAt - b.orderDueAt));
}

/** Shared linear time domain across pages and table/plot views; ticks are absolute instants. */
export function buildTimeAxis(rows: readonly ResolvedTimeRow[], maxTicks = 5): TimeAxis | null {
  const count = Number.isFinite(maxTicks) ? Math.min(12, Math.max(3, Math.floor(maxTicks))) : 5;
  let min = Number.POSITIVE_INFINITY, max = Number.NEGATIVE_INFINITY;
  for (const row of rows) for (const { at } of row.marks) {
    const instant = Date.parse(at);
    if (instant < min) min = instant;
    if (instant > max) max = instant;
  }
  if (!Number.isFinite(min)) return null;
  const steps = [...AXIS_STEPS];
  for (let step = steps.at(-1)!; step < (max - min) * 2; step *= 2) steps.push(step * 2);
  for (const stepMs of steps) {
    let startMs = Math.floor(min / stepMs) * stepMs;
    let endMs = Math.ceil(max / stepMs) * stepMs;
    if (startMs === endMs) { startMs -= stepMs; endMs += stepMs; }
    const intervals = (endMs - startMs) / stepMs;
    if (intervals + 1 > count) continue;
    return { startMs, endMs, stepMs, ticksMs: Array.from({ length: intervals + 1 }, (_, i) => startMs + i * stepMs) };
  }
  return null;
}

/** Plot endpoints use the same linear scale as the tick grid. */
export function timeAxisPercent(axis: TimeAxis, value: string | number): number {
  const t = typeof value === "number" ? value : Date.parse(value);
  return 100 * ((t - axis.startMs) / (axis.endMs - axis.startMs));
}

export function timePageBounds(count: number, requestedPage: number, requestedSize: number) {
  const size = Number.isFinite(requestedSize) ? Math.min(8, Math.max(1, Math.floor(requestedSize))) : 1;
  const pages = Math.max(1, Math.ceil(count / size));
  const page = Number.isFinite(requestedPage) ? Math.max(0, Math.min(pages - 1, Math.floor(requestedPage))) : 0;
  return { page, pages, from: page * size, to: Math.min(count, (page + 1) * size) };
}
`],
  ["components/task/controlCenter/TaskTimeSlot.tsx", null, `import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { SegmentedControl, SegmentedControlItem, SegmentedControlLabel } from '@botiverse/raft-ui';
import type { Task } from '../../../store/taskStore';
import { useOpenTask } from '../useOpenTask';
import { useOpenTaskOnTasksPage } from '../tasksPage/tasksPageOpen';

type TimeHost={node:HTMLElement;open:(task:Task)=>void};
const hosts=new Set<TimeHost>(),listeners=new Set<()=>void>();
function subscribe(notify:()=>void){listeners.add(notify);return()=>{listeners.delete(notify);};}
function current(){return [...hosts].at(-1)??null;}
export const useNativeTimeHost=()=>useSyncExternalStore(subscribe,current,()=>null);

/** Both entries receive the same authorized task projections. The route's own
 * open handler keeps native task detail navigation and browser history intact. */
export function TaskTimeSlot({children,taskV2=false}:{children:ReactNode;taskV2?:boolean}){
  const [mode,setMode]=useState<'time'|'native'>('time');const [usedNative,setUsedNative]=useState(false);
  const ref=useRef<HTMLDivElement>(null);const openLegacy=useOpenTask(),openPage=useOpenTaskOnTasksPage();
  const open=useCallback((t:Task)=>(taskV2?openPage:openLegacy)(t),[taskV2,openPage,openLegacy]);
  useLayoutEffect(()=>{
    if(mode!=='time'||!ref.current)return;
    const host={node:ref.current,open};hosts.add(host);listeners.forEach(f=>f());
    return()=>{hosts.delete(host);listeners.forEach(f=>f());};
  },[mode,open]);
  return <div className="cc-tasks-route">
    <div className="cc-time-toolbar"><SegmentedControl aria-label="任务视图" value={mode} onValueChange={v=>{setMode(v as typeof mode);if(v==='native')setUsedNative(true);}}>
      <SegmentedControlItem value="time"><SegmentedControlLabel>时间</SegmentedControlLabel></SegmentedControlItem><SegmentedControlItem value="native"><SegmentedControlLabel>搜索与筛选</SegmentedControlLabel></SegmentedControlItem>
    </SegmentedControl></div>
    <div className={mode==='time'?'cc-native-time':'hidden'} ref={ref} data-testid="native-task-time"/>
    {usedNative&&<div className={mode==='native'?'cc-original-task-view':'hidden'}>{children}</div>}
  </div>;
}
`],
  ["components/task/controlCenter/taskTimeView.css", null, `/* Chart uses mark geometry, not hue, for meaning. All ink is from the current Raft theme. */
.raft-task-time {
  --rtt-label-width: clamp(8.5rem, 25%, 14rem);
  --rtt-edge: 15px;
  --rtt-grid: var(--line-hairline, GrayText);
  --rtt-ink: var(--foreground, CanvasText);
  --rtt-secondary: var(--foreground-muted, CanvasText);
  --rtt-paper: var(--layer-canvas, Canvas);
  container-type: inline-size;
  min-width: 0;
  color: var(--rtt-ink);
  font-size: .875rem;
  line-height: 1.45;
}
.raft-task-time :is(.rtt-header, .rtt-pages) { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.raft-task-time .rtt-header h3 { margin: 0; font-size: 1rem; font-weight: 650; }
.raft-task-time .rtt-header p { margin: .2rem 0 0; color: var(--rtt-secondary); font-size: .75rem; }
.raft-task-time :is(.rtt-legend, .rtt-rows) { margin: 0; padding: 0; list-style: none; }
.raft-task-time .rtt-legend { display: flex; flex-wrap: wrap; gap: .25rem .85rem; margin: .55rem 0; font-size: .75rem; color: var(--rtt-secondary); }
.raft-task-time .rtt-legend li { display: inline-flex; align-items: center; gap: .25rem; white-space: nowrap; }
.raft-task-time .rtt-glyph { width: 14px; height: 14px; flex: none; color: var(--rtt-ink); }
.raft-task-time :is(.rtt-legend-solid, .rtt-legend-dash) { width: 14px; border-top: 2px solid var(--rtt-ink); }
.raft-task-time .rtt-legend-dash { border-top-style: dashed; }
.raft-task-time :is(.rtt-axis, .rtt-row) { display: grid; grid-template-columns: var(--rtt-label-width) minmax(0, 1fr); align-items: center; }
.raft-task-time .rtt-axis-title { color: var(--rtt-secondary); font-size: .75rem; padding-left: .4rem; }
.raft-task-time .rtt-plot-padding { padding-inline: var(--rtt-edge); min-width: 0; }
.raft-task-time .rtt-tick-wrap { height: 24px; }
.raft-task-time .rtt-plot-inner { position: relative; width: 100%; height: 100%; }
.raft-task-time .rtt-tick { position: absolute; transform: translateX(-50%); top: 1px; color: var(--rtt-secondary); font-size: .75rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.raft-task-time .rtt-tick[data-edge="first"] { transform: none; }
.raft-task-time .rtt-tick[data-edge="last"] { transform: translateX(-100%); }
.raft-task-time .rtt-row { min-width: 0; border-top: 1px solid var(--rtt-grid); }
.raft-task-time .rtt-row:last-child { border-bottom: 1px solid var(--rtt-grid); }
.raft-task-time .rtt-row-heading { min-width: 0; padding: .35rem .65rem .35rem 0; }
.raft-task-time .rtt-task-link { height: auto; min-height: 26px; max-width: 100%; white-space: normal; overflow-wrap: anywhere; text-align: left; justify-content: flex-start; padding: .25rem .4rem; font-weight: 600; }
.raft-task-time .rtt-meta { display: block; padding-inline: .4rem; color: var(--rtt-secondary); font-size: .75rem; overflow-wrap: anywhere; }
.raft-task-time .rtt-plot { height: 98px; }
.raft-task-time .rtt-grid { position: absolute; inset-block: 0; width: 1px; background: var(--rtt-grid); pointer-events: none; }
.raft-task-time .rtt-mark {
  position: absolute;
  display: grid;
  width: 26px;
  height: 24px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 4px;
  color: var(--rtt-ink);
  background: transparent;
  transform: translate(-50%, -50%);
  cursor: pointer;
}
.raft-task-time .rtt-mark[data-mark="start"] { top: 13px; }
.raft-task-time .rtt-mark[data-mark="forecast"] { top: 37px; }
.raft-task-time .rtt-mark[data-mark="due"] { top: 61px; }
.raft-task-time .rtt-mark[data-mark="finish"] { top: 85px; }
.raft-task-time .rtt-mark .rtt-glyph { background: var(--rtt-paper); box-shadow: 0 0 0 2px var(--rtt-paper); border-radius: 2px; }
.raft-task-time .rtt-span { position: absolute; display: grid; align-items: center; top: 1px; min-width: 1px; height: 24px; padding: 0; border: 0; color: var(--rtt-ink); background: transparent; cursor: pointer; }
.raft-task-time .rtt-span span { display: block; width: 100%; height: 2px; background: currentColor; border-radius: 4px; }
.raft-task-time .rtt-span[data-span="forecast"] span { background: repeating-linear-gradient(90deg, currentColor 0 5px, transparent 5px 9px); }
.raft-task-time :is(.rtt-mark, .rtt-span):hover { background: var(--fill-subtle, transparent); }
.raft-task-time :is(.rtt-mark, .rtt-span):focus-visible { outline: 2px solid var(--line-strong, CanvasText); outline-offset: -2px; }
.raft-task-time :is(.rtt-empty-dates, .rtt-inspection) { margin: 0; color: var(--rtt-secondary); font-size: .75rem; padding: .45rem .4rem; }
.raft-task-time .rtt-inspection { min-height: 35px; font-variant-numeric: tabular-nums; }
.raft-task-time .rtt-inspection strong { color: var(--rtt-ink); }
.raft-task-time .rtt-table { table-layout: fixed; border-collapse: collapse; width: 100%; font-size: .75rem; }
.raft-task-time .rtt-table :is(th, td) { text-align: left; border-top: 1px solid var(--rtt-grid); padding: .35rem .25rem; vertical-align: top; overflow-wrap: anywhere; }
.raft-task-time .rtt-table thead th:first-child { width: 28%; }
.raft-task-time .rtt-table caption { text-align: left; padding: .4rem .25rem; color: var(--rtt-secondary); }
.raft-task-time .rtt-table time { font-variant-numeric: tabular-nums; }
.raft-task-time .rtt-pages { margin-top: .25rem; }
.raft-task-time .rtt-pages span { color: var(--rtt-secondary); font-size: .75rem; font-variant-numeric: tabular-nums; }
@container (max-width: 640px) {
  .raft-task-time :is(.rtt-axis, .rtt-row) { grid-template-columns: minmax(0, 1fr); }
  .raft-task-time .rtt-axis-title { display: none; }
  .raft-task-time .rtt-row-heading { padding-bottom: .15rem; }
  .raft-task-time .rtt-meta { display: inline-block; }
}
@media (forced-colors: active) {
  .raft-task-time .rtt-mark .rtt-glyph { box-shadow: none; }
  .raft-task-time .rtt-grid { background: GrayText; }
  .raft-task-time .rtt-span span { height: 0; background: none; border-top: 2px solid CanvasText; }
  .raft-task-time .rtt-span[data-span="forecast"] span { background: none; border-top: 2px dashed CanvasText; }
}
`],
  ["components/task/controlCenter/TaskTimeView.tsx", null, `import { Button } from "@botiverse/raft-ui";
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
    aria-label={\`打开任务：\${row.title}\`}>{row.title}</Button>;
}

function DateTicks({ axis, formatter }: { axis: TimeAxis; formatter: Intl.DateTimeFormat }) {
  return <div className="rtt-axis" data-testid="task-time-axis">
    <span className="rtt-axis-title">日期</span>
    <div className="rtt-plot-padding rtt-tick-wrap">
      <div className="rtt-plot-inner">
        {axis.ticksMs.map((tick, index) => <time key={tick} dateTime={new Date(tick).toISOString()}
          className="rtt-tick" data-edge={index === 0 ? "first" : index === axis.ticksMs.length - 1 ? "last" : undefined}
          style={{ left: \`\${timeAxisPercent(axis, tick)}%\` }} title={formatter.format(tick)}>{formatter.format(tick)}</time>)}
      </div>
    </div>
  </div>;
}

interface Inspection { taskId: string; mark?: TimeMarkKind; span?: true }

function Plot({ row, axis, formatter, onOpenTask, inspect, uninspect }: {
  row: ResolvedTimeRow; axis: TimeAxis | null; formatter: Intl.DateTimeFormat; onOpenTask: TaskTimeViewProps["onOpenTask"];
  inspect: (target: Inspection) => void; uninspect: (target: Inspection) => void;
}) {
  const span = row.span;
  const timing = span ? { taskId: row.id, span: true as const } : undefined;
  const label = span ? \`\${span.kind === "observed" ? "实际起止区间" : "已知起点到预计完成"}：\${formatter.format(Date.parse(span.from))} 至 \${formatter.format(Date.parse(span.to))}\` : "";
  return <li className="rtt-row" data-testid="task-time-row" data-task-id={row.id}>
    <div className="rtt-row-heading">
      <TaskName row={row} onOpenTask={onOpenTask} />
      <span className="rtt-meta">{[row.urgencyLabel, row.stageLabel, row.ownerLabel].filter(Boolean).join(" · ")}</span>
      {!row.marks.some(({ kind }) => kind === "start") && <span className="rtt-meta">未记录开始</span>}
      {row.timeConflict && <span className="rtt-meta">起止时间冲突，未画区间</span>}
    </div>
    {axis && row.marks.length > 0 ? <div className="rtt-plot-padding rtt-plot" data-testid="task-time-plot">
      <div className="rtt-plot-inner">
        {axis.ticksMs.map((tick) => <span key={tick} className="rtt-grid" style={{ left: \`\${timeAxisPercent(axis, tick)}%\` }} aria-hidden="true" />)}
        {span && timing && <button type="button" className="rtt-span" data-span={span.kind} aria-label={label} title={label}
          style={{ left: \`\${timeAxisPercent(axis, span.from)}%\`, width: \`\${timeAxisPercent(axis, span.to) - timeAxisPercent(axis, span.from)}%\` }}
          onPointerEnter={() => inspect(timing)} onPointerLeave={(event) => { if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) uninspect(timing); }} onFocus={() => inspect(timing)}
          onBlur={() => uninspect(timing)} onClick={() => inspect(timing)}><span /></button>}
        {row.marks.map((mark) => {
          const target = { taskId: row.id, mark: mark.kind };
          const name = \`\${row.title} · \${mark.label}：\${formatter.format(Date.parse(mark.at))}\`;
          return <button key={mark.kind} type="button" className="rtt-mark" aria-label={name} title={name}
            data-mark={mark.kind} data-at={mark.at} style={{ left: \`\${timeAxisPercent(axis, mark.at)}%\` }}
            onPointerEnter={() => inspect(target)} onPointerLeave={(event) => { if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) uninspect(target); }} onFocus={() => inspect(target)}
            onBlur={() => uninspect(target)} onClick={() => inspect(target)}><MarkGlyph kind={mark.kind} /></button>;
        })}
      </div>
    </div> : <span className="rtt-empty-dates">暂无可标注的日期，仍可打开任务。</span>}
  </li>;
}

export function TaskTimeView({ tasks, onOpenTask, timeZone, pageSize }: TaskTimeViewProps) {
  const heading = useId();
  const narrow = useSyncExternalStore(subscribeNarrow, getNarrow, getServerNarrow);
  const [page, setPage] = useState(0);
  const [table, setTable] = useState(false);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const rows = useMemo(() => rankTimeRows(tasks), [tasks]);
  const axis = useMemo(() => buildTimeAxis(rows, narrow ? 3 : 5), [rows, narrow]);
  const bounds = timePageBounds(rows.length, page, pageSize ?? (narrow ? 2 : 4));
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
      <div><h3 id={heading}>{"任务时间"}</h3><p>{\`按紧迫度排序 · \${formatter.resolvedOptions().timeZone}\`}</p></div>
      <Button size="sm" variant="ghost" type="button" aria-pressed={table} onClick={() => { setTable(!table); setInspection(null); }}>
        {table ? "切回时间图" : "看日期表"}
      </Button>
    </header>
    {rows.length === 0 ? <p className="rtt-empty-dates">{"没有可显示的任务。"}</p> : <>
      {!table && <>
        <ul className="rtt-legend" aria-label="图例">
          {legend.map(({ kind, text }) => <li key={kind}><MarkGlyph kind={kind} />{text}</li>)}
          <li><span className="rtt-legend-solid" aria-hidden="true" />{"实际区间"}</li>
          <li><span className="rtt-legend-dash" aria-hidden="true" />{"预计区间"}</li>
        </ul>
        {axis && <DateTicks axis={axis} formatter={tickFormatter} />}
        <ul className="rtt-rows" aria-label="按紧迫度排列的任务">
          {visible.map((row) => <Plot key={row.id} row={row} axis={axis} formatter={formatter} onOpenTask={onOpenTask} inspect={setInspection} uninspect={uninspect} />)}
        </ul>
        <div className="rtt-inspection" role="status">
          {focusedMark ? <><strong>{formatter.format(Date.parse(focusedMark.at))}</strong>{\` · \${focusedMark.label}\`}
            {focusedMark.evidence && <span title={focusedMark.evidence.label}>{" · 依据见任务记录"}</span>}</>
            : focusedSpan ? <><strong>{formatter.format(Date.parse(focusedSpan.from))}{" — "}{formatter.format(Date.parse(focusedSpan.to))}</strong>{\` · \${focusSpanLabel}\`}</>
              : <span>{"指向、点或用键盘聚焦日期标记可看详情；日期表始终可读。"}</span>}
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
      <nav className="rtt-pages" aria-label="时间视图分页">
        <Button size="sm" variant="ghost" type="button" disabled={bounds.page === 0} onClick={() => move(bounds.page - 1)}>{"上一页"}</Button>
        <span aria-live="polite">{\`第 \${bounds.page + 1} / \${bounds.pages} 页 · \${rows.length} 项\`}</span>
        <Button size="sm" variant="ghost" type="button" disabled={bounds.page + 1 >= bounds.pages} onClick={() => move(bounds.page + 1)}>{"下一页"}</Button>
      </nav>
    </>}
  </section>;
}
`],
  ["components/task/controlCenter/timelineRows.ts", null, `import type { CenterItem } from './controlCenterModel';
import { deadlineFactsFor } from './deadlineFactsFor';
import { normalizeDeadline, resolveTaskDeadline } from './taskDeadlineModel';
import { rankTimeRows, type TaskTimeRow } from './taskTimeData';
import { stageReportsFor } from './stageReportsFor';
const instant=String.raw\`(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2}))\`;
const actualStart=new RegExp(\`(?:实际开工|实际开始|开工时间)\\\\s*[:：]\\\\s*\${instant}\`);

export function timelineRows(items:readonly CenterItem[],nowMs:number){
  const rows=new Map<string,TaskTimeRow>();
  for(const item of items){
    const {task,report}=item;if(!task||rows.has(task.id))continue;
    const content=[report?.content,task.description].filter(Boolean).join('\\n');
    const startAt=normalizeDeadline(actualStart.exec(content)?.[1]);
    const completed=task.status==='done'?normalizeDeadline(task.completedAt):null;
    const stages=stageReportsFor(item);
    rows.set(task.id,{
      id:task.id,title:task.title,status:task.status,ownerLabel:task.claimedByName,
      stageLabel:stages.at(-1)?.note,
      deadline:resolveTaskDeadline({...deadlineFactsFor(item),description:task.description,status:task.status,nowMs}),
      started:startAt?{at:startAt,evidence:{id:report&&actualStart.test(report.content)?report.id:task.id,label:'记录的实际开工时间'}}:null,
      finished:completed?{at:completed,evidence:{id:task.id,label:'任务完成记录'}}:null,
    });
  }
  return rankTimeRows([...rows.values()]);
}
`],
  ["components/task/controlCenter/useDecisionTrail.ts", null, `import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActionCardMetadata } from '@botiverse/raft-shared';
import { isActionCardReadOnlyInServer } from '@botiverse/raft-shared';
import api from '../../../api/client';
import { subscribeMessageUpdated } from '../../../store/messageUpdatedApply';
import { pendingFor, type Decision } from '../../actions/pendingDecisionQueue';

type Pointer=Pick<Decision,'id'|'channelId'|'parentChannelId'|'parentMessageId'|'taskId'|'createdAt'> & {batch?:string};
type Trail={lastId:string|null; entries:Pointer[]};
const MAX_HISTORY=40;
const UUID=/^[a-f\\d]{8}(?:-[a-f\\d]{4}){3}-[a-f\\d]{12}$/i;
function pointer(d:Decision):Pointer {const {id,channelId,parentChannelId,parentMessageId,taskId,createdAt}=d;return {id,channelId,parentChannelId,parentMessageId,taskId,createdAt};}
function read(key:string):Trail {
  try {
    const data=JSON.parse(localStorage.getItem(key)??'null');
    if(Array.isArray(data?.entries)){
      const entries:Pointer[]=data.entries.filter((p:Pointer|null)=>p && UUID.test(p.id) && UUID.test(p.channelId) && UUID.test(p.parentChannelId) && Date.parse(p.createdAt)>Date.now()-30*86400000).slice(-MAX_HISTORY);
      return {entries,lastId:entries.some(p=>p.id===data.lastId)?data.lastId:null};
    }
  }catch{/* A blocked storage area leaves in-session navigation available. */}
  return {entries:[],lastId:null};
}
function isOwnReceipt(meta:ActionCardMetadata|undefined,userId:string,serverId:string){
  if(!meta||meta.kind!=='action-card'||meta.state!=='executed'||!meta.result||isActionCardReadOnlyInServer(meta.sourceServerId,serverId))return false;
  const a=meta.action;
  return (a.type==='question:ask'||a.type==='request:prepare')&&a.addressee?.kind==='user'&&a.addressee.userId===userId &&
    (meta.result.kind==='question-answers'?meta.result.answeredBy.userId===userId:meta.executedByUserId===userId);
}
/** The parent mounts this hook below a server/user boundary. Persist navigation pointers only.
 * The original message, read with the viewer's permissions, supplies all historical answers. */
export function useDecisionTrail(serverId:string,userId:string,pending:readonly Decision[]){
  const key=\`raft.review-trail.v1.\${serverId}.\${userId}\`;
  const [saved,setSaved]=useState<Trail>(()=>read(key));
  const [reviewed,setReviewed]=useState<ReadonlyMap<string,Decision>>(()=>new Map());
  const latest=useRef({saved,pending});latest.current={saved,pending};
  const changes=useRef(0);
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved));}catch{}},[saved,key]);
  useEffect(()=>{
    if(!pending.length)return;
    setSaved(old=>{
      const known=new Set(old.entries.map(p=>p.id));
      const overlap=old.entries.find(p=>pending.some(d=>d.id===p.id));
      const batch=overlap?.batch??overlap?.id??pending[0].id;
      const additions=pending.filter(d=>!known.has(d.id)).map(d=>({...pointer(d),batch}));
      if(!additions.length)return old;
      const entries=[...old.entries,...additions];
      // Keep live cards independent of the cap for historical receipts.
      const live=new Set(pending.map(d=>d.id));const keep=new Set(entries.filter(p=>!live.has(p.id)).slice(-MAX_HISTORY).map(p=>p.id));
      return {...old,entries:entries.filter(p=>live.has(p.id)||keep.has(p.id))};
    });
  },[pending]);
  const remember=useCallback((id:string)=>{setSaved(old=>old.lastId===id||!old.entries.some(p=>p.id===id)?old:{...old,lastId:id});},[]);
  useEffect(()=>{
    const stop=new AbortController();let version=0;
    function drop(id:string){
      setReviewed(old=>{if(!old.has(id))return old;const map=new Map(old);map.delete(id);return map;});
      setSaved(old=>!old.entries.some(p=>p.id===id)?old:{entries:old.entries.filter(p=>p.id!==id),lastId:old.lastId===id?null:old.lastId});
    }
    async function refresh(){
      if(document.hidden)return;
      const seq=++version,rev=changes.current;
      const live=new Set(latest.current.pending.map(d=>d.id));
      const past=latest.current.saved.entries.filter(p=>!live.has(p.id));
      // On a new access check a failed read no longer qualifies a receipt for display.
      const seen=new Map<string,Decision>();const invalid:string[]=[];
      for(let i=0;i<past.length;i+=4){
        if(stop.signal.aborted||seq!==version||rev!==changes.current)return;
        await Promise.all(past.slice(i,i+4).map(async p=>{
          try{
            const {data}=await api.get<{messages:Array<{id:string;channelId?:string;actionMetadata?:ActionCardMetadata}>}>(\`/messages/context/\${p.id}\`,{headers:{'X-Server-Id':serverId},params:{channelId:p.channelId,before:0,after:0},signal:stop.signal});
            const meta=data.messages.find(m=>m.id===p.id&&(!m.channelId||m.channelId===p.channelId))?.actionMetadata;
            if(meta&&isOwnReceipt(meta,userId,serverId))seen.set(p.id,{...p,place:'已答记录',metadata:meta});
            else if(!pendingFor(meta,userId,serverId))invalid.push(p.id);
          }catch(e){const code=(e as {response?:{status?:number}}).response?.status;if(code===403||code===404)invalid.push(p.id);}
        }));
      }
      if(stop.signal.aborted||seq!==version||rev!==changes.current)return;
      setReviewed(seen);for(const id of invalid)drop(id);
    }
    const off=subscribeMessageUpdated(m=>{
      const d=latest.current.pending.find(i=>i.id===m.id);const p=d??latest.current.saved.entries.find(i=>i.id===m.id);
      if(!p||!m.actionMetadata||m.actionMetadata.kind!=='action-card')return;
      changes.current++;const meta=m.actionMetadata as ActionCardMetadata;
      if(isOwnReceipt(meta,userId,serverId))setReviewed(old=>new Map(old).set(p.id,{...p,place:d?.place??'已答记录',metadata:meta}));
      else if(!pendingFor(meta,userId,serverId))drop(m.id);
    });
    void refresh();const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{stop.abort();off();clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[key,serverId,userId]);
  const ids=useMemo(()=>{
    const known=new Set([...pending.map(d=>d.id),...reviewed.keys()]);
    const origin=saved.entries.find(p=>p.id===saved.lastId&&known.has(p.id))??saved.entries.find(p=>pending.some(d=>d.id===p.id));
    const batch=origin?.batch;
    const entries=saved.entries.filter(p=>known.has(p.id)&&(!batch||!p.batch||p.batch===batch));
    const recorded=new Set(saved.entries.map(p=>p.id));
    return [...entries.map(p=>p.id),...pending.filter(d=>!recorded.has(d.id)).map(d=>d.id)];
  },[pending,reviewed,saved]);
  return {ids,lastId:saved.lastId,reviewed,remember};
}
`],
  ["components/task/controlCenter/useHorizontalBrowse.ts", null, `import { useRef, type MouseEvent, type TouchEvent } from 'react';

/** A tap on the image still zooms. A horizontal drag changes the selection once. */
export function useHorizontalBrowse(move:(by:number)=>void){
  const start=useRef<{x:number;y:number}|null>(null);
  const suppressClickUntil=useRef(0);
  return {
    onTouchStart(e:TouchEvent){
      const el=e.target as HTMLElement;
      if(e.touches.length!==1||el.closest('input,textarea,select,form,[role=dialog]')||(el.closest('button,a')&&!el.closest('.cc-hero-image'))){start.current=null;return;}
      start.current={x:e.touches[0].clientX,y:e.touches[0].clientY};
    },
    onTouchCancel(){start.current=null;},
    onTouchEnd(e:TouchEvent){
      const p=start.current;start.current=null;if(!p||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-p.x,dy=e.changedTouches[0].clientY-p.y;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){suppressClickUntil.current=Date.now()+350;move(dx<0?1:-1);}
    },
    onClickCapture(e:MouseEvent){if(Date.now()<suppressClickUntil.current){e.preventDefault();e.stopPropagation();suppressClickUntil.current=0;}}
  };
}
`],
  ["components/task/controlCenter/useTouchSubmit.ts", null, `import { useRef, type TouchEvent } from 'react';

/** Chromium can suppress the compatibility click on the first tap after a swipe.
 * Accept one deliberate tap on the confirm button through the form's usual submit path. */
export function useTouchSubmit() {
  const touch=useRef<{id:number;x:number;y:number;at:number}|null>(null);
  return {
    onTouchStart(event:TouchEvent<HTMLButtonElement>){
      const point=event.touches[0];
      touch.current=event.touches.length===1 && !event.currentTarget.disabled ? {id:point.identifier,x:point.clientX,y:point.clientY,at:event.timeStamp} : null;
    },
    onTouchMove(event:TouchEvent<HTMLButtonElement>){
      const point=event.touches[0],start=touch.current;
      if(!point||!start||event.touches.length!==1||point.identifier!==start.id||Math.hypot(point.clientX-start.x,point.clientY-start.y)>10)touch.current=null;
    },
    onTouchCancel(){touch.current=null;},
    onTouchEnd(event:TouchEvent<HTMLButtonElement>){
      const start=touch.current,point=event.changedTouches[0],button=event.currentTarget;
      touch.current=null;
      if(!start||!point||point.identifier!==start.id||event.touches.length||button.disabled||!event.cancelable||event.defaultPrevented)return;
      // Prevent any synthetic click from hitting the Undo control that replaces this button.
      event.preventDefault();
      if(event.timeStamp-start.at>750||Math.hypot(point.clientX-start.x,point.clientY-start.y)>10)return;
      if(button.contains(button.ownerDocument.elementFromPoint(point.clientX,point.clientY)))button.form?.requestSubmit(button);
    },
  };
}
`],
];
const integrations = {"components/layout/MainLayout.tsx": [["import { TasksRoute } from \"./TasksRoute\";", "import { TasksRoute } from \"./TasksRoute\";\nimport { CenterNavigationEntry, CenterWorkspaceSlot } from '../task/controlCenter/CenterWorkspaceSlot';"], ["    if (masterDetail) return <ActivityNothingOpen />;\n    return <Suspense fallback={<PanelFallback />}><ThreadsInbox /></Suspense>;", "    return <CenterWorkspaceSlot kind=\"activity\">{masterDetail ? <ActivityNothingOpen /> : <Suspense fallback={<PanelFallback />}><ThreadsInbox /></Suspense>}</CenterWorkspaceSlot>;"], ["          </ShellSidebarColumn>\n        </AppShellSidebarSlot>", "          </ShellSidebarColumn>\n          {mobileShowSidebarInline && <CenterWorkspaceSlot kind=\"phone\"/>}\n        </AppShellSidebarSlot>"], ["          <div ref={setRowColumnSlot} className=\"contents\" data-testid=\"row-column-slot\" />", "          <div ref={setRowColumnSlot} className=\"contents\" data-testid=\"row-column-slot\" />\n          {!mobileShowSidebarInline && <CenterWorkspaceSlot kind=\"side\"/>}"], ["      <MobileServerTab mobileTab={mobileTab} />", "      <CenterNavigationEntry mobile/>\n      <MobileServerTab mobileTab={mobileTab} />"]], "features/channel/ChatPanel.tsx": [["import PanelHeader from \"../../components/ui/PanelHeader\";", "import PanelHeader from \"../../components/ui/PanelHeader\";\nimport { CenterHeaderTrigger } from '../../components/task/controlCenter/CenterWorkspaceSlot';"], ["actions={<>{channelHeaderActions}<RowExpandAction region=\"conversation\" /></>}", "actions={<>{channelHeaderActions}<CenterHeaderTrigger/><RowExpandAction region=\"conversation\" /></>}"]], "components/actions/QuestionInlineForm.tsx": [["import { removeActionCardFormDraft } from \"../../store/actionCardFormDrafts\";\nimport Banner from \"../ui/Banner\";\nimport type { ActionCardFormSubmitFailure } from \"./actionCardCommon\";\nimport { NO_CHOICE, firstPendingChoice, focusFieldControl, hasPendingChoice, ignoreRepeatedKey, isConfirmChoice, tapSubmitsForm } from \"./actionCardChoice\";\n", "import { removeActionCardFormDraft } from \"../../store/actionCardFormDrafts\";\nimport Banner from \"../ui/Banner\";\nimport { useTouchSubmit } from \"../task/controlCenter/useTouchSubmit\";\nimport { DecisionPager, useCenterQuestion } from \"../task/controlCenter/DecisionPager\";\nimport type { ActionCardFormSubmitFailure } from \"./actionCardCommon\";\nimport { NO_CHOICE, firstPendingChoice, focusFieldControl, hasPendingChoice, ignoreRepeatedKey, isConfirmChoice, tapSubmitsForm } from \"./actionCardChoice\";\n"], ["export function QuestionInlineForm({ inline, canSubmit, showSubmit, submit, draftKey }: Props) {\n  const { formId, form, fields } = inline;\n  const baseId = useId();\n  // One page whatever the steps say: the card never pages.\n", "export function QuestionInlineForm({ inline, canSubmit, showSubmit, submit, draftKey }: Props) {\n  const { formId, form, fields } = inline;\n  const inCenter=useCenterQuestion();\n  const touchSubmit=useTouchSubmit();\n  const pager=inCenter && fields.length===1 && !fields[0].multiple && fields[0].options.length>1 && fields[0].options.length<=6;\n  const baseId = useId();\n  // One page whatever the steps say: the card never pages.\n"], ["    if (inFlightRef.current || busy || !canSubmit) return;\n    // A required choice still empty: say which, send nothing.\n    if (pendingChoice) {\n      // Focus the first unanswered question once its line is drawn, so its control\n      // already names the line in aria-describedby: a screen reader reads the\n", "    if (inFlightRef.current || busy || !canSubmit) return;\n    // A required choice still empty: say which, send nothing.\n    const field=fields[0];\n    const choice=values[field.name];\n    const initial=pager && (!isChoiceValue(choice) || (!choice.selected.length && choice.other===undefined));\n    const submitted=initial?{...values,[field.name]:{selected:[field.options[0].value]}}:values;\n    if (pendingChoice && !initial) {\n      // Focus the first unanswered question once its line is drawn, so its control\n      // already names the line in aria-describedby: a screen reader reads the\n"], ["      return;\n    }\n    const clientIssues = checkActionCardFormValues(form, values, { mode: \"client\" });\n    setIssues(clientIssues);\n    setNotice(null);\n    if (clientIssues.length > 0) return;\n    sendLater.start({ id: formId, values });\n  }, [attempted, busy, canSubmit, fields, form, formId, pendingChoice, sendLater, values]);\n\n  // The card's one question is a confirm: its button is the card's button, and shows the send's wait itself.\n", "      return;\n    }\n    const clientIssues = checkActionCardFormValues(form, submitted, { mode: \"client\" });\n    setIssues(clientIssues);\n    setNotice(null);\n    if (clientIssues.length > 0) return;\n    sendLater.start({ id: formId, values:submitted });\n  }, [attempted, busy, canSubmit, fields, form, formId, pager, pendingChoice, sendLater, values]);\n\n  // The card's one question is a confirm: its button is the card's button, and shows the send's wait itself.\n"], ["  let footer: ReactNode = null;\n  if (showSubmit && sendLater.waiting) {\n    footer = <QuestionSubmittedUndo onUndo={sendLater.undo} scope={formRef} />;\n  } else if (showSubmit && !loneConfirm && (!tapSubmits || submitting)) {\n    // Primary is the ink-edged default style, as the card's other buttons (ActionCardSpecCard).\n    footer = (\n      <MessageActionCardActions>\n        <Button type=\"submit\" variant=\"outline\" size=\"md\" className=\"max-w-full\" loading={submitting} disabled={!canSubmit || busy}\n          onKeyDown={ignoreRepeatedKey}\n          data-action-card-inline-submit=\"\">\n          <span className=\"min-w-0 truncate\">{label}</span>\n        </Button>\n      </MessageActionCardActions>\n", "  let footer: ReactNode = null;\n  if (showSubmit && sendLater.waiting) {\n    footer = <QuestionSubmittedUndo onUndo={sendLater.undo} scope={formRef} pendingLabel={pager?\"\u5f85\u53d1\u9001\":undefined} />;\n  } else if (showSubmit && !loneConfirm && (pager || !tapSubmits || submitting)) {\n    // Primary is the ink-edged default style, as the card's other buttons (ActionCardSpecCard).\n    footer = (\n      <MessageActionCardActions>\n        <Button {...(pager?touchSubmit:{})} type=\"submit\" variant=\"outline\" size=\"md\" className=\"max-w-full\" loading={submitting} disabled={!canSubmit || busy}\n          onKeyDown={ignoreRepeatedKey}\n          data-action-card-inline-submit=\"\">\n          <span className=\"min-w-0 truncate\">{pager?'\u9009\u5b9a\u8fd9\u4e2a\u65b9\u6848':label}</span>\n        </Button>\n      </MessageActionCardActions>\n"], ["        </Banner>\n      ) : null}\n      <QuestionSubmitStatus waiting={sendLater.waiting} />\n      {fields.map((field, index) => {\n        const value = values[field.name];\n        return (\n          <ChoiceFieldControl\n", "        </Banner>\n      ) : null}\n      <QuestionSubmitStatus waiting={sendLater.waiting} pendingLabel={pager?\"\u5f85\u53d1\u9001\":undefined} />\n      {fields.map((field, index) => {\n        const value = values[field.name];\n        if(pager)return <DecisionPager key={field.name} field={field} value={isChoiceValue(value)?value:NO_CHOICE} setValue={choice=>setValue(field.name,choice)} disabled={busy||!canSubmit}/>;\n        return (\n          <ChoiceFieldControl\n"]], "components/actions/QuestionSubmittedUndo.tsx": [["const UNDO_SETTLE_MS = 500;\n\nexport function QuestionSubmittedUndo({ onUndo, scope, className }: {\n  onUndo: () => void;\n  /** The form: focus comes from it, and goes back to it after Undo. */\n", "const UNDO_SETTLE_MS = 500;\n\nexport function QuestionSubmittedUndo({ onUndo, scope, className, pendingLabel }: {\n  pendingLabel?: string;\n  onUndo: () => void;\n  /** The form: focus comes from it, and goes back to it after Undo. */\n"], ["  return (\n    <div className={`flex min-w-0 items-center text-callout text-foreground-muted ${className ?? \"\"}`} data-question-submit-waiting=\"\">\n      <span>{formatMessage({ id: \"actionCard.question.submitted\" })}</span>\n      {/* The `\u00b7` is drawn (CSS), as CommittedByLine's: punctuation, not copy, and not read aloud. */}\n      <span aria-hidden=\"true\" className=\"mx-1 before:content-['\u00b7']\" data-question-submit-dot=\"\" />\n", "  return (\n    <div className={`flex min-w-0 items-center text-callout text-foreground-muted ${className ?? \"\"}`} data-question-submit-waiting=\"\">\n      <span>{pendingLabel ?? formatMessage({ id: \"actionCard.question.submitted\" })}</span>\n      {/* The `\u00b7` is drawn (CSS), as CommittedByLine's: punctuation, not copy, and not read aloud. */}\n      <span aria-hidden=\"true\" className=\"mx-1 before:content-['\u00b7']\" data-question-submit-dot=\"\" />\n"], ["\n/** A polite live region, mounted with the form: says \"Submitted\" while the answer waits. */\nexport function QuestionSubmitStatus({ waiting }: { waiting: boolean }) {\n  const { formatMessage } = useIntl();\n  const text = waiting ? formatMessage({ id: \"actionCard.question.submitted\" }) : \"\";\n  return <span role=\"status\" aria-live=\"polite\" className=\"sr-only\" data-question-submit-status=\"\">{text}</span>;\n}\n", "\n/** A polite live region, mounted with the form: says \"Submitted\" while the answer waits. */\nexport function QuestionSubmitStatus({ waiting, pendingLabel }: { waiting: boolean; pendingLabel?:string }) {\n  const { formatMessage } = useIntl();\n  const text = waiting ? (pendingLabel ?? formatMessage({ id: \"actionCard.question.submitted\" })) : \"\";\n  return <span role=\"status\" aria-live=\"polite\" className=\"sr-only\" data-question-submit-status=\"\">{text}</span>;\n}\n"]], "components/layout/LeftRail.tsx": [["import { useArtifactsRailShown } from \"./artifactsRailEntry\";\nimport { PublicServerSwitcherTrigger } from \"./PublicServerSwitcherTrigger\";\nimport { RailTabButton } from \"./RailTabButton\";\nimport AvatarSlot from \"../ui/AvatarSlot\";\n", "import { useArtifactsRailShown } from \"./artifactsRailEntry\";\nimport { PublicServerSwitcherTrigger } from \"./PublicServerSwitcherTrigger\";\nimport { CenterNavigationEntry } from \"../task/controlCenter/CenterWorkspaceSlot\";\nimport { RailTabButton } from \"./RailTabButton\";\nimport AvatarSlot from \"../ui/AvatarSlot\";\n"], ["      <AppRailNav className=\"relative w-full\">\n        <SortableRailTabs tabs={railTabs} />\n        {/* A Guest's Saved list (#triage:#551). Not one of the sortable tabs:\n            only a Guest has it, so it follows them rather than taking a place\n", "      <AppRailNav className=\"relative w-full\">\n        <SortableRailTabs tabs={railTabs} />\n        <CenterNavigationEntry/>\n        {/* A Guest's Saved list (#triage:#551). Not one of the sortable tabs:\n            only a Guest has it, so it follows them rather than taking a place\n"]], "components/task/TaskConversationDialog.tsx": [["import { Suspense, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from \"react\";\nimport { useIntl } from \"react-intl\";\n", "import { TaskOriginalMessages } from './controlCenter/TaskOriginalMessages';\nimport { CenterHeaderTrigger, CenterWorkspaceSlot } from './controlCenter/CenterWorkspaceSlot';\nimport { Suspense, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from \"react\";\nimport { useIntl } from \"react-intl\";\n"], ["  const body = (\n    <div className=\"@container/task-dialog relative flex min-h-0 flex-1\" onKeyDown={onKeyDown}>\n      {conversation}\n      {profile ? (\n        <div\n", "  const body = (\n    <div className=\"@container/task-dialog relative flex min-h-0 flex-1\" onKeyDown={onKeyDown}>\n      <CenterWorkspaceSlot kind=\"task-detail\">{conversation}</CenterWorkspaceSlot>\n      {profile ? (\n        <div\n"], ["        </div>\n        <PanelActions>\n          {conversationChannelId && <ThreadAgentFollowers threadChannelId={conversationChannelId} variant=\"header\" subject=\"task\" onOpenProfile={onOpenProfile}\n            folded={foldedFollowers} />}\n", "        </div>\n        <PanelActions>\n          <CenterHeaderTrigger testId=\"open-center-in-task\"/>\n          {conversationChannelId && <ThreadAgentFollowers threadChannelId={conversationChannelId} variant=\"header\" subject=\"task\" onOpenProfile={onOpenProfile}\n            folded={foldedFollowers} />}\n"], ["  return (\n    <Suspense fallback={null}>\n      <TaskModalHead task={task} propertyRows={propertyRows} divider={divider} onOpenProfile={onOpenProfile} />\n    </Suspense>\n  );\n", "  return (\n    <Suspense fallback={null}>\n      <TaskOriginalMessages task={task} instructionOnly/>\n      <details className=\"cc-native-task-facts\"><summary>\u4efb\u52a1\u4fe1\u606f</summary><TaskModalHead task={task} propertyRows={propertyRows} divider={divider} onOpenProfile={onOpenProfile} /></details>\n    </Suspense>\n  );\n"]], "components/layout/TasksRoute.tsx": [["import { RowColumnSlotContext } from \"./rowColumnSlot\";\nimport { toggleRowExpand, useRowExpand, useRowPlanStore } from \"./rowPlanStore\";\nimport { TaskContentSlot } from \"./TaskContentSlot\";\n\n", "import { RowColumnSlotContext } from \"./rowColumnSlot\";\nimport { toggleRowExpand, useRowExpand, useRowPlanStore } from \"./rowPlanStore\";\nimport { TaskTimeSlot } from \"../task/controlCenter/TaskTimeSlot\";\nimport { TaskContentSlot } from \"./TaskContentSlot\";\n\n"], ["  const inRow = taskV2 && slotOpen && masterDetail && rowSlot !== undefined;\n  const { focused, focus } = useTaskFocus(slot?.kind === \"task\" ? slot.id : null, inRow);\n  if (!taskV2) return <Suspense fallback={<TasksFallback />}><TasksPanel /></Suspense>;\n  const detail = slot?.kind === \"task\"\n    ? <TaskContentSlot slot={slot} closeSlot={closeSlot} focusRowAfterClose={focusTasksPageRowAfterClose} />\n", "  const inRow = taskV2 && slotOpen && masterDetail && rowSlot !== undefined;\n  const { focused, focus } = useTaskFocus(slot?.kind === \"task\" ? slot.id : null, inRow);\n  if (!taskV2) return <TaskTimeSlot><Suspense fallback={<TasksFallback />}><TasksPanel /></Suspense></TaskTimeSlot>;\n  const detail = slot?.kind === \"task\"\n    ? <TaskContentSlot slot={slot} closeSlot={closeSlot} focusRowAfterClose={focusTasksPageRowAfterClose} />\n"], ["        {/* Not on screen, the page's counts wait (useTaskCounts). */}\n        <TasksPageShownContext.Provider value={listShown}>\n          <Suspense fallback={<TasksFallback />}><TasksPage /></Suspense>\n        </TasksPageShownContext.Provider>\n      </div>\n", "        {/* Not on screen, the page's counts wait (useTaskCounts). */}\n        <TasksPageShownContext.Provider value={listShown}>\n          <TaskTimeSlot taskV2><Suspense fallback={<TasksFallback />}><TasksPage /></Suspense></TaskTimeSlot>\n        </TasksPageShownContext.Provider>\n      </div>\n"]], "i18n/messages/en.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> in progress \u00b7 <mono>{unreadCount}</mono> unread\",", "  \"thread.header.subtitle\": \"{activeCount, plural, one {<mono>#</mono> activity item} other {<mono>#</mono> activity items}} \u00b7 <mono>{unreadCount}</mono> unread\","]], "i18n/messages/es.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> en curso \u00b7 <mono>{unreadCount}</mono> sin leer\",", "  \"thread.header.subtitle\": \"Entradas de actividad: <mono>{activeCount}</mono> \u00b7 <mono>{unreadCount}</mono> sin leer\","]], "i18n/messages/ja.ts": [["  \"thread.header.subtitle\": \"\u9032\u884c\u4e2d <mono>{activeCount}</mono> \u4ef6 \u00b7 \u672a\u8aad <mono>{unreadCount}</mono> \u4ef6\",", "  \"thread.header.subtitle\": \"\u30a2\u30af\u30c6\u30a3\u30d3\u30c6\u30a3 <mono>{activeCount}</mono> \u4ef6 \u00b7 \u672a\u8aad <mono>{unreadCount}</mono> \u4ef6\","]], "i18n/messages/ko.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono>\uac1c \uc9c4\ud589 \uc911 \u00b7 <mono>{unreadCount}</mono>\uac1c \uc77d\uc9c0 \uc54a\uc74c\",", "  \"thread.header.subtitle\": \"\ud65c\ub3d9 <mono>{activeCount}</mono>\uac1c \u00b7 <mono>{unreadCount}</mono>\uac1c \uc77d\uc9c0 \uc54a\uc74c\","]], "i18n/messages/pt-br.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> em andamento \u00b7 {unreadCount, plural, one {<mono>#</mono> n\u00e3o lida} other {<mono>#</mono> n\u00e3o lidas}}\",", "  \"thread.header.subtitle\": \"Atividades: <mono>{activeCount}</mono> \u00b7 {unreadCount, plural, one {<mono>#</mono> n\u00e3o lida} other {<mono>#</mono> n\u00e3o lidas}}\","]], "i18n/messages/ru.ts": [["  \"thread.header.subtitle\": \"\u0412 \u0440\u0430\u0431\u043e\u0442\u0435: <mono>{activeCount}</mono> \u00b7 \u043d\u0435\u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043d\u043d\u044b\u0445: <mono>{unreadCount}</mono>\",", "  \"thread.header.subtitle\": \"\u0421\u043e\u0431\u044b\u0442\u0438\u044f: <mono>{activeCount}</mono> \u00b7 \u043d\u0435\u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043d\u043d\u044b\u0445: <mono>{unreadCount}</mono>\","]], "i18n/messages/zh-cn.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> \u6761\u8fdb\u884c\u4e2d \u00b7 <mono>{unreadCount}</mono> \u6761\u672a\u8bfb\",", "  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> \u6761\u52a8\u6001 \u00b7 <mono>{unreadCount}</mono> \u6761\u672a\u8bfb\","]], "i18n/messages/zh-tw.ts": [["  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> \u500b\u9032\u884c\u4e2d \u00b7 <mono>{unreadCount}</mono> \u5247\u672a\u8b80\",", "  \"thread.header.subtitle\": \"<mono>{activeCount}</mono> \u5247\u52d5\u614b \u00b7 <mono>{unreadCount}</mono> \u5247\u672a\u8b80\","]]};
const integrated = new Map();
for (const [name, edits] of Object.entries(integrations)) {
  const file = path.join('packages/web/src',name);
  let contents = fs.readFileSync(file, 'utf8').replace(/\r\n/g,'\n');
  for(const [oldText,newText] of edits) {
    if(contents.includes(newText))continue;
    if(contents.split(oldText).length!==2)throw new Error('Native integration point missing or ambiguous in '+name);
    contents=contents.replace(oldText,()=>newText);
  }
  integrated.set(file,contents);
}
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const target = name => path.join('packages/web/src', name);
for (const [name, before, content] of entries) {
  const file = target(name);
  if (!fs.existsSync(file)) {
    if (before) throw new Error('Missing prerequisite: ' + name);
    continue;
  }
  const current = fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if (current !== content && sha(current) !== before) throw new Error('Incompatible existing overlay: ' + name);
}
for (const [name, , content] of entries) {
  const file=target(name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,content);
}
for (const [file,contents] of integrated) fs.writeFileSync(file,contents);
console.log('Applied in-workspace visual control center');
