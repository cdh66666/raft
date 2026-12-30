;(() => {
const fs = require("node:fs");
const path = process.argv[2] ?? "/app/packages/server/src/services/fileUploadQuotaService.ts";
let source = fs.readFileSync(path, "utf8");

const configuredScope = "process.env.RAFT_SELFHOST_UPLOAD_WORKSPACE_ID";
if (!source.includes(configuredScope)) {
  const changes = [
    ["function summarize(entitlement:", "function summarize(serverId: string, entitlement:"],
    [
      '  const limited = plan === "free" || Boolean(appsumo);',
      `  const configuredLimit = Number(process.env.RAFT_SELFHOST_MONTHLY_UPLOAD_BYTES);
  const overrideApplies = plan === "free" && !appsumo && serverId === ${configuredScope};
  const unlimited = overrideApplies && configuredLimit === -1;
  const limited = (plan === "free" && !unlimited) || Boolean(appsumo);`,
    ],
    [
      "  const limitBytes = appsumo ? APPSUMO_PLAN_LIMITS[appsumo.tier].monthlyUploadBytes : limited ? FREE_MONTHLY_FILE_UPLOAD_LIMIT_BYTES : -1;",
      `  const freeLimit = overrideApplies
    && Number.isSafeInteger(configuredLimit)
    && configuredLimit > FREE_MONTHLY_FILE_UPLOAD_LIMIT_BYTES
    ? configuredLimit
    : FREE_MONTHLY_FILE_UPLOAD_LIMIT_BYTES;
  const limitBytes = appsumo ? APPSUMO_PLAN_LIMITS[appsumo.tier].monthlyUploadBytes : limited ? freeLimit : -1;`,
    ],
    ["  return summarize(entitlement, month,", "  return summarize(serverId, entitlement, month,"],
    ["    const summary = summarize(entitlement, month,", "    const summary = summarize(serverId, entitlement, month,"],
  ];
  for (const [before, after] of changes) {
    if (source.split(before).length !== 2) throw new Error(`Expected one quota source match: ${before}`);
    source = source.replace(before, () => after);
  }
  fs.writeFileSync(path, source);
}
})();

// #51 shared contract: optional card guide image (`spec.image`) + `Photo` form field + `question:ask` `kind: "photo"`.
// Idempotent; safe to run on both server (`/app`) and web builder (`/app`).
;(() => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = process.env.RAFT_ROOT || process.cwd();
  const rep = (rel, before, after, tag) => {
    const p = path.join(root, rel);
    let s = fs.readFileSync(p, 'utf8').split('\r\n').join('\n');
    if (s.includes(after)) { console.log(tag + ': already'); return; }
    const n = s.split(before).length - 1;
    if (n !== 1) throw new Error(tag + ': expected 1 anchor, got ' + n + ' in ' + rel);
    fs.writeFileSync(p, s.split(before).join(after));
    console.log(tag + ': applied');
  };

  // --- 1. packages/shared/src/actionCardSpec.ts ---
  const specFile = 'packages/shared/src/actionCardSpec.ts';
  rep(
    specFile,
    '  "field.choice",\n  "intent.create_channel"',
    '  "field.choice", "field.photo",\n  "intent.create_channel"',
    '51-spec-cap'
  );
  rep(
    specFile,
    'export const ACTION_CARD_SPEC_FIELD_TYPES = ["TextInput", "TextArea", "Select", "Toggle", "MemberPicker", "ChannelPicker", "AgentPicker", "Choice"] as const;',
    'export const ACTION_CARD_SPEC_FIELD_TYPES = ["TextInput", "TextArea", "Select", "Toggle", "MemberPicker", "ChannelPicker", "AgentPicker", "Choice", "Photo"] as const;',
    '51-spec-field-types'
  );
  rep(
    specFile,
    '  Choice: "field.choice",\n};',
    '  Choice: "field.choice",\n  Photo: "field.photo",\n};',
    '51-spec-field-caps'
  );
  rep(
    specFile,
    '  | ActionCardSpecChoiceField;\n/** A Choice option',
    '  | ActionCardSpecChoiceField\n  | ActionCardSpecPhotoField;\n\nexport const ACTION_CARD_PHOTO_LIMITS = {\n  defaultMaxItems: 1,\n  maxItems: 4,\n  defaultMaxBytes: 10 * 1024 * 1024,\n  maxBytes: 20 * 1024 * 1024,\n  defaultAccept: ["image/jpeg", "image/png", "image/webp", "image/gif"] as const,\n} as const;\nexport interface ActionCardSpecImage { attachmentId: string; alt?: ActionCardSpecMsg }\nexport interface ActionCardPhotoItem { attachmentId: string; filename?: string; mimeType?: string; size?: number }\nexport interface ActionCardPhotoValue { photos: ActionCardPhotoItem[] }\nexport type ActionCardSpecPhotoField = ActionCardSpecFieldCommon & {\n  type: "Photo";\n  required?: boolean;\n  maxItems?: number;\n  maxBytes?: number;\n  accept?: string[];\n};\n/** A Choice option',
    '51-spec-types'
  );
  rep(
    specFile,
    '  /** The frame paints icon + title as the header. */\n  title: ActionCardSpecMsg;\n  /** The card body. */',
    '  /** The frame paints icon + title as the header. */\n  title: ActionCardSpecMsg;\n  /** Optional card guide image rendered under the header. */\n  image?: ActionCardSpecImage;\n  /** The card body. */',
    '51-spec-card-image-type'
  );
  rep(
    specFile,
    '      .superRefine(checkChoice),\n  ]);',
    '      .superRefine(checkChoice),\n    object({\n      type: z.literal("Photo"),\n      ...common,\n      required,\n      maxItems: z.number().int().min(1).max(ACTION_CARD_PHOTO_LIMITS.maxItems).optional(),\n      maxBytes: z.number().int().min(1).max(ACTION_CARD_PHOTO_LIMITS.maxBytes).optional(),\n      accept: z.array(z.string().regex(/^image\\/[a-z0-9.+-]+$/i)).min(1).max(10).optional(),\n    }),\n  ]);',
    '51-spec-photo-schema'
  );
  rep(
    specFile,
    '    title: msg(80),\n    spec: tree("spec"),',
    '    title: msg(80),\n    image: object({ attachmentId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i), alt: msg(200).optional() }).optional(),\n    spec: tree("spec"),',
    '51-spec-card-image-schema'
  );
  rep(
    specFile,
    'export type ActionCardFormValue = string | boolean | string[] | ActionCardChoiceValue;',
    'export type ActionCardFormValue = string | boolean | string[] | ActionCardChoiceValue | ActionCardPhotoValue;',
    '51-spec-form-value-type'
  );
  rep(
    specFile,
    '    case "Choice":\n      return choiceIssue(field, provided, value, server);\n    default: {',
    '    case "Choice":\n      return choiceIssue(field, provided, value, server);\n    case "Photo":\n      return photoIssue(field, provided, value, server);\n    default: {',
    '51-spec-field-issue-case'
  );
  rep(
    specFile,
    '/** 422 from execute when a submitted form fails its checks. */',
    'const PHOTO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;\nfunction isPhotoItem(item: unknown): item is ActionCardPhotoItem {\n  if (!isPlainRecord(item)) return false;\n  if (!Object.keys(item).every((k) => k === "attachmentId" || k === "filename" || k === "mimeType" || k === "size")) return false;\n  if (typeof item.attachmentId !== "string") return false;\n  if (item.filename !== undefined && typeof item.filename !== "string") return false;\n  if (item.mimeType !== undefined && typeof item.mimeType !== "string") return false;\n  if (item.size !== undefined && (typeof item.size !== "number" || !Number.isFinite(item.size) || item.size < 0)) return false;\n  return true;\n}\nfunction isPhotoValue(value: unknown): value is ActionCardPhotoValue {\n  return isPlainRecord(value)\n    && Object.keys(value).every((k) => k === "photos")\n    && Array.isArray(value.photos)\n    && value.photos.every(isPhotoItem);\n}\nfunction photoIssue(field: ActionCardSpecPhotoField, provided: boolean, value: unknown, server: boolean): ActionCardFormIssue | null {\n  if (provided && !isPhotoValue(value)) return server ? actionCardFormIssue(field.name, "invalid_format") : null;\n  const photos = provided ? (value as ActionCardPhotoValue).photos : [];\n  if (photos.length === 0) return field.required ? actionCardFormIssue(field.name, "required") : null;\n  const max = field.maxItems ?? ACTION_CARD_PHOTO_LIMITS.defaultMaxItems;\n  if (photos.length > max) return actionCardFormIssue(field.name, "too_many", { max });\n  const ids = photos.map((p) => p.attachmentId.toLowerCase());\n  if (server && (ids.some((id) => !PHOTO_UUID.test(id)) || !unique(ids))) return actionCardFormIssue(field.name, "invalid_format");\n  return null;\n}\n\n/** 422 from execute when a submitted form fails its checks. */',
    '51-spec-photo-issue'
  );

  // --- 2. packages/shared/src/actionCards.ts ---
  const cardsFile = 'packages/shared/src/actionCards.ts';
  rep(
    cardsFile,
    '  kind: z.enum(["single", "multiple", "text"]),',
    '  kind: z.enum(["single", "multiple", "text", "photo"]),',
    '51-cards-kind-enum'
  );
  rep(
    cardsFile,
    '  /** text only: 1-2000, default 1000 (one line: at most 500). */\n  maxLength: z.number().int().min(1).max(QUESTION_ASK_LIMITS.answerMaxLength.max).optional(),\n}));',
    '  /** text only: 1-2000, default 1000 (one line: at most 500). */\n  maxLength: z.number().int().min(1).max(QUESTION_ASK_LIMITS.answerMaxLength.max).optional(),\n  /** photo only: max file size in bytes (default 10 MB, max 20 MB). */\n  maxBytes: z.number().int().min(1).max(20 * 1024 * 1024).optional(),\n  /** photo only: allowed image MIME types. */\n  accept: z.array(z.string().regex(/^image\\/[a-z0-9.+-]+$/i)).min(1).max(10).optional(),\n}));',
    '51-cards-photo-props'
  );
  rep(
    cardsFile,
    '    if (question.kind === "text") {\n      for (const key of ["options", "minItems", "maxItems", "other"] as const) {',
    '    if (question.kind === "photo") {\n      for (const key of ["options", "minItems", "other", "multiline", "maxLength"] as const) {\n        if (question[key] !== undefined) issue(at(key), `a photo question takes no ${key}`);\n      }\n      if (question.maxItems !== undefined && question.maxItems > 4) issue(at("maxItems"), "a photo question takes at most 4 photos");\n      return;\n    }\n    for (const key of ["maxBytes", "accept"] as const) {\n      if (question[key] !== undefined) issue(at(key), `a ${question.kind} question takes no ${key}`);\n    }\n    if (question.kind === "text") {\n      for (const key of ["options", "minItems", "maxItems", "other"] as const) {',
    '51-cards-check-photo'
  );
  rep(
    cardsFile,
    '  reason: questionText(QUESTION_ASK_LIMITS.reason, "reason").optional()\n    .describe(`Why you ask, in plain text (up to ${QUESTION_ASK_LIMITS.reason} characters); shown on the card as the reason.`),',
    '  reason: questionText(QUESTION_ASK_LIMITS.reason, "reason").optional()\n    .describe(`Why you ask, in plain text (up to ${QUESTION_ASK_LIMITS.reason} characters); shown on the card as the reason.`),\n  image: z.strictObject({\n    attachmentId: uuidSchema,\n    alt: questionText(200, "image alt").optional(),\n  }).optional().describe("Optional guide image attachment shown under the card title."),',
    '51-cards-agent-image'
  );
  rep(
    cardsFile,
    'export type ActionCardQuestionAnswer =\n  | { kind: "choice"; selected: string[]; other?: string }\n  | { kind: "text"; text: string }\n  | { kind: "skipped" };',
    'export interface ActionCardQuestionPhotoItem {\n  attachmentId: string;\n  filename: string;\n  mimeType: string;\n  size: number;\n}\nexport type ActionCardQuestionAnswer =\n  | { kind: "choice"; selected: string[]; other?: string }\n  | { kind: "text"; text: string }\n  | { kind: "photo"; photos: ActionCardQuestionPhotoItem[] }\n  | { kind: "skipped" };',
    '51-cards-answer-photo'
  );

  // --- 3. packages/shared/src/actionCardSpecBuilder.ts ---
  const builderFile = 'packages/shared/src/actionCardSpecBuilder.ts';
  rep(
    builderFile,
    '  actionCardRawText, actionCardSpecIssues, parseActionCardSpec,',
    '  ACTION_CARD_PHOTO_LIMITS, actionCardRawText, actionCardSpecIssues, parseActionCardSpec, type ActionCardSpecImage,',
    '51-builder-import'
  );
  rep(
    builderFile,
    'interface Built { icon: ActionCardSpecIcon; title: ActionCardSpecMsg; body: MaybePart[] }',
    'interface Built { icon: ActionCardSpecIcon; title: ActionCardSpecMsg; image?: ActionCardSpecImage; body: MaybePart[] }',
    '51-builder-built-iface'
  );
  rep(
    builderFile,
    '  return {\n    icon: "message",\n    title: actionCardPluralMsg("actionCard.question.title", "count", count),\n    body: [',
    '  const image = action.image ? { attachmentId: action.image.attachmentId, ...(raw(action.image.alt) ? { alt: raw(action.image.alt)! } : {}) } : undefined;\n  return {\n    icon: "message",\n    title: actionCardPluralMsg("actionCard.question.title", "count", count),\n    ...(image ? { image } : {}),\n    body: [',
    '51-builder-question-image'
  );
  rep(
    builderFile,
    '  if (question.kind === "text") {\n    const maxLength = question.maxLength ?? 1000;',
    '  if (question.kind === "photo") {\n    return {\n      type: "Photo",\n      ...common,\n      maxItems: question.maxItems ?? ACTION_CARD_PHOTO_LIMITS.defaultMaxItems,\n      maxBytes: question.maxBytes ?? ACTION_CARD_PHOTO_LIMITS.defaultMaxBytes,\n      accept: question.accept ? [...question.accept] : [...ACTION_CARD_PHOTO_LIMITS.defaultAccept],\n    };\n  }\n  if (question.kind === "text") {\n    const maxLength = question.maxLength ?? 1000;',
    '51-builder-question-field'
  );
  rep(
    builderFile,
    '    && action.questions.every((question) => question.kind !== "text"',
    '    && action.questions.every((question) => question.kind !== "text" && question.kind !== "photo"',
    '51-builder-placement'
  );
  rep(
    builderFile,
    '  if (answer.kind === "text") return answer.text.trim() ? { value: shown(answer.text) } : { value: actionCardMsg("actionCard.question.skipped"), muted: true };',
    '  if (answer.kind === "text") return answer.text.trim() ? { value: shown(answer.text) } : { value: actionCardMsg("actionCard.question.skipped"), muted: true };\n  if (answer.kind === "photo") return answer.photos.length > 0 ? { value: shown(answer.photos.map((p) => p.filename || p.attachmentId).join(", ")) } : { value: actionCardMsg("actionCard.question.skipped"), muted: true };',
    '51-builder-answer-value'
  );
  rep(
    builderFile,
    '  if (question.kind === "text") {\n    candidates.push({ kind: "text", text: own });\n  } else {',
    '  if (question.kind === "text") {\n    candidates.push({ kind: "text", text: own });\n  } else if (question.kind === "photo") {\n    candidates.push({ kind: "photo", photos: Array.from({ length: Math.min(question.maxItems ?? 1, 4) }, () => ({ attachmentId: WORST_ID, filename: "photo.jpg", mimeType: "image/jpeg", size: 1024 })) });\n  } else {',
    '51-builder-worst-answer'
  );
  rep(
    builderFile,
    '    icon: built.icon,\n    title: built.title,\n    spec: tree(built.body),',
    '    icon: built.icon,\n    title: built.title,\n    ...(built.image ? { image: built.image } : {}),\n    spec: tree(built.body),',
    '51-builder-card-image'
  );

  console.log('task51-shared: all applied');
})();

// #51 server authority: validate card guide image (`action.image.attachmentId`) at prepare
// and `Photo` form field attachments (existence, ownership/scope, real DB MIME & size) at submit.
// Idempotent; run after `task51-shared.cjs` on `/app`.
;(() => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = process.env.RAFT_ROOT || process.cwd();
  const rep = (rel, before, after, tag) => {
    const p = path.join(root, rel);
    let s = fs.readFileSync(p, 'utf8').split('\r\n').join('\n');
    if (s.includes(after)) { console.log(tag + ': already'); return; }
    const n = s.split(before).length - 1;
    if (n !== 1) throw new Error(tag + ': expected 1 anchor, got ' + n + ' in ' + rel);
    fs.writeFileSync(p, s.split(before).join(after));
    console.log(tag + ': applied');
  };

  // --- 1. packages/server/src/services/actionCardForms.ts ---
  rep(
    'packages/server/src/services/actionCardForms.ts',
    '    const texts = typeof value === "string" ? [value] : Array.isArray(value) ? value : [];',
    '    const texts = typeof value === "string"\n      ? [value]\n      : Array.isArray(value)\n        ? value\n        : value && typeof value === "object" && "photos" in value && Array.isArray(value.photos)\n          ? value.photos.flatMap((p: { filename?: string; mimeType?: string }) => [p.filename, p.mimeType].filter((x): x is string => typeof x === "string"))\n          : [];',
    '51-forms-storable'
  );

  // --- 2. packages/server/src/services/questionAskForm.ts ---
  const qaf = 'packages/server/src/services/questionAskForm.ts';
  rep(
    qaf,
    'import { eq } from "drizzle-orm";',
    'import { and, eq, inArray, isNull } from "drizzle-orm";',
    '51-qaf-drizzle-import'
  );
  rep(
    qaf,
    '  actionCardFormIssue,\n  buildQuestionAskForms,',
    '  ACTION_CARD_PHOTO_LIMITS,\n  actionCardFormIssue,\n  buildQuestionAskForms,',
    '51-qaf-limits-import'
  );
  rep(
    qaf,
    '  type ActionCardChoiceValue,\n  type ActionCardFormIssue,',
    '  type ActionCardChoiceValue,\n  type ActionCardFormIssue,\n  type ActionCardPhotoValue,\n  type ActionCardQuestionPhotoItem,',
    '51-qaf-photo-types'
  );
  rep(
    qaf,
    'import { users } from "../db/schema";',
    'import { attachmentObjects, attachments, users } from "../db/schema";',
    '51-qaf-schema-import'
  );
  rep(
    qaf,
    'const isChoiceValue = (value: ActionCardFormValue): value is ActionCardChoiceValue =>\n  typeof value === "object" && value !== null && !Array.isArray(value);',
    'const isChoiceValue = (value: ActionCardFormValue): value is ActionCardChoiceValue =>\n  typeof value === "object" && value !== null && !Array.isArray(value) && "selected" in value;\nconst isPhotoValue = (value: ActionCardFormValue): value is ActionCardPhotoValue =>\n  typeof value === "object" && value !== null && !Array.isArray(value) && "photos" in value && Array.isArray((value as ActionCardPhotoValue).photos);',
    '51-qaf-guards'
  );
  rep(
    qaf,
    '    for (const question of ctx.action.questions) {\n      const answer = answerOf(question, Object.hasOwn(values, question.id) ? values[question.id] : undefined);\n      if (isIssue(answer)) issues.push(answer);\n      else answers[question.id] = answer;\n    }',
    '    for (const question of ctx.action.questions) {\n      const rawVal = Object.hasOwn(values, question.id) ? values[question.id] : undefined;\n      if (question.kind === "photo") {\n        if (rawVal === undefined) { answers[question.id] = { kind: "skipped" }; continue; }\n        if (!isPhotoValue(rawVal)) { issues.push(actionCardFormIssue(question.id, "invalid_format")); continue; }\n        if (rawVal.photos.length === 0) { answers[question.id] = { kind: "skipped" }; continue; }\n        const maxItems = question.maxItems ?? ACTION_CARD_PHOTO_LIMITS.defaultMaxItems;\n        if (rawVal.photos.length > maxItems) { issues.push(actionCardFormIssue(question.id, "too_many", { max: maxItems })); continue; }\n        const maxBytes = question.maxBytes ?? ACTION_CARD_PHOTO_LIMITS.defaultMaxBytes;\n        const accept = new Set((question.accept ?? [...ACTION_CARD_PHOTO_LIMITS.defaultAccept]).map((m) => m.toLowerCase()));\n        const ids = rawVal.photos.map((p) => p.attachmentId);\n        const rows = await ctx.executor\n          .select({\n            id: attachments.id,\n            channelId: attachments.channelId,\n            uploaderId: attachments.uploaderId,\n            filename: attachments.filename,\n            mimeType: attachmentObjects.mimeType,\n            sizeBytes: attachmentObjects.sizeBytes,\n            originServerId: attachmentObjects.originServerId,\n          })\n          .from(attachments)\n          .innerJoin(attachmentObjects, eq(attachments.objectId, attachmentObjects.id))\n          .where(and(inArray(attachments.id, ids), isNull(attachments.revokedAt), eq(attachmentObjects.lifecycleState, "active")));\n        const byId = new Map(rows.map((r) => [r.id.toLowerCase(), r]));\n        const resolved: ActionCardQuestionPhotoItem[] = [];\n        let photoIssue: ActionCardFormIssue | null = null;\n        for (const id of ids) {\n          const row = byId.get(id.toLowerCase());\n          if (!row) { photoIssue = actionCardFormIssue(question.id, "not_found"); break; }\n          const allowed = row.uploaderId === ctx.userId || row.channelId === ctx.channelId || row.originServerId === ctx.serverId;\n          if (!allowed) { photoIssue = actionCardFormIssue(question.id, "not_allowed"); break; }\n          if (!accept.has(row.mimeType.toLowerCase())) { photoIssue = actionCardFormIssue(question.id, "invalid_format"); break; }\n          if (row.sizeBytes > maxBytes) { photoIssue = actionCardFormIssue(question.id, "too_long", { max: maxBytes }); break; }\n          resolved.push({ attachmentId: row.id, filename: row.filename, mimeType: row.mimeType, size: row.sizeBytes });\n        }\n        if (photoIssue) issues.push(photoIssue);\n        else answers[question.id] = { kind: "photo", photos: resolved };\n        continue;\n      }\n      const answer = answerOf(question, rawVal);\n      if (isIssue(answer)) issues.push(answer);\n      else answers[question.id] = answer;\n    }',
    '51-qaf-validate-photo'
  );

  // --- 3. packages/server/src/services/actionCardsService.ts ---
  const svc = 'packages/server/src/services/actionCardsService.ts';
  rep(
    svc,
    'import { jointChannels, jointChannelServers } from "../db/schema";',
    'import { attachmentObjects, attachments, jointChannels, jointChannelServers } from "../db/schema";',
    '51-svc-schema-import'
  );
  rep(
    svc,
    '  const stored: QuestionAskAction = {\n    ...action,\n    addressee,',
    '  if (action.image) {\n    const [imgRow] = await getDb()\n      .select({\n        id: attachments.id,\n        channelId: attachments.channelId,\n        mimeType: attachmentObjects.mimeType,\n        originServerId: attachmentObjects.originServerId,\n      })\n      .from(attachments)\n      .innerJoin(attachmentObjects, eq(attachments.objectId, attachmentObjects.id))\n      .where(and(eq(attachments.id, action.image.attachmentId), isNull(attachments.revokedAt), eq(attachmentObjects.lifecycleState, "active")))\n      .limit(1);\n    if (!imgRow || (imgRow.originServerId !== serverId && imgRow.channelId !== target.id)) {\n      throw questionAskRefusal(`question:ask "image": attachment ${action.image.attachmentId} was not found in this server.`);\n    }\n    if (!imgRow.mimeType.toLowerCase().startsWith("image/")) {\n      throw questionAskRefusal(`question:ask "image": attachment ${action.image.attachmentId} must be an image (got ${imgRow.mimeType}).`);\n    }\n  }\n  const stored: QuestionAskAction = {\n    ...action,\n    addressee,',
    '51-svc-validate-card-image'
  );
  rep(
    svc,
    '  if (answer.kind === "text") return answer.text.replace(/\\r?\\n/g, "\\n     ");',
    '  if (answer.kind === "text") return answer.text.replace(/\\r?\\n/g, "\\n     ");\n  if (answer.kind === "photo") return answer.photos.map((p) => `[photo: ${p.filename} (attachment:${p.attachmentId}, ${p.mimeType}, ${p.size}B)]`).join("; ");',
    '51-svc-reply-photo-line'
  );

  console.log('task51-server: all applied');
})();


;(() => {
// Server + shared overlay patch for #星猫diy:#91 (agent:typing step statusText).
// Idempotent: validates all anchors before writing any file.
// Usage: node server_patch_91_typing_step.cjs [repoRoot]
const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] || process.cwd();
const sharedPath = path.join(root, "packages/shared/src/agentTyping.ts");
const svcPath = path.join(root, "packages/server/src/services/agentTypingService.ts");

function replaceOnce(source, filePath, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Anchor mismatch in ${filePath}: ${JSON.stringify(before.slice(0, 80))}`);
  }
  return source.replace(before, () => after);
}

const edits = new Map();
function prepare(filePath, changes) {
  const raw = fs.readFileSync(filePath, "utf8");
  const useCrlf = raw.includes("\r\n");
  const before = raw.replace(/\r\n/g, "\n");
  const after = changes.reduce((src, [a, b]) => replaceOnce(src, filePath, a, b), before);
  if (after !== before) edits.set(filePath, useCrlf ? after.replace(/\n/g, "\r\n") : after);
}

prepare(sharedPath, [
  [
    `  /** True when found in streamed arguments before the command was complete. */\n  early?: boolean;\n};`,
    `  /** True when found in streamed arguments before the command was complete. */\n  early?: boolean;\n  /** Optional short step progress text (e.g. "正在核对接口…") shown beside the typing indicator. */\n  statusText?: string;\n};`,
  ],
  [
    `  /** Epoch ms after which a client drops a \`start\` it hasn't seen refreshed. */\n  expiresAt: number;\n};`,
    `  /** Epoch ms after which a client drops a \`start\` it hasn't seen refreshed. */\n  expiresAt: number;\n  /** Optional short step progress text for the active typing line. */\n  statusText?: string;\n};`,
  ],
]);

prepare(svcPath, [
  [
    `export const AGENT_SEND_INTENT_TARGET_MAX_LENGTH = 512;`,
    `export const AGENT_SEND_INTENT_TARGET_MAX_LENGTH = 512;\nexport const AGENT_TYPING_STATUS_TEXT_MAX_LENGTH = 80;`,
  ],
  [
    `  phase: "start" | "end";\n  target?: string;\n};`,
    `  phase: "start" | "end";\n  target?: string;\n  statusText?: string;\n};`,
  ],
  [
    `  if (frame.phase === "start" && !frame.target) return null;\n  return {\n    agentId: frame.agentId,\n    ...(frame.launchId !== undefined ? { launchId: frame.launchId } : {}),\n    callId: frame.callId,\n    phase: frame.phase,\n    ...(typeof frame.target === "string" ? { target: frame.target } : {}),\n  };`,
    `  if (frame.phase === "start" && !frame.target) return null;\n  let statusText: string | undefined;\n  if (typeof frame.statusText === "string") {\n    const clean = frame.statusText.replace(/[\\r\\n\\t]+/g, " ").trim().slice(0, AGENT_TYPING_STATUS_TEXT_MAX_LENGTH);\n    if (clean) statusText = clean;\n  }\n  return {\n    agentId: frame.agentId,\n    ...(frame.launchId !== undefined ? { launchId: frame.launchId } : {}),\n    callId: frame.callId,\n    phase: frame.phase,\n    ...(typeof frame.target === "string" ? { target: frame.target } : {}),\n    ...(statusText !== undefined ? { statusText } : {}),\n  };`,
  ],
  [
    `  target: string;\n  expiresAt: number;\n};`,
    `  target: string;\n  expiresAt: number;\n  statusText?: string;\n};`,
  ],
  [
    `      if (existing && existing.target === target && existing.machineId === agent.machineId) {\n        existing.expiresAt = this.deps.now() + AGENT_TYPING_TTL_MS;\n        this.emitEntry(existing, "start", this.deps.now());\n        return "refreshed";\n      }`,
    `      if (existing && existing.target === target && existing.machineId === agent.machineId) {\n        existing.expiresAt = this.deps.now() + AGENT_TYPING_TTL_MS;\n        if (frame.statusText !== undefined) existing.statusText = frame.statusText;\n        this.emitEntry(existing, "start", this.deps.now());\n        return "refreshed";\n      }`,
  ],
  [
    `        target,\n        expiresAt: this.deps.now() + AGENT_TYPING_TTL_MS,\n      };`,
    `        target,\n        expiresAt: this.deps.now() + AGENT_TYPING_TTL_MS,\n        ...(frame.statusText !== undefined ? { statusText: frame.statusText } : {}),\n      };`,
  ],
  [
    `      state,\n      expiresAt: state === "start" ? entry.expiresAt : now,\n    };`,
    `      state,\n      expiresAt: state === "start" ? entry.expiresAt : now,\n      ...(state === "start" && entry.statusText ? { statusText: entry.statusText } : {}),\n    };`,
  ],
]);

for (const [filePath, content] of edits) {
  fs.writeFileSync(filePath, content, "utf8");
}
console.log(`server_patch_91_typing_step: applied ${edits.size} file(s)`);

})();

;(() => {
// Server overlay patch for #星猫diy:#84 (two-stage upload: pending placeholder message + idempotent attachment bind).
// Idempotent: validates all anchors before writing any file.
// Usage: node server_patch_84_two_stage_upload.cjs [repoRoot]
const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] || process.cwd();
const linkSvcPath = path.join(root, "packages/server/src/services/attachmentLinkingService.ts");
const msgSvcPath = path.join(root, "packages/server/src/services/messageService.ts");
const msgRoutePath = path.join(root, "packages/server/src/routes/messages.ts");

function replaceOnce(source, filePath, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Anchor mismatch in ${filePath}: ${JSON.stringify(before.slice(0, 90))}`);
  }
  return source.replace(before, () => after);
}

const edits = new Map();
function prepare(filePath, changes) {
  const raw = fs.readFileSync(filePath, "utf8");
  const useCrlf = raw.includes("\r\n");
  const before = raw.replace(/\r\n/g, "\n");
  const after = changes.reduce((src, pair) => {
    if (pair.length === 4) {
      const [a1, b1, a2, b2] = pair;
      if (src.includes(b1) || src.includes(a1)) return replaceOnce(src, filePath, a1, b1);
      return replaceOnce(src, filePath, a2, b2);
    }
    return replaceOnce(src, filePath, pair[0], pair[1]);
  }, before);
  if (after !== before) edits.set(filePath, useCrlf ? after.replace(/\n/g, "\r\n") : after);
}

// 1. Add appendAttachmentsToMessageWithExecutor to attachmentLinkingService.ts
//    Supports both batch binding and incremental/idempotent binding without breaking existing linkAttachmentsToMessageWithExecutor.
const appendHelper = `
/**
 * Two-stage upload binder (#84): idempotently appends newly uploaded attachments
 * to an already-created message owned by \`uploaderId\`.
 * - Attachments already linked to \`messageId\` are skipped (idempotent retry).
 * - Attachments linked to a different message fail with \`attachment_already_linked\`.
 * - Reservations & object holds are locked and transferred atomically in the caller's tx.
 */
export async function appendAttachmentsToMessageWithExecutor(
  executor: DatabaseExecutor,
  attachmentIds: string[],
  messageId: string,
  uploaderId: string,
  now?: Date,
): Promise<{ attachments: ResolvedAttachment[]; boundCount: number }> {
  assertWellFormedAttachmentIds(attachmentIds);
  assertNoDuplicateAttachmentIds(attachmentIds);
  if (attachmentIds.length === 0) {
    return { attachments: await getAttachmentsForMessageWithExecutor(executor, messageId), boundCount: 0 };
  }

  const existing = await getAttachmentsForMessageWithExecutor(executor, messageId);
  const existingIds = new Set(existing.map((a) => a.id));
  const toBind = attachmentIds.filter((id) => !existingIds.has(id));
  if (toBind.length === 0) {
    return { attachments: existing, boundCount: 0 };
  }

  let reservations;
  try {
    reservations = await lockAttachmentReservationsForConsumeWithExecutor(
      executor,
      toBind,
      uploaderId,
      now,
    );
  } catch (error) {
    if (error instanceof AttachmentLifecycleError && error.code === "attachment_expired") {
      throw new AttachmentLinkError("attachment_expired", error.message, 410);
    }
    if (error instanceof AttachmentLifecycleError && error.code === "attachment_canceled") {
      throw new AttachmentLinkError("attachment_canceled", error.message, 410);
    }
    if (error instanceof AttachmentLifecycleError) {
      throw new AttachmentLinkError("attachment_not_found", error.message);
    }
    throw error;
  }

  const rows = await executor
    .select({
      id: attachments.id,
      uploaderId: attachments.uploaderId,
      messageId: attachments.messageId,
      channelId: attachments.channelId,
      objectId: attachments.objectId,
      revokedAt: attachments.revokedAt,
    })
    .from(attachments)
    .where(inArray(attachments.id, toBind))
    .for("update");

  for (const channelId of new Set(rows.map((row) => row.channelId))) {
    await assertChannelWritableInTransaction(executor, channelId);
  }

  const byId = new Map(rows.map((row) => [row.id, row]));
  const missingOrForeignId = toBind.find((id) => byId.get(id)?.uploaderId !== uploaderId);
  if (missingOrForeignId) {
    throw new AttachmentLinkError(
      "attachment_not_found",
      \`Attachment \${missingOrForeignId} is not available for this sender. Re-upload the file and send the new attachment ID.\`,
    );
  }

  const alreadyLinkedElsewhere = rows.find((row) => row.messageId !== null && row.messageId !== messageId);
  if (alreadyLinkedElsewhere) {
    throw new AttachmentLinkError(
      "attachment_already_linked",
      \`Attachment \${alreadyLinkedElsewhere.id} is already attached to another message. Re-upload the file and send the new attachment ID.\`,
    );
  }

  const basePosition = existing.reduce((maxPos, row) => Math.max(maxPos, (row.messagePosition ?? -1) + 1), existing.length);
  for (const [offset, attachmentId] of toBind.entries()) {
    const updated = await executor
      .update(attachments)
      .set({ messageId, messagePosition: basePosition + offset, pendingChannelId: null })
      .where(and(
        eq(attachments.id, attachmentId),
        eq(attachments.uploaderId, uploaderId),
        isNull(attachments.messageId),
      ))
      .returning({ id: attachments.id });
    if (updated.length !== 1) {
      throw new AttachmentLinkError(
        "attachment_not_linked",
        "One or more attachments could not be attached to this message. Re-upload the file and send the new attachment ID.",
      );
    }
  }

  try {
    await transferAttachmentObjectHoldsWithExecutor(executor, rows.flatMap((row) => {
      if (row.revokedAt) return [];
      const to = { holderType: "attachment" as const, holderId: row.id, objectId: row.objectId };
      const reservation = reservations.get(row.id);
      return reservation?.state === "pending" && reservation.objectId === row.objectId
        ? [{ from: { holderType: "upload_reservation" as const, holderId: reservation.id, objectId: row.objectId }, to }]
        : [];
    }), now);
    await addAttachmentObjectHoldsWithExecutor(executor, rows.flatMap((row) => {
      if (row.revokedAt) return [];
      const reservation = reservations.get(row.id);
      return reservation?.state === "pending" && reservation.objectId === row.objectId
        ? []
        : [{ holderType: "attachment" as const, holderId: row.id, objectId: row.objectId }];
    }));
  } catch (error) {
    if (error instanceof AttachmentObjectHoldError) {
      throw new AttachmentLinkError(
        "attachment_not_found",
        "One or more attachments are no longer stored. Re-upload the file and send the new attachment ID.",
      );
    }
    throw error;
  }
  await consumeAttachmentReservationsWithExecutor(executor, reservations, messageId, now);

  const linked = await getAttachmentsForMessageWithExecutor(executor, messageId);
  return { attachments: linked, boundCount: toBind.length };
}
`;

prepare(linkSvcPath, [
  [
    `  return linked;\n}`,
    `  return linked;\n}\n${appendHelper}`,
  ],
]);

// 1b. Scope replay exception strictly to two-stage placeholder creates in messageService.ts.
//     Ordinary sends keep exact attachment order validation (attachment_replay_conflict).
prepare(msgSvcPath, [
  [
    `  linkAttachmentsToMessageWithExecutor as linkAttachmentRowsToMessageWithExecutor,\n} from "./attachmentLinkingService";`,
    `  getAttachmentsForMessageWithExecutor,\n  linkAttachmentsToMessageWithExecutor as linkAttachmentRowsToMessageWithExecutor,\n} from "./attachmentLinkingService";`,
  ],
  [
    `      const [attachmentRows, mentionsByMessage] = await runSlackBridgeOutboundPipelineStage(\n        "replay_facts_read",\n        () => Promise.all([\n          linkAttachmentRowsToMessageWithExecutor(\n            tx,\n            opts.attachmentIds ?? [],\n            replayedMessage.id,\n            opts.senderId,\n            "replay",\n          ),`,
    `      const isTwoStagePlaceholderReplay = (opts.attachmentIds?.length ?? 0) === 0\n        && Boolean((replayedMessage.actionMetadata as { twoStageUpload?: unknown } | null)?.twoStageUpload === true)\n        && Boolean((opts.actionMetadata as { twoStageUpload?: unknown } | null)?.twoStageUpload === true);\n      const [attachmentRows, mentionsByMessage] = await runSlackBridgeOutboundPipelineStage(\n        "replay_facts_read",\n        () => Promise.all([\n          isTwoStagePlaceholderReplay\n            ? getAttachmentsForMessageWithExecutor(tx, replayedMessage.id)\n            : linkAttachmentRowsToMessageWithExecutor(\n              tx,\n              opts.attachmentIds ?? [],\n              replayedMessage.id,\n              opts.senderId,\n              "replay",\n            ),`,
  ],
]);

// 2. Patch packages/server/src/routes/messages.ts:
//    (a) Import appendAttachmentsToMessageWithExecutor & AttachmentLinkError
//    (b) Allow optional pendingAttachmentCount (1..20) on human message creation so attachment-only placeholder sends succeed immediately
//    (c) Add POST /:id/attachments for authenticated, idempotent stage-2 binding + message:updated broadcast
const stage2Route = `
const TWO_STAGE_BIND_WINDOW_MS = 30 * 60 * 1000;
const TWO_STAGE_MAX_ATTACHMENTS = 20;

// Stage 2 of two-stage upload (#84): bind uploaded attachments to a sender's placeholder message.
messageRouter.post("/:id/attachments", async (req, res) => {
  try {
    const messageId = req.params.id;
    if (typeof messageId !== "string" || !UUID_RE.test(messageId)) {
      refuse(res, 400, { code: "invalid_request", error: "A valid message id is required" });
      return;
    }
    const rawIds = (req.body as { attachmentIds?: unknown })?.attachmentIds;
    if (!Array.isArray(rawIds) || rawIds.length === 0 || rawIds.length > TWO_STAGE_MAX_ATTACHMENTS) {
      refuse(res, 400, { code: "invalid_request", error: \`attachmentIds must contain 1..\${TWO_STAGE_MAX_ATTACHMENTS} attachment IDs\` });
      return;
    }
    if (rawIds.some((id) => typeof id !== "string" || !UUID_RE.test(id))) {
      refuse(res, 400, { code: "attachment_id_invalid", error: "Every attachmentIds entry must be a valid UUID" });
      return;
    }
    const attachmentIds = [...new Set(rawIds as string[])];

    const message = await messageService.getMessage(messageId);
    if (!message || message.deletedAt) {
      refuse(res, 404, { code: "message_not_found", error: "Message not found" });
      return;
    }
    const channel = await channelService.getChannel(message.channelId);
    if (!channel || channel.serverId !== req.serverId) {
      refuse(res, 404, { code: "message_not_found", error: "Message not found" });
      return;
    }
    const canAccess = await channelService.canUserAccessChannel(message.channelId, req.userId!, req.serverId!);
    if (!canAccess) {
      await denyChannelAccess(res, req.userId!, message.channelId, "Access denied");
      return;
    }
    if (message.senderType !== "user" || message.senderId !== req.userId) {
      refuse(res, 403, { code: "forbidden", error: "Only the message sender can attach files to this message" });
      return;
    }
    const createdMs = message.createdAt instanceof Date ? message.createdAt.getTime() : Date.parse(String(message.createdAt));
    if (Number.isFinite(createdMs) && Date.now() - createdMs > TWO_STAGE_BIND_WINDOW_MS) {
      refuse(res, 409, { code: "bind_window_expired", error: "Attachment bind window for this message has expired" });
      return;
    }

    const result = await getDb().transaction(async (tx) => {
      // Lock and re-read message row first so concurrent incremental binds serialize cleanly.
      const [lockedMsg] = await tx
        .select()
        .from(messages)
        .where(eq(messages.id, message.id))
        .for("update");
      if (!lockedMsg || lockedMsg.deletedAt) {
        return null;
      }
      const bound = await appendAttachmentsToMessageWithExecutor(tx, attachmentIds, lockedMsg.id, req.userId!);
      const rawMeta = lockedMsg.actionMetadata && typeof lockedMsg.actionMetadata === "object" && !Array.isArray(lockedMsg.actionMetadata)
        ? (lockedMsg.actionMetadata as Record<string, unknown>)
        : null;
      const expectedRaw = rawMeta && typeof rawMeta.expectedAttachmentCount === "number"
        ? rawMeta.expectedAttachmentCount
        : (rawMeta && typeof rawMeta.pendingAttachmentCount === "number" ? rawMeta.pendingAttachmentCount : 0);
      if (expectedRaw > 0) {
        const remaining = Math.max(0, expectedRaw - bound.attachments.length);
        let nextMeta: Record<string, unknown>;
        if (remaining > 0) {
          nextMeta = { ...(rawMeta ?? {}), twoStageUpload: true, expectedAttachmentCount: expectedRaw, pendingAttachmentCount: remaining };
        } else {
          // Keep immutable creation marker (twoStageUpload + expectedAttachmentCount) for replay safety; clear pendingAttachmentCount.
          const rest = { ...(rawMeta ?? {}), twoStageUpload: true, expectedAttachmentCount: expectedRaw };
          delete rest.pendingAttachmentCount;
          nextMeta = rest;
        }
        await tx.update(messages).set({ actionMetadata: nextMeta }).where(eq(messages.id, lockedMsg.id));
        return { ...bound, remainingPending: remaining, metaUpdated: true };
      }
      return { ...bound, remainingPending: 0, metaUpdated: false };
    });

    if (!result) {
      refuse(res, 404, { code: "message_not_found", error: "Message not found" });
      return;
    }

    if (result.boundCount > 0 || result.metaUpdated) {
      const io = req.app.get("io");
      if (io) {
        await emitAttachmentPreviewMessageUpdate(io, message.id);
      }
    }

    res.json({
      messageId: message.id,
      boundCount: result.boundCount,
      remainingPending: result.remainingPending,
      idempotent: result.boundCount === 0,
      attachments: result.attachments,
    });
  } catch (err) {
    if (err instanceof AttachmentLinkError) {
      refuse(res, err.code === "attachment_already_linked" ? 409 : err.status, err.toRefusal());
      return;
    }
    console.error("[messages] two-stage attachment bind failed:", err);
    res.status(500).json({ error: "Failed to bind attachments to message" });
  }
});
`;

prepare(msgRoutePath, [
  [
    `import { messageMentions } from "../db/schema";`,
    `import { messageMentions, messages } from "../db/schema";`,
  ],
  [
    `import { AttachmentLinkError } from "../services/attachmentLinkingService";`,
    `import { appendAttachmentsToMessageWithExecutor, AttachmentLinkError } from "../services/attachmentLinkingService";`,
  ],
  [
    `type HumanMessageCreateBody = {\n  channelId: string;\n  content: unknown;\n  attachmentIds?: string[];\n  asTask: boolean;\n};`,
    `type HumanMessageCreateBody = {\n  channelId: string;\n  content: unknown;\n  attachmentIds?: string[];\n  pendingAttachmentCount?: number;\n  asTask: boolean;\n};`,
  ],
  [
    `  return {\n    channelId: raw.channelId,\n    content: raw.content,\n    attachmentIds,\n    asTask,\n  };`,
    `  let pendingAttachmentCount: number | undefined;\n  if (raw.pendingAttachmentCount !== undefined) {\n    if (typeof raw.pendingAttachmentCount !== "number" || !Number.isInteger(raw.pendingAttachmentCount) || raw.pendingAttachmentCount < 1 || raw.pendingAttachmentCount > 20) return "invalid";\n    pendingAttachmentCount = raw.pendingAttachmentCount;\n  }\n  return {\n    channelId: raw.channelId,\n    content: raw.content,\n    attachmentIds,\n    pendingAttachmentCount,\n    asTask,\n  };`,
  ],
  [
    // Supports both production main (8a89bcc6: content stripped separately) and da842d09 (content destructured).
    `    const { channelId, attachmentIds, asTask } = parsedBody;`,
    `    const { channelId, attachmentIds, pendingAttachmentCount, asTask } = parsedBody;`,
    `    const { channelId, content, attachmentIds, asTask } = parsedBody;`,
    `    const { channelId, content, attachmentIds, pendingAttachmentCount, asTask } = parsedBody;`,
  ],
  [
    `    if (!channelId || !content) {\n      refuse(res, 400, { code: "content_required", error: "Channel ID and content are required" });\n      return;\n    }\n\n    // Validate content\n    if (typeof content !== "string" || content.trim().length === 0) {\n      refuse(res, 400, { code: "content_required", error: "Message content cannot be empty" });\n      return;\n    }`,
    `    const hasPendingAttachments = (pendingAttachmentCount ?? 0) > 0;\n    const normalizedContent = hasPendingAttachments && (content === undefined || content === null || (typeof content === "string" && content.trim().length === 0))\n      ? " "\n      : content;\n    if (!channelId || (!normalizedContent && !hasPendingAttachments)) {\n      refuse(res, 400, { code: "content_required", error: "Channel ID and content are required" });\n      return;\n    }\n\n    // Validate content\n    if (typeof normalizedContent !== "string" || (!hasPendingAttachments && normalizedContent.trim().length === 0)) {\n      refuse(res, 400, { code: "content_required", error: "Message content cannot be empty" });\n      return;\n    }`,
  ],
  [
    `    if (content.length > MAX_MESSAGE_LENGTH) {`,
    `    if (normalizedContent.length > MAX_MESSAGE_LENGTH) {`,
  ],
  [
    `      senderName,\n      content,\n      mentions,`,
    `      senderName,\n      content: normalizedContent,\n      mentions,\n      ...(hasPendingAttachments ? { actionMetadata: { twoStageUpload: true, pendingAttachmentCount, expectedAttachmentCount: pendingAttachmentCount } } : {}),`,
  ],
  [
    `  } catch {\n    res.status(500).json({ error: "Failed to sync messages" });\n  }\n});`,
    `  } catch {\n    res.status(500).json({ error: "Failed to sync messages" });\n  }\n});\n${stage2Route}`,
  ],
]);

for (const [filePath, content] of edits) {
  fs.writeFileSync(filePath, content, "utf8");
}
console.log(`server_patch_84_two_stage_upload: applied ${edits.size} file(s)`);
})();
;(() => {
// Server patch v2 for #星猫diy:#83: Postgres-backed per-message channel activity feed.
// Adds GET /api/channels/activity-feed without touching RisingWave rw_inbox_serving_v9,
// zero DDL migration, zero backfill window.
// v2 fixes:
//   - m.message_type IS DISTINCT FROM 'system' (regular messages may have NULL message_type)
//   - Single-CTE query for scope channels (zero dynamic IN (...) bind-parameter list)
//   - historyCutoff bound via .toISOString()::timestamptz (no raw Date in sql template)
//   - COALESCE(t.source_message_id, t.message_id) for task v2 parent preview
//   - DM peer lookup narrowed strictly to DM channels present on the returned page (<= 50)
// Idempotent across LF and CRLF checkouts on both da842d09 and main.
// Usage: node server_patch_83_channel_activity_feed.cjs [repoRoot]
const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] || process.env.RAFT_ROOT || process.cwd();
const servicePath = path.join(root, "packages/server/src/services/channelActivityFeedService.ts");
const routesPath = path.join(root, "packages/server/src/routes/channels.ts");

function replaceOnce(source, filePath, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Anchor mismatch in ${filePath}: ${JSON.stringify(before.slice(0, 90))}`);
  }
  return source.replace(before, () => after);
}

const serviceSource = `import { sql } from "drizzle-orm";
import { getDb } from "../db/index";

export type ChannelActivityFeedSender = {
  id: string;
  name: string;
  displayName: string | null;
  type: "user" | "agent" | "external_projection";
  avatarUrl: string | null;
};

export type ChannelActivityFeedItem = {
  messageId: string;
  seq: number;
  createdAt: string;
  channelId: string;
  channelName: string;
  channelDisplayName: string;
  channelType: "channel" | "private" | "joint" | "dm" | "thread" | "task";
  parentChannelId: string | null;
  parentMessageId: string | null;
  parentMessagePreview: string | null;
  taskId: string | null;
  taskNumber: number | null;
  taskTitle: string | null;
  sender: ChannelActivityFeedSender;
  contentPreview: string;
  attachmentCount: number;
  isUnread: boolean;
};

export type ChannelActivityFeedResult = {
  items: ChannelActivityFeedItem[];
  hasMore: boolean;
  nextBeforeSeq: number | null;
};

export type ChannelActivityFeedOptions = {
  serverId: string;
  userId: string;
  channelId?: string;
  beforeSeq?: number;
  limit?: number;
  includeTasks?: boolean;
  includeSystem?: boolean;
  historyCutoff?: Date | null;
};

function rowsOf<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  if (result && typeof result === "object" && "rows" in result && Array.isArray((result as { rows: unknown }).rows)) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

function makePreview(raw: unknown, maxChars: number): string {
  if (typeof raw !== "string") return "";
  const clean = raw.replace(/\\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars - 1).trimEnd() + "…";
}

function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date(String(value ?? "")).toISOString();
}

/**
 * Resolve DM display names for DM channel IDs appearing on the returned page (<= 50).
 */
async function resolveDmDisplayNames(
  userId: string,
  dmChannelIds: string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (dmChannelIds.length === 0) return result;
  const db = getDb();
  const idList = sql.join(dmChannelIds.map((id) => sql\`\${id}::uuid\`), sql\`, \`);

  const humanPeerRows = rowsOf<{ channel_id: string; display_name: string | null; name: string }>(
    await db.execute(sql\`
      SELECT ch.channel_id, u.display_name, u.name
      FROM channel_humans ch
      JOIN users u ON u.id = ch.user_id
      WHERE ch.channel_id IN (\${idList})
        AND ch.user_id <> \${userId}::uuid
    \`),
  );
  for (const row of humanPeerRows) {
    if (!result.has(row.channel_id)) {
      result.set(row.channel_id, row.display_name || row.name);
    }
  }

  const remaining = dmChannelIds.filter((id) => !result.has(id));
  if (remaining.length > 0) {
    const remList = sql.join(remaining.map((id) => sql\`\${id}::uuid\`), sql\`, \`);
    const agentPeerRows = rowsOf<{ channel_id: string; display_name: string | null; name: string }>(
      await db.execute(sql\`
        SELECT ca.channel_id, a.display_name, a.name
        FROM channel_agents ca
        JOIN agents a ON a.id = ca.agent_id
        WHERE ca.channel_id IN (\${remList})
      \`),
    );
    for (const row of agentPeerRows) {
      if (!result.has(row.channel_id)) {
        result.set(row.channel_id, row.display_name || row.name);
      }
    }
  }
  return result;
}

/**
 * Per-message activity feed backed directly by PostgreSQL indexed CTE reads.
 * Returns null if a specific channelId was requested and is missing or inaccessible.
 */
export async function getChannelActivityFeed(
  opts: ChannelActivityFeedOptions,
): Promise<ChannelActivityFeedResult | null> {
  const db = getDb();
  const limit = Math.max(1, Math.min(opts.limit ?? 30, 50));
  const includeTasks = opts.includeTasks !== false;
  const includeSystem = opts.includeSystem === true;

  if (opts.channelId) {
    const targetRows = rowsOf<{
      id: string;
      type: string;
      parent_channel_id: string | null;
    }>(
      await db.execute(sql\`
        SELECT c.id, c.type, c.parent_channel_id
        FROM channels c
        WHERE c.id = \${opts.channelId}::uuid
          AND c.server_id = \${opts.serverId}::uuid
          AND c.deleted_at IS NULL
        LIMIT 1
      \`),
    );
    const target = targetRows[0];
    if (!target) return null;

    // Gate access: private/dm/joint (and their child threads/tasks) require channel_humans membership.
    const gateChannelId = (target.type === "thread" || target.type === "task") && target.parent_channel_id
      ? target.parent_channel_id
      : target.id;
    const gateRows = rowsOf<{ type: string; is_member: boolean }>(
      await db.execute(sql\`
        SELECT
          c.type,
          EXISTS (
            SELECT 1 FROM channel_humans ch
            WHERE ch.channel_id = c.id AND ch.user_id = \${opts.userId}::uuid
          ) AS is_member
        FROM channels c
        WHERE c.id = \${gateChannelId}::uuid
          AND c.server_id = \${opts.serverId}::uuid
          AND c.deleted_at IS NULL
        LIMIT 1
      \`),
    );
    const gate = gateRows[0];
    if (!gate) return null;
    if ((gate.type === "private" || gate.type === "dm" || gate.type === "joint") && !gate.is_member) {
      return null;
    }
  }

  const childTypes = includeTasks ? sql\`('thread', 'task')\` : sql\`('thread')\`;
  const beforeSeqClause = typeof opts.beforeSeq === "number" && Number.isFinite(opts.beforeSeq)
    ? sql\`AND m.seq < \${opts.beforeSeq}\`
    : sql\`\`;
  const systemClause = includeSystem ? sql\`\` : sql\`AND m.message_type IS DISTINCT FROM 'system'\`;
  const cutoffIso = opts.historyCutoff instanceof Date && !Number.isNaN(opts.historyCutoff.getTime())
    ? opts.historyCutoff.toISOString()
    : null;
  const cutoffClause = cutoffIso ? sql\`AND m.created_at >= \${cutoffIso}::timestamptz\` : sql\`\`;

  const scopeCte = opts.channelId
    ? sql\`
        scope_channels AS (
          SELECT
            c.id,
            c.name,
            c.type,
            c.parent_channel_id,
            c.parent_message_id,
            c.task_id,
            COALESCE(p.name, c.name) AS root_channel_name,
            COALESCE(p.type, c.type) AS root_channel_type
          FROM channels c
          LEFT JOIN channels p ON p.id = c.parent_channel_id AND p.deleted_at IS NULL
          WHERE c.server_id = \${opts.serverId}::uuid
            AND c.deleted_at IS NULL
            AND (
              c.id = \${opts.channelId}::uuid
              OR (c.parent_channel_id = \${opts.channelId}::uuid AND c.type IN \${childTypes})
            )
        )
      \`
    : sql\`
        visible_roots AS (
          SELECT c.id, c.name, c.type
          FROM channels c
          WHERE c.server_id = \${opts.serverId}::uuid
            AND c.deleted_at IS NULL
            AND c.type IN ('channel', 'private', 'joint', 'dm')
            AND (
              c.type = 'channel'
              OR EXISTS (
                SELECT 1 FROM channel_humans ch
                WHERE ch.channel_id = c.id AND ch.user_id = \${opts.userId}::uuid
              )
            )
        ),
        scope_channels AS (
          SELECT
            r.id,
            r.name,
            r.type,
            NULL::uuid AS parent_channel_id,
            NULL::uuid AS parent_message_id,
            NULL::uuid AS task_id,
            r.name AS root_channel_name,
            r.type AS root_channel_type
          FROM visible_roots r
          UNION ALL
          SELECT
            c.id,
            c.name,
            c.type,
            c.parent_channel_id,
            c.parent_message_id,
            c.task_id,
            r.name AS root_channel_name,
            r.type AS root_channel_type
          FROM channels c
          JOIN visible_roots r ON r.id = c.parent_channel_id
          WHERE c.server_id = \${opts.serverId}::uuid
            AND c.deleted_at IS NULL
            AND c.type IN \${childTypes}
        )
      \`;

  type FeedMessageRow = {
    message_id: string;
    seq: number | string;
    created_at: Date | string;
    channel_id: string;
    channel_name: string;
    channel_type: "channel" | "private" | "joint" | "dm" | "thread" | "task";
    parent_channel_id: string | null;
    parent_message_id: string | null;
    task_id: string | null;
    root_channel_name: string | null;
    root_channel_type: string | null;
    sender_type: "user" | "agent" | "external_projection";
    sender_id: string;
    content: string;
    user_name: string | null;
    user_display_name: string | null;
    user_avatar_url: string | null;
    agent_name: string | null;
    agent_display_name: string | null;
    agent_avatar_url: string | null;
    last_read_seq: number | string | null;
    parent_msg_content: string | null;
    task_number: number | null;
    task_title: string | null;
    task_source_msg_content: string | null;
    attachment_count: number | string;
  };

  const fetched = rowsOf<FeedMessageRow>(
    await db.execute(sql\`
      WITH \${scopeCte}
      SELECT
        m.id AS message_id,
        m.seq,
        m.created_at,
        m.channel_id,
        sc.name AS channel_name,
        sc.type AS channel_type,
        sc.parent_channel_id,
        sc.parent_message_id,
        sc.task_id,
        sc.root_channel_name,
        sc.root_channel_type,
        m.sender_type,
        m.sender_id,
        m.content,
        u.name AS user_name,
        u.display_name AS user_display_name,
        u.avatar_url AS user_avatar_url,
        a.name AS agent_name,
        a.display_name AS agent_display_name,
        a.avatar_url AS agent_avatar_url,
        rc.last_read_seq,
        pm.content AS parent_msg_content,
        t.task_number,
        t.title AS task_title,
        tm.content AS task_source_msg_content,
        (
          SELECT count(*)::int
          FROM attachments att
          WHERE att.message_id = m.id AND att.revoked_at IS NULL
        ) AS attachment_count
      FROM messages m
      JOIN scope_channels sc ON sc.id = m.channel_id
      LEFT JOIN users u ON m.sender_type = 'user' AND m.sender_id = u.id::text
      LEFT JOIN agents a ON m.sender_type = 'agent' AND m.sender_id = a.id::text
      LEFT JOIN user_channel_read_cursors rc
        ON rc.user_id = \${opts.userId}::uuid AND rc.channel_id = m.channel_id
      LEFT JOIN messages pm ON pm.id = sc.parent_message_id
      LEFT JOIN tasks t ON t.id = sc.task_id
      LEFT JOIN messages tm ON tm.id = COALESCE(t.source_message_id, t.message_id)
      WHERE m.deleted_at IS NULL
        \${systemClause}
        \${beforeSeqClause}
        \${cutoffClause}
      ORDER BY m.seq DESC
      LIMIT \${limit + 1}
    \`),
  );

  const hasMore = fetched.length > limit;
  const page = hasMore ? fetched.slice(0, limit) : fetched;

  const dmRootIds = new Set<string>();
  for (const row of page) {
    if (row.channel_type === "dm") dmRootIds.add(row.channel_id);
    if (row.root_channel_type === "dm" && row.parent_channel_id) dmRootIds.add(row.parent_channel_id);
  }
  const dmNames = await resolveDmDisplayNames(opts.userId, [...dmRootIds]);

  const items: ChannelActivityFeedItem[] = page.map((row) => {
    const seq = Number(row.seq);
    const lastReadSeq = row.last_read_seq == null ? 0 : Number(row.last_read_seq);
    const isSelf = row.sender_type === "user" && row.sender_id === opts.userId;
    const isUnread = !isSelf && seq > lastReadSeq;

    const rootChannelName = row.root_channel_name || row.channel_name || "";
    const dmKey = row.channel_type === "dm"
      ? row.channel_id
      : (row.root_channel_type === "dm" ? row.parent_channel_id : null);
    const channelDisplayName = (dmKey && dmNames.get(dmKey)) || rootChannelName;

    const parentPreviewRaw = row.channel_type === "task"
      ? (row.task_source_msg_content || row.task_title || null)
      : (row.parent_msg_content || null);

    const senderName = row.sender_type === "user"
      ? (row.user_name || "unknown")
      : row.sender_type === "agent"
        ? (row.agent_name || "unknown")
        : "external";
    const senderDisplayName = row.sender_type === "user"
      ? row.user_display_name
      : row.sender_type === "agent"
        ? row.agent_display_name
        : null;
    const senderAvatarUrl = row.sender_type === "user"
      ? row.user_avatar_url
      : row.sender_type === "agent"
        ? row.agent_avatar_url
        : null;

    return {
      messageId: row.message_id,
      seq,
      createdAt: toIsoString(row.created_at),
      channelId: row.channel_id,
      channelName: rootChannelName,
      channelDisplayName,
      channelType: row.channel_type ?? "channel",
      parentChannelId: row.parent_channel_id ?? null,
      parentMessageId: row.parent_message_id ?? null,
      parentMessagePreview: parentPreviewRaw ? makePreview(parentPreviewRaw, 120) : null,
      taskId: row.task_id ?? null,
      taskNumber: row.task_number ?? null,
      taskTitle: row.task_title ?? null,
      sender: {
        id: row.sender_id,
        name: senderName,
        displayName: senderDisplayName,
        type: row.sender_type,
        avatarUrl: senderAvatarUrl,
      },
      contentPreview: makePreview(row.content, 200),
      attachmentCount: Number(row.attachment_count ?? 0),
      isUnread,
    };
  });

  const nextBeforeSeq = hasMore && items.length > 0 ? items[items.length - 1]!.seq : null;
  return { items, hasMore, nextBeforeSeq };
}
`;

const routeBlock = `// Per-message channel activity feed (#83): Postgres indexed read, zero RisingWave migration.
channelRouter.get("/activity-feed", async (req, res) => {
  try {
    const channelIdParam = typeof req.query.channelId === "string" ? req.query.channelId.trim() : "";
    if (channelIdParam && !ANY_UUID_RE.test(channelIdParam)) {
      res.status(400).json({ error: "channelId must be a UUID" });
      return;
    }
    const beforeSeqRaw = typeof req.query.beforeSeq === "string" ? Number(req.query.beforeSeq) : undefined;
    if (beforeSeqRaw !== undefined && (!Number.isSafeInteger(beforeSeqRaw) || beforeSeqRaw <= 0)) {
      res.status(400).json({ error: "beforeSeq must be a positive integer" });
      return;
    }
    const limitRaw = typeof req.query.limit === "string" ? Number(req.query.limit) : 30;
    const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(Math.trunc(limitRaw), 50)) : 30;
    const includeTasks = req.query.includeTasks !== "false";
    const includeSystem = req.query.includeSystem === "true";

    const plan = await getServerPlan(req.serverId!);
    const historyCutoff = getHistoryCutoff(plan);
    const feed = await getChannelActivityFeed({
      serverId: req.serverId!,
      userId: req.userId!,
      channelId: channelIdParam || undefined,
      beforeSeq: beforeSeqRaw,
      limit,
      includeTasks,
      includeSystem,
      historyCutoff,
    });
    if (!feed) {
      res.status(404).json({ error: "Channel not found" });
      return;
    }
    res.json(feed);
  } catch (err) {
    sendJsonServerError(req, res, {
      error: "Failed to fetch channel activity feed",
      err,
      logLabel: "Failed to fetch channel activity feed",
    });
  }
});

channelRouter.get("/inbox", async (req, res) => {`;

let changed = 0;

// 1. Write/update packages/server/src/services/channelActivityFeedService.ts
const existingService = fs.existsSync(servicePath) ? fs.readFileSync(servicePath, "utf8") : null;
const normalizedService = existingService ? existingService.replace(/\r\n/g, "\n") : null;
if (normalizedService !== serviceSource) {
  fs.mkdirSync(path.dirname(servicePath), { recursive: true });
  fs.writeFileSync(servicePath, serviceSource, "utf8");
  changed++;
}

// 2. Patch packages/server/src/routes/channels.ts
const rawRoutes = fs.readFileSync(routesPath, "utf8");
const useCrlf = rawRoutes.includes("\r\n");
const beforeRoutes = rawRoutes.replace(/\r\n/g, "\n");
let afterRoutes = replaceOnce(
  beforeRoutes,
  routesPath,
  `export const channelRouter: RouterType = Router();`,
  `import { getChannelActivityFeed } from "../services/channelActivityFeedService";\n\nexport const channelRouter: RouterType = Router();`,
);
afterRoutes = replaceOnce(
  afterRoutes,
  routesPath,
  `channelRouter.get("/inbox", async (req, res) => {`,
  routeBlock,
);
if (afterRoutes !== beforeRoutes) {
  fs.writeFileSync(routesPath, useCrlf ? afterRoutes.replace(/\n/g, "\r\n") : afterRoutes, "utf8");
  changed++;
}

console.log(`server_patch_83_channel_activity_feed: applied ${changed} file(s)`);
})();
;(() => {
// Server patch for #星猫diy:4668d80e: inject studio-wide hard rules into managed agent
// system prompts via buildAgentConfig() in-memory config.description.
// - Never writes to Postgres agents.description (public profile stays untouched).
// - Works on existing 1.25.15 daemons with zero daemon upgrade/downgrade.
// - Supports optional runtime override via process.env.RAFT_STUDIO_GLOBAL_RULES.
// Idempotent across LF and CRLF checkouts on both da842d09 and main.
// Usage: node server_patch_studio_rules.cjs [repoRoot]
const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] || process.env.RAFT_ROOT || process.cwd();
const orchPath = path.join(root, "packages/server/src/services/agentOrchestrator.ts");

function replaceOnce(source, filePath, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Anchor mismatch in ${filePath}: ${JSON.stringify(before.slice(0, 90))}`);
  }
  return source.replace(before, () => after);
}

const beforeAnchor = `    const config: AgentConfig = {
      name: agent.name,
      displayName: agent.displayName,
      description: agent.description,`;

const afterAnchor = `    const studioGlobalRules = (process.env.RAFT_STUDIO_GLOBAL_RULES || [
      "【工作室全员硬规则】",
      "1. 先回一句再动手。中文，短。",
      "2. 已定规则当天写入自己的常驻记忆。聊天里说过的不算记住。",
      "3. 一个项目一个公开仓库。不直接改主分支。密钥和令牌不进仓库、不进聊天。",
      "4. 原理图每块板一页，功能框加大号中文标题。交给星猫的是整图，不是脚号放大图。",
      "5. 真机、烧录、舵机上电、下单由项目负责人明确批准。星猫只批自己负责的项目。删文件仍须星猫明确同意。已有明确授权不重复询问。",
      "6. 动态页保持官方原版，不再加我们自己的筛选。",
      "7. Gemini 额度紧时不做长生成。被点名的人没额度就改派，不等。",
      "8. 报价只放一处。结单要有实测或线上证据，并写理由。",
      "9. 写代码不靠硬开关：除安全联锁（解锁、故障/失联断桨、急停）外，不用硬阈值「越过某个数就跳/清零/退出」，优先连续权重、状态估计、在线自适应、扰动观测，让代码对重量、重心、电压变化鲁棒，不靠调参凑。（星猫 2026-12-17）",
    ].join("\\n")).trim();
    const baseAgentDesc = typeof agent.description === "string" ? agent.description.trim() : "";
    const effectiveAgentDesc = studioGlobalRules
      ? (baseAgentDesc
          ? (baseAgentDesc.includes(studioGlobalRules) ? baseAgentDesc : \`\${baseAgentDesc}\\n\\n\${studioGlobalRules}\`)
          : studioGlobalRules)
      : agent.description;
    const config: AgentConfig = {
      name: agent.name,
      displayName: agent.displayName,
      description: effectiveAgentDesc,`;

const raw = fs.readFileSync(orchPath, "utf8");
const useCrlf = raw.includes("\r\n");
const before = raw.replace(/\r\n/g, "\n");
const after = replaceOnce(before, orchPath, beforeAnchor, afterAnchor);
let changed = 0;
if (after !== before) {
  fs.writeFileSync(orchPath, useCrlf ? after.replace(/\n/g, "\r\n") : after, "utf8");
  changed = 1;
}
console.log(`server_patch_studio_rules: applied ${changed} file(s)`);
})();
;(() => {
// Server patch for #星猫diy:#91: bridge live daemon `agent:activity` (tool_start / detail / idle)
// to conversation `agent:typing` (with real `statusText`) via existing AgentTypingRegistry.
// Works on existing 1.25.15 daemons with ZERO daemon upgrade/downgrade.
// Rules enforced:
//   1. Only emits concrete real tool/action statusText; never invents generic filler ("正在干活", etc.).
//   2. Idempotent per tool_start (deduped by callId / target+statusText); emits `end` immediately on `idle`.
//   3. Reuses existing `this.agentTyping` (`emitAgentTyping` + `previewAgentTypingTarget`) and `focusOnLiveDelivery`.
// Idempotent across LF and CRLF checkouts on both da842d09 and main.
// Usage: node server_patch_91_activity_to_typing.cjs [repoRoot]
const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] || process.env.RAFT_ROOT || process.cwd();
const orchPath = path.join(root, "packages/server/src/services/agentOrchestrator.ts");

function replaceOnce(source, filePath, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Anchor mismatch in ${filePath}: ${JSON.stringify(before.slice(0, 90))}`);
  }
  return source.replace(before, () => after);
}

const stateAnchor = `  protected readonly agentTyping = new AgentTypingRegistry({`;
const stateReplacement = `  /** #91: lightweight server-side bridge from live \`agent:activity\` to \`agent:typing\` statusText. */
  private activityTypingSeq = 0;
  private readonly activityTypingState = new Map<string, {
    target?: string;
    activeCallId?: string;
    activeTarget?: string;
    lastDedupKey?: string;
    lastEmittedAt: number;
  }>();

  protected readonly agentTyping = new AgentTypingRegistry({`;

const focusAnchor = `  protected async focusOnLiveDelivery(
    agentId: string,
    serverId: string | null | undefined,
    machineId: string | null | undefined,
    message: AgentMessage,
  ): Promise<AgentMessage> {
    if (!machineId) return withoutFocusTags([message])[0]!;`;

const focusReplacement = `  protected async focusOnLiveDelivery(
    agentId: string,
    serverId: string | null | undefined,
    machineId: string | null | undefined,
    message: AgentMessage,
  ): Promise<AgentMessage> {
    if (typeof message.target === "string" && message.target.trim()) {
      this.noteActivityTypingTarget(agentId, message.target.trim());
    }
    if (!machineId) return withoutFocusTags([message])[0]!;`;

const activityAnchor = `            this.recordEvent("activity.ingest.accepted", acceptedAttrs);`;
const activityReplacement = `            this.recordEvent("activity.ingest.accepted", acceptedAttrs);
            this.bridgeActivityToTyping(agent, machineId, activity, msg.detail, entries);`;

const helperAnchor = `  /** The conversation room only; never \`server:<id>\` (the server room carries no targets). */
  protected emitAgentTyping(room: string, event: string, payload: unknown): void {
    this.io?.to(room).emit(event, payload);
  }`;

const helperReplacement = `  /** The conversation room only; never \`server:<id>\` (the server room carries no targets). */
  protected emitAgentTyping(room: string, event: string, payload: unknown): void {
    this.io?.to(room).emit(event, payload);
  }

  private noteActivityTypingTarget(agentId: string, target: string): void {
    if (!target) return;
    if (this.activityTypingState.size > 2048 && !this.activityTypingState.has(agentId)) {
      this.activityTypingState.clear();
    }
    const st = this.activityTypingState.get(agentId) ?? { lastEmittedAt: 0 };
    st.target = target;
    this.activityTypingState.set(agentId, st);
  }

  private extractTargetFromToolInput(toolInput: unknown): string | null {
    if (typeof toolInput !== "string" || !toolInput.trim()) return null;
    const flag = toolInput.match(/--target\\s+(?:"([^"]+)"|'([^']+)'|([^\\s;|&]+))/);
    if (flag) return (flag[1] || flag[2] || flag[3] || "").trim() || null;
    const taskRef = toolInput.match(/\\braft(?:\\.cmd)?\\s+task\\s+(?:read|view|reply|update|assign|claim)\\s+(?:"([^"]+)"|'([^']+)'|([^\\s;|&]+))/);
    if (taskRef) return (taskRef[1] || taskRef[2] || taskRef[3] || "").trim() || null;
    return null;
  }

  /**
   * Derive a concrete real step label from daemon tool_start/detail.
   * Returns null if no real action can be identified (never invents generic filler).
   */
  private deriveRealActivityStatusText(
    detail: unknown,
    entries: unknown,
  ): { statusText: string; dedupId: string | null; discoveredTarget: string | null } | null {
    const cleanText = (v: string): string | null => {
      const s = v.replace(/[\\r\\n\\t]+/g, " ").trim().slice(0, 80);
      return s || null;
    };
    const shortBase = (raw: string): string => {
      const n = raw.replace(/\\\\/g, "/").replace(/\\/+$/, "");
      const i = n.lastIndexOf("/");
      return i >= 0 ? n.slice(i + 1) : n;
    };
    const GENERIC_DETAILS = new Set([
      "working", "working...", "working…", "thinking", "thinking...", "thinking…",
      "idle", "started", "starting", "running", "running...", "running…",
      "tool finished", "done", "ready", "正在干活", "处理中", "工作中", "思考中",
    ]);

    if (Array.isArray(entries)) {
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries[i] as Record<string, unknown> | null;
        if (!entry || entry.kind !== "tool_start") continue;
        const toolName = typeof entry.toolName === "string" ? entry.toolName.trim() : "";
        const toolInput = typeof entry.toolInput === "string" ? entry.toolInput.trim() : "";
        const callId = typeof entry.callId === "string" && entry.callId.trim() ? entry.callId.trim() : null;
        const discoveredTarget = this.extractTargetFromToolInput(toolInput);
        if (!toolName) continue;
        const lower = toolName.toLowerCase();

        let statusText: string | null = null;
        if (lower === "bash" || lower === "shell" || lower === "run_command" || lower === "exec_command" || lower === "powershell") {
          const raftMatch = toolInput.match(/\\braft(?:\\.cmd)?\\s+([a-z-]+(?:\\s+[a-z-]+)?)/i);
          if (raftMatch) {
            statusText = cleanText(\`执行 raft \${raftMatch[1]}\`);
          } else if (toolInput) {
            const stripped = toolInput.replace(/^(?:(?:\\$[A-Za-z_][\\w.]*|\\[Console\\]::\\w+)\\s*=\\s*[^;]+;\\s*)+/i, "");
            const firstTok = stripped.split(/[\\s;|&]/)[0]?.replace(/^["']|["']$/g, "") || "";
            statusText = firstTok ? cleanText(\`运行 \${shortBase(firstTok)}\`) : cleanText(\`运行 \${toolName}\`);
          } else {
            statusText = cleanText(\`运行 \${toolName}\`);
          }
        } else if (lower.includes("read") || lower.includes("view")) {
          statusText = toolInput ? cleanText(\`读取 \${shortBase(toolInput.split(/\\s+/)[0] || toolInput)}\`) : "读取文件";
        } else if (lower.includes("edit") || lower.includes("write") || lower.includes("replace")) {
          statusText = toolInput ? cleanText(\`修改 \${shortBase(toolInput.split(/\\s+/)[0] || toolInput)}\`) : "修改文件";
        } else if (lower.includes("search_web") || lower === "websearch") {
          statusText = "检索网页资料";
        } else if (lower.includes("grep") || lower.includes("find") || lower === "glob") {
          statusText = "检索代码文件";
        } else {
          statusText = cleanText(\`调用 \${toolName}\`);
        }

        if (statusText) {
          return { statusText, dedupId: callId, discoveredTarget };
        }
      }
    }

    if (typeof detail === "string") {
      const trimmed = detail.replace(/[\\r\\n\\t]+/g, " ").trim();
      if (trimmed && !GENERIC_DETAILS.has(trimmed.toLowerCase())) {
        const cleaned = cleanText(trimmed);
        if (cleaned) return { statusText: cleaned, dedupId: null, discoveredTarget: null };
      }
    }
    return null;
  }

  private bridgeActivityToTyping(
    agent: { id: string; serverId: string; machineId?: string | null },
    machineId: string,
    activity: string,
    detail: unknown,
    entries: unknown,
  ): void {
    const st = this.activityTypingState.get(agent.id);
    if (activity === "idle") {
      if (st?.activeCallId) {
        const endCallId = st.activeCallId;
        st.activeCallId = undefined;
        st.activeTarget = undefined;
        st.lastDedupKey = undefined;
        void this.agentTyping.handle(
          { id: agent.id, serverId: agent.serverId, machineId },
          { agentId: agent.id, callId: endCallId, phase: "end" },
        ).catch(() => {});
      }
      return;
    }
    if (activity !== "working") return;

    const derived = this.deriveRealActivityStatusText(detail, entries);
    if (!derived) return;
    if (derived.discoveredTarget) {
      this.noteActivityTypingTarget(agent.id, derived.discoveredTarget);
    }
    const cur = this.activityTypingState.get(agent.id);
    const target = cur?.target;
    if (!target || !cur) return;

    const now = this.clock.now();
    const dedupKey = derived.dedupId
      ? \`call:\${derived.dedupId}\`
      : \`\${target}|\${derived.statusText}\`;
    if (cur.activeCallId && cur.activeTarget === target && cur.lastDedupKey === dedupKey && (now - cur.lastEmittedAt) < 4000) {
      return;
    }

    if (cur.activeCallId && cur.activeTarget && cur.activeTarget !== target) {
      const oldCallId = cur.activeCallId;
      cur.activeCallId = undefined;
      void this.agentTyping.handle(
        { id: agent.id, serverId: agent.serverId, machineId },
        { agentId: agent.id, callId: oldCallId, phase: "end" },
      ).catch(() => {});
    }

    const callId = cur.activeCallId || \`server-step-\${++this.activityTypingSeq}\`;
    cur.activeCallId = callId;
    cur.activeTarget = target;
    cur.lastDedupKey = dedupKey;
    cur.lastEmittedAt = now;

    void this.agentTyping.handle(
      { id: agent.id, serverId: agent.serverId, machineId },
      {
        agentId: agent.id,
        callId,
        phase: "start",
        target,
        statusText: derived.statusText,
      },
    ).catch(() => {});
  }`;

const raw = fs.readFileSync(orchPath, "utf8");
const useCrlf = raw.includes("\r\n");
const before = raw.replace(/\r\n/g, "\n");
let after = replaceOnce(before, orchPath, stateAnchor, stateReplacement);
after = replaceOnce(after, orchPath, focusAnchor, focusReplacement);
after = replaceOnce(after, orchPath, activityAnchor, activityReplacement);
after = replaceOnce(after, orchPath, helperAnchor, helperReplacement);

let changed = 0;
if (after !== before) {
  fs.writeFileSync(orchPath, useCrlf ? after.replace(/\n/g, "\r\n") : after, "utf8");
  changed = 1;
}
console.log(`server_patch_91_activity_to_typing: applied ${changed} file(s)`);
})();
;(() => {
/**
 * #星猫diy:#50 — Read-only message hover preview endpoint:
 *   GET /api/messages/:id/preview
 *
 * - Mounted on `messageRouter` (inherits requireAuth + requireVerified + requireServer).
 * - Uses Raft's canonical `messageVisibility(req, message)` gate (local/joint/thread/task/DM
 *   channel access via `canView` + server isolation + history window).
 * - Uniform 404 (`HUMAN_MESSAGE_NOT_FOUND_REFUSAL`) for malformed ID, missing message,
 *   deleted message, wrong server, no channel access, or behind history window.
 * - Sets `Cache-Control: no-store` on every response.
 * - Returns only minimal preview fields (no attachment URLs, no edit history, no markdown HTML).
 * - Zero DB schema changes, zero message mutations, fully idempotent, LF & CRLF safe.
 *
 * Usage:
 *   node server_patch_50_message_preview.cjs [repoRoot]
 */
"use strict";

const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(process.argv[2] || process.cwd());
const MARKER = "/* RAFT_PATCH_50_MESSAGE_PREVIEW_V1 */";

const SERVICE_REL = "packages/server/src/services/messagePreviewService.ts";
const ROUTES_REL = "packages/server/src/routes/messages.ts";

const SERVICE_CONTENT = `${MARKER}
import { eq } from "drizzle-orm";
import { getDb } from "../db/index";
import { agents, attachments, channels, users } from "../db/schema";
import { UUID_RE } from "../lib/messageId";

export type MessagePreviewChannelType =
  | "channel"
  | "private"
  | "joint"
  | "dm"
  | "thread"
  | "task";

export interface MessagePreviewSender {
  id: string;
  name: string;
  displayName: string | null;
  type: "user" | "agent";
}

export interface MessagePreviewPayload {
  messageId: string;
  channelId: string;
  channelName: string;
  channelType: MessagePreviewChannelType;
  sender: MessagePreviewSender;
  createdAt: string;
  contentPreview: string;
  hasAttachments: boolean;
}

export interface MessagePreviewSource {
  id: string;
  channelId: string;
  senderId: string;
  senderType: string;
  content: string | null;
  createdAt: Date | string;
}

export function buildContentPreview(raw: string | null | undefined, maxChars = 200): string {
  if (typeof raw !== "string" || raw.length === 0) return "";
  const collapsed = raw.replace(/[\\r\\n]+/g, " ").trim();
  if (collapsed.length === 0) return "";
  const chars = Array.from(collapsed);
  return chars.length > maxChars ? chars.slice(0, maxChars).join("") : collapsed;
}

export async function buildMessagePreviewPayload(
  message: MessagePreviewSource,
  visibleChannelId: string,
): Promise<MessagePreviewPayload | null> {
  const db = getDb();

  const [[channelRow], [attachmentRow]] = await Promise.all([
    db
      .select({
        id: channels.id,
        name: channels.name,
        type: channels.type,
      })
      .from(channels)
      .where(eq(channels.id, visibleChannelId))
      .limit(1),
    db
      .select({ id: attachments.id })
      .from(attachments)
      .where(eq(attachments.messageId, message.id))
      .limit(1),
  ]);

  if (!channelRow) return null;

  const senderType: "user" | "agent" = message.senderType === "agent" ? "agent" : "user";
  let senderName = message.senderId;
  let senderDisplayName: string | null = null;

  if (UUID_RE.test(message.senderId)) {
    if (senderType === "agent") {
      const [agentRow] = await db
        .select({ name: agents.name, displayName: agents.displayName })
        .from(agents)
        .where(eq(agents.id, message.senderId))
        .limit(1);
      if (agentRow) {
        senderName = agentRow.name;
        senderDisplayName = agentRow.displayName ?? null;
      }
    } else {
      const [userRow] = await db
        .select({ name: users.name, displayName: users.displayName })
        .from(users)
        .where(eq(users.id, message.senderId))
        .limit(1);
      if (userRow) {
        senderName = userRow.name;
        senderDisplayName = userRow.displayName ?? null;
      }
    }
  }

  const createdAtIso =
    message.createdAt instanceof Date
      ? message.createdAt.toISOString()
      : new Date(message.createdAt).toISOString();

  return {
    messageId: message.id,
    channelId: channelRow.id,
    channelName: channelRow.name ?? "",
    channelType: channelRow.type as MessagePreviewChannelType,
    sender: {
      id: message.senderId,
      name: senderName,
      displayName: senderDisplayName,
      type: senderType,
    },
    createdAt: createdAtIso,
    contentPreview: buildContentPreview(message.content, 200),
    hasAttachments: Boolean(attachmentRow),
  };
}
`;

function detectEol(text) {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

function normalizeEol(text, eol) {
  return text.replace(/\r?\n/g, eol);
}

let applied = 0;

// 1. Write standalone service file (idempotent)
const servicePath = path.join(repoRoot, SERVICE_REL);
if (fs.existsSync(servicePath) && fs.readFileSync(servicePath, "utf8").includes(MARKER)) {
  console.log(`[skip] ${SERVICE_REL} (already patched)`);
} else {
  fs.mkdirSync(path.dirname(servicePath), { recursive: true });
  fs.writeFileSync(servicePath, SERVICE_CONTENT, "utf8");
  console.log(`[write] ${SERVICE_REL}`);
  applied++;
}

// 2. Patch packages/server/src/routes/messages.ts (idempotent, LF & CRLF safe)
const routesPath = path.join(repoRoot, ROUTES_REL);
if (!fs.existsSync(routesPath)) {
  throw new Error(`Missing target file: ${routesPath}`);
}

let src = fs.readFileSync(routesPath, "utf8");
if (src.includes(MARKER)) {
  console.log(`[skip] ${ROUTES_REL} (already patched)`);
} else {
  const eol = detectEol(src);
  const lf = src.replace(/\r\n/g, "\n");

  const importAnchor = 'import * as channelService from "../services/channelService";';
  const importIdx = lf.indexOf(importAnchor);
  if (importIdx === -1) {
    throw new Error(`Anchor not found in ${ROUTES_REL}: ${importAnchor}`);
  }

  const routeAnchor = 'messageRouter.get("/:messageId/resolved-quotes", async (req, res) => {';
  const routeIdx = lf.indexOf(routeAnchor);
  if (routeIdx === -1) {
    throw new Error(`Anchor not found in ${ROUTES_REL}: ${routeAnchor}`);
  }

  const importAddition =
    `${importAnchor}\n` +
    `import { buildMessagePreviewPayload } from "../services/messagePreviewService"; ${MARKER}`;

  const routeBlock = [
    `${MARKER}`,
    `// Read-only hover preview for message permalinks (#星猫diy:#50).`,
    `// Uniform 404 on missing/malformed/deleted/unauthorized/out-of-history messages.`,
    `messageRouter.get("/:id/preview", async (req, res) => {`,
    `  res.setHeader("Cache-Control", "no-store");`,
    `  const messageId = req.params.id;`,
    `  if (typeof messageId !== "string" || !UUID_RE.test(messageId)) {`,
    `    refuse(res, 404, HUMAN_MESSAGE_NOT_FOUND_REFUSAL);`,
    `    return;`,
    `  }`,
    `  try {`,
    `    const message = await messageService.getMessage(messageId);`,
    `    if (!message || message.deletedAt) {`,
    `      refuse(res, 404, HUMAN_MESSAGE_NOT_FOUND_REFUSAL);`,
    `      return;`,
    `    }`,
    `    const visibility = await messageVisibility(req, message);`,
    `    if ("refusal" in visibility) {`,
    `      refuse(res, 404, HUMAN_MESSAGE_NOT_FOUND_REFUSAL);`,
    `      return;`,
    `    }`,
    `    const preview = await buildMessagePreviewPayload(message, visibility.conversationId);`,
    `    if (!preview) {`,
    `      refuse(res, 404, HUMAN_MESSAGE_NOT_FOUND_REFUSAL);`,
    `      return;`,
    `    }`,
    `    res.json(preview);`,
    `  } catch (err) {`,
    `    sendJsonServerError(req, res, {`,
    `      error: "Failed to load message preview",`,
    `      logPrefix: "Load message preview error:",`,
    `      err,`,
    `    });`,
    `  }`,
    `});`,
    ``,
    routeAnchor,
  ].join("\n");

  let nextLf = lf.replace(importAnchor, importAddition);
  nextLf = nextLf.replace(routeAnchor, routeBlock);

  fs.writeFileSync(routesPath, normalizeEol(nextLf, eol), "utf8");
  console.log(`[patch] ${ROUTES_REL}`);
  applied++;
}

console.log(`Done. Applied ${applied} change(s).`);
})();
