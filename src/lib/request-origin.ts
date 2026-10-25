/** A host name with an optional port, or a bracketed IPv6 address. */
const HOST = /^(?:[a-z0-9.-]+|\[[0-9a-f:.]+\])(?::\d{1,5})?$/i;

function first(value: string | null): string | null {
  return value?.split(",")[0]?.trim() || null;
}

/**
 * The origin the visitor used, e.g. `https://kule.watch`. Behind a reverse
 * proxy `request.url` carries the address this server listens on
 * (`localhost:3000`), so absolute links and redirects take the forwarded host
 * and protocol instead.
 */
export function publicOrigin(request: Request): string {
  const fallback = new URL(request.url);
  const host = first(request.headers.get("x-forwarded-host")) ?? first(request.headers.get("host"));
  const protocol = first(request.headers.get("x-forwarded-proto"))?.toLowerCase();

  if (!host || !HOST.test(host)) {
    return fallback.origin;
  }

  const scheme = protocol === "http" || protocol === "https" ? protocol : fallback.protocol.replace(/:$/, "");

  return `${scheme}://${host}`;
}
