import "server-only";

import { cache } from "react";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, PublicStatusPage } from "@/lib/api/types";

/**
 * Not cached here: the API caches the page and forgets it as soon as a monitor
 * on it changes, so an outage shows at once. A cache here would keep the old
 * status, separately for each language.
 */
async function fetchPublicStatusPage(path: string, locale: string): Promise<PublicStatusPage | null> {
  try {
    const response = await backend<Envelope<PublicStatusPage>>(path, {
      token: null,
      organizationId: null,
      locale,
      forwardClient: false,
    });

    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) {
      return null;
    }

    throw error;
  }
}

/** The public status page by slug, or null when it does not exist or is private. */
export const getPublicStatusPage = cache((slug: string, locale: string): Promise<PublicStatusPage | null> =>
  fetchPublicStatusPage(`/public/status-pages/${encodeURIComponent(slug)}`, locale),
);

/** The public status page served on a custom domain, or null when no active domain matches. */
export const getPublicStatusPageByDomain = cache((domain: string, locale: string): Promise<PublicStatusPage | null> =>
  fetchPublicStatusPage(`/public/status-pages/domains/${encodeURIComponent(domain)}`, locale),
);
