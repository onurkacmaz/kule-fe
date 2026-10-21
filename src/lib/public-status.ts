import "server-only";

import { cache } from "react";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, PublicStatusPage } from "@/lib/api/types";

/**
 * The public status page by slug, or null when it does not exist or is private.
 * Anonymous, cached for 30 seconds like the API itself.
 */
export const getPublicStatusPage = cache(async (slug: string, locale: string): Promise<PublicStatusPage | null> => {
  try {
    const response = await backend<Envelope<PublicStatusPage>>(`/public/status-pages/${encodeURIComponent(slug)}`, {
      token: null,
      organizationId: null,
      locale,
      revalidate: 30,
      forwardClient: false,
    });

    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) {
      return null;
    }

    throw error;
  }
});
