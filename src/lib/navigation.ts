/**
 * A same-site path to continue to after signing in, or the dashboard. Rejects
 * absolute and protocol-relative URLs so `?next=` cannot redirect elsewhere.
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }

  return next;
}
