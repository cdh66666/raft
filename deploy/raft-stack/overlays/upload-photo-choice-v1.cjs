// Photo upload choice: media picker prepares a smaller JPEG; paperclip keeps the original.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join('packages','web','src');
const EDITS=[
 [
  "features/composer/MessageInput.tsx",
  "import { uploadQuotaRefusal } from \"../../utils/monthlyUploadQuota\";\nimport { noteMonthlyUploadQuota } from \"../../store/monthlyUploadQuotaStore\";\nimport { AttachmentUploadClientError, cancelAttachmentUploadSession, listActiveAttachmentUploads, uploadAttachmentFile } from \"../../utils/directAttachmentUpload\";\nimport type { PreparedAttachmentFile } from \"../../utils/attachmentImageResize\";\nimport { boundChannelResolve } from \"./boundedChannelResolve\";\nimport type { AttachmentUploadRoute, RecoveryView } from \"../../utils/directAttachmentUpload\";\nimport { reportAttachmentUploadFinished } from \"../../utils/attachmentUploadOutcomeTrace\";\n",
  "import { uploadQuotaRefusal } from \"../../utils/monthlyUploadQuota\";\nimport { noteMonthlyUploadQuota } from \"../../store/monthlyUploadQuotaStore\";\nimport { AttachmentUploadClientError, cancelAttachmentUploadSession, listActiveAttachmentUploads, uploadAttachmentFile } from \"../../utils/directAttachmentUpload\";\nimport { prepareAttachmentFileForUpload } from \"../../utils/attachmentImageResize\";\nimport type { ImageUploadMode, PreparedAttachmentFile } from \"../../utils/attachmentImageResize\";\nimport { boundChannelResolve } from \"./boundedChannelResolve\";\nimport type { AttachmentUploadRoute, RecoveryView } from \"../../utils/directAttachmentUpload\";\nimport { reportAttachmentUploadFinished } from \"../../utils/attachmentUploadOutcomeTrace\";\n"
 ],
 [
  "features/composer/MessageInput.tsx",
  "        clientRequestId: pending.uploadClientRequestId,\n        previousSession: pending.directUploadSession,\n        signal: controller.signal,\n        onPreparedFile: (result) => {\n          prepared = result;\n          if (result.outcome !== \"resized\") return;\n",
  "        clientRequestId: pending.uploadClientRequestId,\n        previousSession: pending.directUploadSession,\n        signal: controller.signal,\n        prepareFile: (file, signal) => prepareAttachmentFileForUpload(file, { signal, mode: pending.imageUploadMode }),\n        onPreparedFile: (result) => {\n          prepared = result;\n          if (result.outcome !== \"resized\") return;\n"
 ],
 [
  "features/composer/MessageInput.tsx",
  "    }\n  }, [channelId, draftPendingFilesCacheKey, isCommittedComposerOwner, resolveDeliveryChannelId]);\n\n  const addFiles = useCallback((files: FileList | File[], entry: \"picker\" | \"drop\" | \"paste\") => {\n    // Compact comment composer: comments are text + anchor, never files —\n    // drop drags/pastes/picker input at the single entry point.\n    if (variant === \"compact\") return;\n",
  "    }\n  }, [channelId, draftPendingFilesCacheKey, isCommittedComposerOwner, resolveDeliveryChannelId]);\n\n  const addFiles = useCallback((files: FileList | File[], entry: \"picker\" | \"drop\" | \"paste\", imageUploadMode?: ImageUploadMode) => {\n    // Compact comment composer: comments are text + anchor, never files —\n    // drop drags/pastes/picker input at the single entry point.\n    if (variant === \"compact\") return;\n"
 ],
 [
  "features/composer/MessageInput.tsx",
  "      uploadStatus: \"validating\",\n      uploadProgress: 0,\n      uploadClientRequestId: crypto.randomUUID(),\n    }));\n    const provisionalIds = new Set(provisionalFiles.map((file) => file.id));\n    const selectionGeneration = attachmentSelectionGenerationRef.current;\n",
  "      uploadStatus: \"validating\",\n      uploadProgress: 0,\n      uploadClientRequestId: crypto.randomUUID(),\n      imageUploadMode,\n    }));\n    const provisionalIds = new Set(provisionalFiles.map((file) => file.id));\n    const selectionGeneration = attachmentSelectionGenerationRef.current;\n"
 ],
 [
  "features/composer/MessageInput.tsx",
  "      // software keyboard open, and the new attachment row can push the\n      // composer below the shrunken visual viewport.\n      textareaRef.current?.blur();\n      void addFiles(files, \"picker\");\n    }\n    e.currentTarget.value = \"\";\n  }, [addFiles]);\n",
  "      // software keyboard open, and the new attachment row can push the\n      // composer below the shrunken visual viewport.\n      textareaRef.current?.blur();\n      const mode = e.currentTarget === fileInputRef.current ? \"original\" : \"faster-photo\";\n      void addFiles(files, \"picker\", mode);\n    }\n    e.currentTarget.value = \"\";\n  }, [addFiles]);\n"
 ],
 [
  "features/composer/composerTypes.ts",
  "import type { NotAttachedReason } from \"../../utils/attachmentLimitPresentation\";\nimport type { DirectAttachmentUploadSession } from \"../../utils/directAttachmentUpload\";\n\n",
  "import type { ImageUploadMode } from \"../../utils/attachmentImageResize\";\nimport type { NotAttachedReason } from \"../../utils/attachmentLimitPresentation\";\nimport type { DirectAttachmentUploadSession } from \"../../utils/directAttachmentUpload\";\n\n"
 ],
 [
  "features/composer/composerTypes.ts",
  "  uploadStatus: \"validating\" | \"queued\" | \"uploading\" | \"ready\" | \"error\";\n  uploadProgress: number;\n  uploadClientRequestId: string;\n  directUploadSession?: DirectAttachmentUploadSession;\n  attachmentId?: string;\n  uploadError?: string;\n",
  "  uploadStatus: \"validating\" | \"queued\" | \"uploading\" | \"ready\" | \"error\";\n  uploadProgress: number;\n  uploadClientRequestId: string;\n  imageUploadMode?: ImageUploadMode;\n  directUploadSession?: DirectAttachmentUploadSession;\n  attachmentId?: string;\n  uploadError?: string;\n"
 ],
 [
  "i18n/messages/en.ts",
  "  \"message.composer.dropToAttach\": \"Drop files to attach\",\n  \"message.composer.messagePlaceholder\": \"Message {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Message {channel} as a task\",\n  \"message.composer.attachImage\": \"Attach media\",\n  \"message.composer.attachFile\": \"Attach file\",\n  \"message.composer.sendAsTaskTooltip\": \"Send as task\",\n  \"message.composer.asTask\": \"As task\",\n  \"message.composer.uploadingTitle\": \"Uploading attachments…\",\n",
  "  \"message.composer.dropToAttach\": \"Drop files to attach\",\n  \"message.composer.messagePlaceholder\": \"Message {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Message {channel} as a task\",\n  \"message.composer.attachImage\": \"Attach media (smaller photos)\",\n  \"message.composer.attachFile\": \"Attach file (original)\",\n  \"message.composer.sendAsTaskTooltip\": \"Send as task\",\n  \"message.composer.asTask\": \"As task\",\n  \"message.composer.uploadingTitle\": \"Uploading attachments…\",\n"
 ],
 [
  "i18n/messages/es.ts",
  "  \"message.composer.dropToAttach\": \"Suelta los archivos para adjuntarlos\",\n  \"message.composer.messagePlaceholder\": \"Enviar mensaje a {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Enviar a {channel} como tarea\",\n  \"message.composer.attachImage\": \"Adjuntar multimedia\",\n  \"message.composer.attachFile\": \"Adjuntar archivo\",\n  \"message.composer.sendAsTaskTooltip\": \"Enviar como tarea\",\n  \"message.composer.asTask\": \"Como tarea\",\n  \"message.composer.uploadingTitle\": \"Subiendo archivos adjuntos…\",\n",
  "  \"message.composer.dropToAttach\": \"Suelta los archivos para adjuntarlos\",\n  \"message.composer.messagePlaceholder\": \"Enviar mensaje a {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Enviar a {channel} como tarea\",\n  \"message.composer.attachImage\": \"Adjuntar multimedia (fotos más ligeras)\",\n  \"message.composer.attachFile\": \"Adjuntar archivo (original)\",\n  \"message.composer.sendAsTaskTooltip\": \"Enviar como tarea\",\n  \"message.composer.asTask\": \"Como tarea\",\n  \"message.composer.uploadingTitle\": \"Subiendo archivos adjuntos…\",\n"
 ],
 [
  "i18n/messages/ja.ts",
  "  \"message.composer.dropToAttach\": \"ファイルをドロップして添付\",\n  \"message.composer.messagePlaceholder\": \"{channel} へのメッセージ\",\n  \"message.composer.messagePlaceholderAsTask\": \"{channel} にタスクとして送信\",\n  \"message.composer.attachImage\": \"メディアを添付\",\n  \"message.composer.attachFile\": \"ファイルを添付\",\n  \"message.composer.sendAsTaskTooltip\": \"タスクとして送信\",\n  \"message.composer.asTask\": \"タスクとして\",\n  \"message.composer.uploadingTitle\": \"添付ファイルをアップロード中…\",\n",
  "  \"message.composer.dropToAttach\": \"ファイルをドロップして添付\",\n  \"message.composer.messagePlaceholder\": \"{channel} へのメッセージ\",\n  \"message.composer.messagePlaceholderAsTask\": \"{channel} にタスクとして送信\",\n  \"message.composer.attachImage\": \"メディアを添付（写真を軽量化）\",\n  \"message.composer.attachFile\": \"ファイルを添付（元のまま）\",\n  \"message.composer.sendAsTaskTooltip\": \"タスクとして送信\",\n  \"message.composer.asTask\": \"タスクとして\",\n  \"message.composer.uploadingTitle\": \"添付ファイルをアップロード中…\",\n"
 ],
 [
  "i18n/messages/ko.ts",
  "  \"message.composer.dropToAttach\": \"파일을 놓아 첨부하세요\",\n  \"message.composer.messagePlaceholder\": \"{channel}에 메시지 보내기\",\n  \"message.composer.messagePlaceholderAsTask\": \"{channel}에 작업으로 보내기\",\n  \"message.composer.attachImage\": \"미디어 첨부\",\n  \"message.composer.attachFile\": \"파일 첨부\",\n  \"message.composer.sendAsTaskTooltip\": \"작업으로 보내기\",\n  \"message.composer.asTask\": \"작업으로\",\n  \"message.composer.uploadingTitle\": \"첨부 파일 업로드 중…\",\n",
  "  \"message.composer.dropToAttach\": \"파일을 놓아 첨부하세요\",\n  \"message.composer.messagePlaceholder\": \"{channel}에 메시지 보내기\",\n  \"message.composer.messagePlaceholderAsTask\": \"{channel}에 작업으로 보내기\",\n  \"message.composer.attachImage\": \"미디어 첨부 (사진 용량 줄이기)\",\n  \"message.composer.attachFile\": \"파일 첨부 (원본)\",\n  \"message.composer.sendAsTaskTooltip\": \"작업으로 보내기\",\n  \"message.composer.asTask\": \"작업으로\",\n  \"message.composer.uploadingTitle\": \"첨부 파일 업로드 중…\",\n"
 ],
 [
  "i18n/messages/pt-br.ts",
  "  \"message.composer.dropToAttach\": \"Solte os arquivos para anexar\",\n  \"message.composer.messagePlaceholder\": \"Mensagem para {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Mensagem para {channel} como tarefa\",\n  \"message.composer.attachImage\": \"Anexar mídia\",\n  \"message.composer.attachFile\": \"Anexar arquivo\",\n  \"message.composer.sendAsTaskTooltip\": \"Enviar como tarefa\",\n  \"message.composer.asTask\": \"Como tarefa\",\n  \"message.composer.uploadingTitle\": \"Enviando anexos…\",\n",
  "  \"message.composer.dropToAttach\": \"Solte os arquivos para anexar\",\n  \"message.composer.messagePlaceholder\": \"Mensagem para {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Mensagem para {channel} como tarefa\",\n  \"message.composer.attachImage\": \"Anexar mídia (fotos mais leves)\",\n  \"message.composer.attachFile\": \"Anexar arquivo (original)\",\n  \"message.composer.sendAsTaskTooltip\": \"Enviar como tarefa\",\n  \"message.composer.asTask\": \"Como tarefa\",\n  \"message.composer.uploadingTitle\": \"Enviando anexos…\",\n"
 ],
 [
  "i18n/messages/ru.ts",
  "  \"message.composer.dropToAttach\": \"Отпустите файлы, чтобы прикрепить их\",\n  \"message.composer.messagePlaceholder\": \"Отправить сообщение: {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Отправить как задачу: {channel}\",\n  \"message.composer.attachImage\": \"Прикрепить медиафайл\",\n  \"message.composer.attachFile\": \"Прикрепить файл\",\n  \"message.composer.sendAsTaskTooltip\": \"Отправить как задачу\",\n  \"message.composer.asTask\": \"Как задачу\",\n  \"message.composer.uploadingTitle\": \"Загрузка вложений…\",\n",
  "  \"message.composer.dropToAttach\": \"Отпустите файлы, чтобы прикрепить их\",\n  \"message.composer.messagePlaceholder\": \"Отправить сообщение: {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"Отправить как задачу: {channel}\",\n  \"message.composer.attachImage\": \"Прикрепить медиафайл (меньший размер фото)\",\n  \"message.composer.attachFile\": \"Прикрепить файл (оригинал)\",\n  \"message.composer.sendAsTaskTooltip\": \"Отправить как задачу\",\n  \"message.composer.asTask\": \"Как задачу\",\n  \"message.composer.uploadingTitle\": \"Загрузка вложений…\",\n"
 ],
 [
  "i18n/messages/zh-cn.ts",
  "  \"message.composer.dropToAttach\": \"拖放文件以添加附件\",\n  \"message.composer.messagePlaceholder\": \"发送消息至 {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"作为任务发送至 {channel}\",\n  \"message.composer.attachImage\": \"添加媒体\",\n  \"message.composer.attachFile\": \"添加文件\",\n  \"message.composer.sendAsTaskTooltip\": \"作为任务发送\",\n  \"message.composer.asTask\": \"作为任务\",\n  \"message.composer.uploadingTitle\": \"正在上传附件…\",\n",
  "  \"message.composer.dropToAttach\": \"拖放文件以添加附件\",\n  \"message.composer.messagePlaceholder\": \"发送消息至 {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"作为任务发送至 {channel}\",\n  \"message.composer.attachImage\": \"添加媒体（照片较快）\",\n  \"message.composer.attachFile\": \"添加文件（保留原件）\",\n  \"message.composer.sendAsTaskTooltip\": \"作为任务发送\",\n  \"message.composer.asTask\": \"作为任务\",\n  \"message.composer.uploadingTitle\": \"正在上传附件…\",\n"
 ],
 [
  "i18n/messages/zh-tw.ts",
  "  \"message.composer.dropToAttach\": \"拖放檔案以附加\",\n  \"message.composer.messagePlaceholder\": \"傳送訊息至 {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"以任務形式傳送至 {channel}\",\n  \"message.composer.attachImage\": \"附加媒體\",\n  \"message.composer.attachFile\": \"附加檔案\",\n  \"message.composer.sendAsTaskTooltip\": \"以任務形式傳送\",\n  \"message.composer.asTask\": \"作為任務\",\n  \"message.composer.uploadingTitle\": \"正在上傳附件…\",\n",
  "  \"message.composer.dropToAttach\": \"拖放檔案以附加\",\n  \"message.composer.messagePlaceholder\": \"傳送訊息至 {channel}\",\n  \"message.composer.messagePlaceholderAsTask\": \"以任務形式傳送至 {channel}\",\n  \"message.composer.attachImage\": \"附加媒體（照片較快）\",\n  \"message.composer.attachFile\": \"附加檔案（保留原件）\",\n  \"message.composer.sendAsTaskTooltip\": \"以任務形式傳送\",\n  \"message.composer.asTask\": \"作為任務\",\n  \"message.composer.uploadingTitle\": \"正在上傳附件…\",\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  " * and the server is not the bottleneck. Large camera photos are the bulk of\n * the slow uploads, so they are scaled down before they are sent.\n *\n * The rule (product decision, no user toggle):\n *   - only JPEG / WebP (by MIME; by .jpg/.jpeg/.webp when the MIME is empty),\n *     and only at >= 3 MiB;\n *   - decoded with EXIF orientation applied, scaled so the long edge is at\n",
  " * and the server is not the bottleneck. Large camera photos are the bulk of\n * the slow uploads, so they are scaled down before they are sent.\n *\n * The default rule (used for dropped and pasted files):\n *   - only JPEG / WebP (by MIME; by .jpg/.jpeg/.webp when the MIME is empty),\n *     and only at >= 3 MiB;\n *   - decoded with EXIF orientation applied, scaled so the long edge is at\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "export const IMAGE_RESIZE_QUEUE_TIMEOUT_MS = 60_000;\n\nexport type ResizableImageType = \"image/jpeg\" | \"image/webp\";\n\nexport type ImageResizeOutcome =\n  | \"resized\"\n  | \"not_eligible\"      // not JPEG/WebP, under 3 MiB, or too large to decode safely\n  | \"already_prepared\"  // the output of an earlier resize (a retry)\n  | \"unsupported\"       // no createImageBitmap / canvas in this browser\n  | \"decode_failed\"\n",
  "export const IMAGE_RESIZE_QUEUE_TIMEOUT_MS = 60_000;\n\nexport type ResizableImageType = \"image/jpeg\" | \"image/webp\";\nexport type ImageUploadMode = \"faster-photo\" | \"original\";\n\nconst DEFAULT_RESIZE = {\n  minBytes: IMAGE_RESIZE_MIN_BYTES,\n  maxLongEdge: IMAGE_RESIZE_MAX_LONG_EDGE,\n  quality: IMAGE_RESIZE_QUALITY,\n};\n// A lower threshold and smaller copy only when the media picker selected a JPEG.\nconst FASTER_PHOTO_RESIZE = { minBytes: 1024 * 1024, maxLongEdge: 1920, quality: 0.82 };\n\nexport type ImageResizeOutcome =\n  | \"resized\"\n  | \"not_eligible\"      // original requested, or type/size outside the selected resize rule\n  | \"already_prepared\"  // the output of an earlier resize (a retry)\n  | \"unsupported\"       // no createImageBitmap / canvas in this browser\n  | \"decode_failed\"\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "}\n\nexport function isImageResizeCandidate(file: File): boolean {\n  return resizableImageType(file) !== null\n    && file.size >= IMAGE_RESIZE_MIN_BYTES\n    && file.size <= IMAGE_RESIZE_MAX_INPUT_BYTES;\n}\n\n/** Long edge capped at `maxLongEdge`, aspect kept, never upscaled. */\n",
  "}\n\nexport function isImageResizeCandidate(file: File): boolean {\n  return resizableImageType(file) !== null && isSafeResizeSize(file, DEFAULT_RESIZE.minBytes);\n}\n\nfunction isSafeResizeSize(file: File, minBytes: number): boolean {\n  return file.size >= minBytes && file.size <= IMAGE_RESIZE_MAX_INPUT_BYTES;\n}\n\n/** Long edge capped at `maxLongEdge`, aspect kept, never upscaled. */\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "  width: number,\n  height: number,\n  type: ResizableImageType,\n): Promise<Blob | null> {\n  try {\n    const blob = await codec.encode(image, width, height, type, IMAGE_RESIZE_QUALITY);\n    return blob && blob.type === type && blob.size > 0 ? blob : null;\n  } catch {\n    return null;\n",
  "  width: number,\n  height: number,\n  type: ResizableImageType,\n  quality: number,\n): Promise<Blob | null> {\n  try {\n    const blob = await codec.encode(image, width, height, type, quality);\n    return blob && blob.type === type && blob.size > 0 ? blob : null;\n  } catch {\n    return null;\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "  file: File,\n  type: ResizableImageType,\n  codec: ImageResizeCodec,\n  abandoned: () => boolean,\n): Promise<PreparedAttachmentFile> {\n  let image: DecodedImage;\n",
  "  file: File,\n  type: ResizableImageType,\n  codec: ImageResizeCodec,\n  settings: typeof DEFAULT_RESIZE,\n  abandoned: () => boolean,\n): Promise<PreparedAttachmentFile> {\n  let image: DecodedImage;\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "    // Timed out (or cancelled) during the decode: release the bitmap now rather than encode for nobody.\n    if (abandoned()) throw new ResizeFailure(\"timeout\");\n    if (!(image.width > 0 && image.height > 0)) throw new ResizeFailure(\"decode_failed\");\n    const { width, height } = resizedDimensions(image.width, image.height);\n    let outputType: ResizableImageType = type;\n    let blob = await encodeAs(codec, image, width, height, type);\n    if (!blob && type === \"image/webp\") {\n      outputType = \"image/jpeg\";\n      blob = await encodeAs(codec, image, width, height, outputType);\n    }\n    if (!blob) throw new ResizeFailure(\"encode_failed\");\n    if (blob.size >= file.size * IMAGE_RESIZE_MAX_RATIO) throw new ResizeFailure(\"not_smaller\");\n",
  "    // Timed out (or cancelled) during the decode: release the bitmap now rather than encode for nobody.\n    if (abandoned()) throw new ResizeFailure(\"timeout\");\n    if (!(image.width > 0 && image.height > 0)) throw new ResizeFailure(\"decode_failed\");\n    const { width, height } = resizedDimensions(image.width, image.height, settings.maxLongEdge);\n    let outputType: ResizableImageType = type;\n    let blob = await encodeAs(codec, image, width, height, type, settings.quality);\n    if (!blob && type === \"image/webp\") {\n      outputType = \"image/jpeg\";\n      blob = await encodeAs(codec, image, width, height, outputType, settings.quality);\n    }\n    if (!blob) throw new ResizeFailure(\"encode_failed\");\n    if (blob.size >= file.size * IMAGE_RESIZE_MAX_RATIO) throw new ResizeFailure(\"not_smaller\");\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "  options: Readonly<{\n    /** null = this browser cannot resize. Defaults to the real browser codec. */\n    codec?: ImageResizeCodec | null;\n    timeoutMs?: number;\n    queueTimeoutMs?: number;\n    /** A cancelled upload leaves the queue (or drops its encode) at once. */\n",
  "  options: Readonly<{\n    /** null = this browser cannot resize. Defaults to the real browser codec. */\n    codec?: ImageResizeCodec | null;\n    mode?: ImageUploadMode;\n    timeoutMs?: number;\n    queueTimeoutMs?: number;\n    /** A cancelled upload leaves the queue (or drops its encode) at once. */\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "): Promise<PreparedAttachmentFile> {\n  const original = (outcome: ImageResizeOutcome): PreparedAttachmentFile => ({ file, outcome, originalBytes: file.size });\n  if (preparedFiles.has(file)) return original(\"already_prepared\");\n  const type = resizableImageType(file);\n  if (!type || !isImageResizeCandidate(file)) return original(\"not_eligible\");\n  let codec: ImageResizeCodec | null;\n  try {\n    codec = options.codec !== undefined ? options.codec : browserImageResizeCodec();\n",
  "): Promise<PreparedAttachmentFile> {\n  const original = (outcome: ImageResizeOutcome): PreparedAttachmentFile => ({ file, outcome, originalBytes: file.size });\n  if (preparedFiles.has(file)) return original(\"already_prepared\");\n  if (options.mode === \"original\") return original(\"not_eligible\");\n  const type = resizableImageType(file);\n  const settings = options.mode === \"faster-photo\" && type === \"image/jpeg\" ? FASTER_PHOTO_RESIZE : DEFAULT_RESIZE;\n  if (!type || !isSafeResizeSize(file, settings.minBytes)) return original(\"not_eligible\");\n  let codec: ImageResizeCodec | null;\n  try {\n    codec = options.codec !== undefined ? options.codec : browserImageResizeCodec();\n"
 ],
 [
  "utils/attachmentImageResize.ts",
  "      if (settled) return; // Gave up while queued: skip the decode entirely.\n      clearTimeout(timer);\n      timer = setTimeout(() => finish(original(\"timeout\")), options.timeoutMs ?? IMAGE_RESIZE_TIMEOUT_MS);\n      const result = await resize(file, type, resizeCodec, () => settled).catch((error: unknown) => (\n        original(error instanceof ResizeFailure ? error.outcome : \"error\")\n      ));\n      finish(result);\n",
  "      if (settled) return; // Gave up while queued: skip the decode entirely.\n      clearTimeout(timer);\n      timer = setTimeout(() => finish(original(\"timeout\")), options.timeoutMs ?? IMAGE_RESIZE_TIMEOUT_MS);\n      const result = await resize(file, type, resizeCodec, settings, () => settled).catch((error: unknown) => (\n        original(error instanceof ResizeFailure ? error.outcome : \"error\")\n      ));\n      finish(result);\n"
 ]
];
for(const [rel,a,b] of EDITS){
  const file=path.join(ROOT,rel);
  let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  if(s.includes(b))continue;
  if(s.split(a).length!==2)throw new Error('anchor missing/ambiguous in '+rel+': '+a.slice(0,70));
  s=s.replace(a,()=>b);
  fs.writeFileSync(file,s);
}
console.log('photo upload choice applied');
