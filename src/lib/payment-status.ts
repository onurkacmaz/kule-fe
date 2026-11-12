import type { Subscription } from "@/lib/api/types";

/**
 * Where an organization stands after a failed renewal payment:
 * - `grace`: the payment is being retried and the plan is still in effect until `endsAt`.
 * - `lapsed`: the grace period is over; the free limits apply until the payment goes through.
 */
export type PaymentIssue = { kind: "grace"; endsAt: string | null } | { kind: "lapsed" };

export function paymentIssue(subscription: Subscription | null | undefined): PaymentIssue | null {
  if (!subscription || subscription.status !== "past_due") {
    return null;
  }

  // An API without the grace period fields keeps the plan while past due.
  if (subscription.on_payment_grace_period ?? true) {
    return { kind: "grace", endsAt: subscription.payment_grace_ends_at ?? null };
  }

  return { kind: "lapsed" };
}
