import "server-only";

import { cache } from "react";

import { backend } from "@/lib/api/server";
import type { Envelope, Plan } from "@/lib/api/types";

/**
 * The plan catalogue for the marketing pages, or null when the API cannot be
 * reached: a pricing section must never take the landing page down with it.
 */
export const getPublicPlans = cache(async (locale: string): Promise<Plan[] | null> => {
  try {
    const response = await backend<Envelope<Plan[]>>("/plans", {
      token: null,
      organizationId: null,
      locale,
      forwardClient: false,
    });

    return response.data.filter((plan) => plan.is_active);
  } catch (error) {
    console.error("Could not load the plan catalogue.", error);
    return null;
  }
});
