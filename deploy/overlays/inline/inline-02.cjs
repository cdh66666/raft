const fs = require("node:fs");

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && !["--server-only", "--web-only"].includes(args[0]))) {
  throw new Error("Usage: node attachment-large-file.cjs [--server-only | --web-only] from the Raft source root");
}

const contractPath = "packages/shared/src/attachmentUploadContract.ts";
const policyPath = "packages/server/src/services/attachmentUploadPolicy.ts";
const sessionPath = "packages/server/src/services/attachmentUploadSessionService.ts";
const routePath = "packages/server/src/routes/attachmentUploadSessions.ts";

const edits = new Map();

function replaceOnce(source, path, before, after) {
  const patched = source.split(after).length - 1;
  if (patched === 1 && source.replace(after, "").split(before).length === 1) return source;
  if (patched !== 0 || source.split(before).length !== 2) {
    throw new Error(`Unexpected source in ${path} at ${JSON.stringify(before)}`);
  }
  return source.replace(before, () => after);
}

function prepare(path, changes) {
  const before = fs.readFileSync(path, "utf8");
  const after = changes.reduce((source, [anchor, replacement]) => replaceOnce(source, path, anchor, replacement), before);
  if (after !== before) edits.set(path, after);
}

const originalWireLimit = "export const ATTACHMENT_UPLOAD_MAX_SIZE_BYTES = 200 * 1024 * 1024;";
const webWireLimit = "WEB_ATTACHMENT_UPLOAD_MAX_SIZE_BYTES";
const createPathParams = 'export const listAttachmentUploadSessionsPathParamsSchema = lazySchema';

// Both Docker build contexts contain packages/shared. The web composer uses the
// server response as its limit, so no browser-side fixed limit is necessary.
prepare(contractPath, [
  [originalWireLimit, `${originalWireLimit}\nexport const ${webWireLimit} = 500_000_000;`],
  [
    "sizeBytes: z.int().nonnegative().max(ATTACHMENT_UPLOAD_MAX_SIZE_BYTES),",
    `sizeBytes: z.int().nonnegative().max(${webWireLimit}),`,
  ],
  [
    '  sizeBytes: z.int().positive().max(ATTACHMENT_UPLOAD_MAX_SIZE_BYTES),\n  state: z.enum(["pending", "verifying"]),',
    `  sizeBytes: z.int().positive().max(${webWireLimit}),\n  state: z.enum(["pending", "verifying"]),`,
  ],
  [
    '  monthlyUpload: attachmentMonthlyUploadSchema.nullable(),\n}).meta({ id: "WebAttachmentUploadCapabilities" }));',
    `  maxBytes: z.int().positive().max(${webWireLimit}),\n  monthlyUpload: attachmentMonthlyUploadSchema.nullable(),\n}).meta({ id: "WebAttachmentUploadCapabilities" }));`,
  ],
  [
    createPathParams,
    `export const createWebAttachmentUploadSessionRequestSchema = lazySchema("createWebAttachmentUploadSessionRequestSchema", () => createAttachmentUploadSessionRequestSchema.extend({
  sizeBytes: z.int().positive().max(${webWireLimit}),
}).meta({ id: "WebCreateAttachmentUploadSessionRequest" }));

${createPathParams}`,
  ],
  [
    "requestBody: createAttachmentUploadSessionRequestSchema,",
    "requestBody: createWebAttachmentUploadSessionRequestSchema,",
  ],
]);

if (args[0] !== "--web-only") {
  const originalPolicyImport = 'import { getSingleFileUploadLimitBytes, type ServerPlan } from "@botiverse/raft-shared";';
  const directThreshold = "export function getAttachmentDirectUploadThresholdBytes(): number {";
  prepare(policyPath, [
    [
      originalPolicyImport,
      `import { getSingleFileUploadLimitBytes, type ServerId, type ServerPlan } from "@botiverse/raft-shared";\nimport { ${webWireLimit} } from "@botiverse/raft-shared/src/attachmentUploadContract";`,
    ],
    [
      directThreshold,
      `type AttachmentSizeLimitActor = Readonly<{ serverId: ServerId; userId?: string; agentId?: string }>;

export function hasBrowserAttachmentSizeOverride(
  context: AttachmentSizeLimitActor,
  directUploadEnabled: boolean,
): boolean {
  const workspaceId = process.env.RAFT_SELFHOST_UPLOAD_WORKSPACE_ID?.trim();
  return directUploadEnabled && Boolean(workspaceId && context.serverId === workspaceId && context.userId && !context.agentId);
}

export function getBrowserAttachmentFileSizeLimitBytes(
  plan: ServerPlan,
  context: AttachmentSizeLimitActor,
  directUploadEnabled: boolean,
): number {
  return hasBrowserAttachmentSizeOverride(context, directUploadEnabled)
    ? ${webWireLimit}
    : getAttachmentFileSizeLimitBytes(plan);
}

${directThreshold}`,
    ],
  ]);

  const capabilitySignature = "  async capabilities(context: AttachmentUploadSessionContext): Promise<AttachmentUploadSessionResult> {";
  prepare(sessionPath, [
    [
      "  getAttachmentFileSizeLimitBytes,\n  getEffectiveAttachmentDirectUploadThresholdBytes,\n  getLegacyAttachmentFileSizeLimitBytes,",
      "  getBrowserAttachmentFileSizeLimitBytes,\n  getEffectiveAttachmentDirectUploadThresholdBytes,\n  getLegacyAttachmentFileSizeLimitBytes,\n  hasBrowserAttachmentSizeOverride,",
    ],
    ["  private readonly directUploadEnabled: boolean;", "  readonly directUploadEnabled: boolean;"],
    [
      capabilitySignature,
      `  private canStartDirectUpload(context: AttachmentUploadSessionContext): boolean {
    if (process.env.RAFT_SELFHOST_DIRECT_UPLOAD_WEB_ONLY?.trim().toLowerCase() === "true") {
      return hasBrowserAttachmentSizeOverride(context, this.directUploadEnabled);
    }
    return this.directUploadEnabled;
  }

${capabilitySignature}`,
    ],
    [
      "    if (!this.directUploadEnabled) {\n      return {",
      "    if (!this.canStartDirectUpload(context)) {\n      return {",
    ],
    [
      "        maxBytes: getAttachmentFileSizeLimitBytes(quota.plan),",
      "        maxBytes: getBrowserAttachmentFileSizeLimitBytes(quota.plan, context, this.directUploadEnabled),",
    ],
    [
      "    if (!this.directUploadEnabled || !this.storage.getPresignedPutUrl) {",
      "    if (!this.canStartDirectUpload(context) || !this.storage.getPresignedPutUrl) {",
    ],
    [
      "    if (input.sizeBytes > getAttachmentFileSizeLimitBytes(quota.plan)) {",
      "    if (input.sizeBytes > getBrowserAttachmentFileSizeLimitBytes(quota.plan, context, this.directUploadEnabled)) {",
    ],
  ]);

  const serviceInterface = "export interface AttachmentUploadSessionService {";
  const preflightSignature = "  input: CreateAttachmentUploadSessionInput,\n  /** A refusal that is a plan paywall";
  const originalPreflight = `    const parsed = createAttachmentUploadSessionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      sendContractResponse(res, "create", { status: 400, body: invalidRequestBody });
      return;
    }
    const context = requestContext(req);
    const denied = await canCreateUploadSession(context, parsed.data, (gate, usage) => notePaywallHit(req, gate, usage));`;
  prepare(routePath, [
    ["  createAttachmentUploadSessionRequestSchema,", "  createAttachmentUploadSessionRequestSchema,\n  createWebAttachmentUploadSessionRequestSchema,"],
    [
      "  getAttachmentFileSizeLimitBytes,\n  getLegacyAttachmentFileSizeLimitBytes,",
      "  getBrowserAttachmentFileSizeLimitBytes,\n  getLegacyAttachmentFileSizeLimitBytes,\n  hasBrowserAttachmentSizeOverride,",
    ],
    [serviceInterface, `${serviceInterface}\n  readonly directUploadEnabled?: boolean;`],
    [
      preflightSignature,
      "  input: CreateAttachmentUploadSessionInput,\n  directUploadEnabled: boolean,\n  /** A refusal that is a plan paywall",
    ],
    [
      "  if (sizeBytes > getAttachmentFileSizeLimitBytes(quota.plan)) {",
      "  if (sizeBytes > getBrowserAttachmentFileSizeLimitBytes(quota.plan, context, directUploadEnabled)) {",
    ],
    [
      originalPreflight,
      `    const context = requestContext(req);
    const directUploadEnabled = service.directUploadEnabled === true;
    const requestSchema = hasBrowserAttachmentSizeOverride(context, directUploadEnabled)
      ? createWebAttachmentUploadSessionRequestSchema
      : createAttachmentUploadSessionRequestSchema;
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      sendContractResponse(res, "create", { status: 400, body: invalidRequestBody });
      return;
    }
    const denied = await canCreateUploadSession(context, parsed.data, directUploadEnabled, (gate, usage) => notePaywallHit(req, gate, usage));`,
    ],
  ]);
}

// Validate every anchor before touching any source file.
for (const [path, source] of edits) fs.writeFileSync(path, source);
