import "server-only";

import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";
import { isSocialProvider, type SocialProvider } from "@/lib/session-cookies";

/**
 * The Google/GitHub sign-ins the API has turned on. Empty when the API cannot
 * be reached: the e-mail form still works, only the buttons are missing.
 */
export async function enabledProviders(): Promise<SocialProvider[]> {
  try {
    const { data } = await backend<Envelope<{ providers: unknown[] }>>("/auth/providers", {
      token: null,
      organizationId: null,
    });

    return data.providers.filter(isSocialProvider);
  } catch {
    return [];
  }
}
