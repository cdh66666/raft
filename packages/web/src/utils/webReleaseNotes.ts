const MAX_NOTES = 3;
const MAX_NOTE_LENGTH = 120;

/** Short, public, plain-text changes bundled with a single web release. */
export function normalizeWebReleaseNotes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((note): note is string => typeof note === "string")
    .map((note) => note.replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_NOTES);
}
