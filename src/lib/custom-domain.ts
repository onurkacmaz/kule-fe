import type { StatusPage } from "@/lib/api/types";

/** Hosts the app itself answers on, besides localhost; set with APP_HOSTS (comma-separated). */
function appHosts(): string[] | null {
  const hosts = process.env.APP_HOSTS?.split(",")
    .map((host) => normalizeHost(host))
    .filter(Boolean);

  return hosts && hosts.length > 0 ? hosts : null;
}

/**
 * The app's own address, e.g. `https://kule.watch`, from the first of
 * APP_HOSTS: links from a customer's domain back to the app's pages need it,
 * since that domain serves nothing but the status page. Null without APP_HOSTS.
 */
export function appOrigin(): string | null {
  const host = appHosts()?.[0];

  return host ? `https://${host}` : null;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Lower case, without port and trailing dot. */
export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

/**
 * The customer domain a request came in on, or null for the app's own hosts.
 *
 * Without APP_HOSTS every host is the app's: custom domains stay off, e.g. in
 * development.
 */
export function customDomainOf(host: string | null | undefined): string | null {
  if (!host) {
    return null;
  }

  const hosts = appHosts();
  const hostname = normalizeHost(host);

  if (!hosts || hostname === "" || LOCAL_HOSTS.has(hostname) || hosts.includes(hostname)) {
    return null;
  }

  return hostname;
}

/** Paths a custom domain serves: the status page itself, the language switch, the password and subscription forms. */
export const CUSTOM_DOMAIN_PATHS = [
  "/",
  "/history",
  "/api/session/locale",
  "/api/status-pages/unlock",
  "/api/status-pages/subscribe",
];

/** Internal route that renders the status page of a custom domain. */
export const CUSTOM_DOMAIN_ROUTE = "/custom-domain";

/** Where to open a status page: its custom domain once that works, its own address otherwise. */
export function publicHref(page: Pick<StatusPage, "slug" | "custom_domain">): string {
  return page.custom_domain?.status === "active" ? `https://${page.custom_domain.domain}` : `/status/${page.slug}`;
}
