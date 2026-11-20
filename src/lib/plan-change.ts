import type { Plan, Subscription } from "@/lib/api/types";

/**
 * Moving from a paid plan to another paid plan changes the provider's
 * subscription in place, and the provider bills the prorated difference to the
 * payment method on file right away: no checkout page asks first.
 *
 * - "charge": the card on file is charged as soon as the plan changes.
 * - "trial": the subscription is trialing, so the plan changes without a charge now.
 * - null: no paid subscription is changed (free or hand-granted plan): a checkout
 *   page, or nothing, follows.
 */
export type PaidPlanChange = "charge" | "trial" | null;

export function paidPlanChange(subscription: Subscription | null | undefined, plan: Plan): PaidPlanChange {
  if (!subscription || subscription.is_local || plan.price <= 0) {
    return null;
  }

  if ((subscription.plan?.price ?? 0) <= 0) {
    return null;
  }

  if (subscription.status === "trialing") {
    return "trial";
  }

  // A canceled or expired subscription is not changed: the new plan goes through checkout.
  return subscription.status === "canceled" || subscription.status === "expired" ? null : "charge";
}
