import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import type { FrontendReleaseIdentity } from "../src/buildIdentity";
import { resolveWebRelease } from "../src/utils/webAppVersion";
import { normalizeWebReleaseNotes } from "../src/utils/webReleaseNotes";

export const WEB_VERSION_FILE = "version.json";

/** The release identifier and its public changes, emitted together. */
export function renderWebVersionFile(release: string, notes: readonly string[] = []): string {
  return `${JSON.stringify(notes.length ? { release, notes } : { release })}\n`;
}

/**
 * Emits /version.json, the Web release this deploy publishes, so an open tab
 * can tell it is running an older one (src/utils/webVersionCheck.ts). The
 * release comes from the same identity the bundle is built with (vite.config.ts
 * defines it as __RAFT_FRONTEND_RELEASE_IDENTITY__'s releaseId), so it is the
 * one the new tabs carry; a build without one publishes the Web version.
 */
export function webVersionFilePlugin(identity: FrontendReleaseIdentity): Plugin {
  let release = "";
  const notesPath = process.env.RAFT_WEB_RELEASE_NOTES_FILE;
  const encodedNotes = notesPath ? readFileSync(notesPath, "utf8") : process.env.RAFT_WEB_RELEASE_NOTES;
  const notes = encodedNotes ? normalizeWebReleaseNotes(JSON.parse(encodedNotes)) : [];
  return {
    name: "raft-web-version-file",
    apply: "build",
    configResolved(config) {
      release = resolveWebRelease(identity.releaseId, config.env);
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: WEB_VERSION_FILE, source: renderWebVersionFile(release, notes) });
    },
  };
}
