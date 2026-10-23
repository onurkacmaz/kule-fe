import "server-only";

import { TogulClient, type EvalContext } from "@togul/js/server";
import { getLocale } from "next-intl/server";
import { cache } from "react";

import { evaluateFlags, FLAG_DEFAULTS, type Flags } from "@/lib/flags";

let client: TogulClient | null | undefined;

/**
 * One client for the whole server, so its cache outlives a request. Without
 * TOGUL_API_KEY there is none and every flag keeps its default.
 */
function togul(): TogulClient | null {
  if (client === undefined) {
    const apiKey = process.env.TOGUL_API_KEY?.trim();

    client = apiKey
      ? new TogulClient({
          apiKey,
          environment: process.env.TOGUL_ENVIRONMENT?.trim() || "production",
          // A page waits for its flags: give up quickly and use the defaults.
          timeout: 1500,
          retryCount: 0,
        })
      : null;
  }

  return client;
}

/**
 * The feature flags for this request, targeted at the user and organization
 * when they are known. Evaluated on the server: the API key never reaches the
 * browser.
 */
export const getFlags = cache(async (userId?: string, organizationId?: string): Promise<Flags> => {
  const context: EvalContext = { locale: await getLocale() };

  if (userId) {
    context.user_id = userId;
  }
  if (organizationId) {
    context.organization_id = organizationId;
  }

  return evaluateFlags(togul(), FLAG_DEFAULTS, context);
});
