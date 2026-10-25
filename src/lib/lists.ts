/** Entries typed one per line (or separated by commas), trimmed, without empty ones. */
export function splitList(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}
