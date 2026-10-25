import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, PublicIncidentHistory, PublicStatusPage } from "@/lib/api/types";

/** The cookie keeping the access token of a password-protected status page. */
export function statusPageTokenCookie(slug: string): string {
  return `um_sp_${slug}`;
}

export type PublicStatusResult =
  | { kind: "page"; page: PublicStatusPage }
  /** The page needs its password; `slug` is where to send it. */
  | { kind: "locked"; slug: string; title: string };

/**
 * Not cached here: the API caches the page and forgets it as soon as a monitor
 * on it changes, so an outage shows at once. A cache here would keep the old
 * status, separately for each language.
 */
async function fetchPublicStatusPage(path: string, locale: string, slug?: string): Promise<PublicStatusResult | null> {
  const store = await cookies();
  // A custom domain does not know its slug before the page answers, but cookies are per host and the
  // domain serves one page: its only status page cookie is the one.
  const token = slug
    ? store.get(statusPageTokenCookie(slug))?.value
    : store.getAll().find((cookie) => cookie.name.startsWith("um_sp_"))?.value;

  try {
    const response = await backend<Envelope<PublicStatusPage>>(path, {
      token: null,
      organizationId: null,
      locale,
      forwardClient: false,
      headers: token ? { "X-Status-Page-Token": token } : undefined,
    });

    return { kind: "page", page: response.data };
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) {
      return null;
    }

    const body =
      error instanceof ApiError ? (error.body as { password_required?: boolean; slug?: string; title?: string }) : null;

    if (error instanceof ApiError && error.status === 401 && body?.password_required && body.slug) {
      return { kind: "locked", slug: body.slug, title: body.title ?? "" };
    }

    throw error;
  }
}

/** The public status page by slug, or null when it does not exist or is private. */
export const getPublicStatusPage = cache((slug: string, locale: string): Promise<PublicStatusResult | null> =>
  fetchPublicStatusPage(`/public/status-pages/${encodeURIComponent(slug)}`, locale, slug),
);

/** The public status page served on a custom domain, or null when no active domain matches. */
export const getPublicStatusPageByDomain = cache((domain: string, locale: string): Promise<PublicStatusResult | null> =>
  fetchPublicStatusPage(`/public/status-pages/domains/${encodeURIComponent(domain)}`, locale),
);

export type PublicHistoryResult =
  | { kind: "history"; history: PublicIncidentHistory; page: number; lastPage: number }
  | { kind: "locked"; slug: string; title: string };

/** One page of a status page's incident history, or null when the page does not exist. */
export async function getPublicStatusHistory(slug: string, page: number): Promise<PublicHistoryResult | null> {
  const token = (await cookies()).get(statusPageTokenCookie(slug))?.value;

  try {
    const response = await backend<
      Envelope<PublicIncidentHistory> & { meta: { current_page: number; last_page: number } }
    >(`/public/status-pages/${encodeURIComponent(slug)}/history?page=${page}`, {
      token: null,
      organizationId: null,
      forwardClient: false,
      headers: token ? { "X-Status-Page-Token": token } : undefined,
    });

    return {
      kind: "history",
      history: response.data,
      page: response.meta.current_page,
      lastPage: response.meta.last_page,
    };
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) {
      return null;
    }

    const body = error instanceof ApiError ? (error.body as { password_required?: boolean; title?: string }) : null;

    if (error instanceof ApiError && error.status === 401 && body?.password_required) {
      return { kind: "locked", slug, title: body.title ?? "" };
    }

    throw error;
  }
}
