/**
 * A same-site path to continue to after signing in, or the dashboard. Rejects
 * absolute and protocol-relative URLs so `?next=` cannot redirect elsewhere.
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }

  // The URL parser drops tabs and newlines ("/\t/evil.com" becomes
  // "//evil.com"), so the last word is whether it still resolves here.
  const base = "http://same.invalid";
  if (/[\u0000-\u001f\u007f]/.test(next) || new URL(next, base).origin !== base) {
    return fallback;
  }

  return next;
}
