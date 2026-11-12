import { describe, expect, it } from "vitest";

import type { Subscription } from "@/lib/api/types";

import { paymentIssue } from "./payment-status";

function subscription(overrides: Partial<Subscription>): Subscription {
  return {
    id: "sub",
    organization_id: "org",
    plan: null,
    status: "active",
    stripe_status: null,
    quantity: 1,
    cancel_at_period_end: false,
    cancel_at: null,
    trial_ends_at: null,
    starts_at: null,
    ends_at: null,
    canceled_at: null,
    is_active: true,
    is_trialing: false,
    is_canceled: false,
    is_expired: false,
    on_grace_period: false,
    is_local: false,
    past_due_at: null,
    on_payment_grace_period: false,
    payment_grace_ends_at: null,
    ...overrides,
  };
}

describe("paymentIssue", () => {
  it("reports nothing without a failed payment", () => {
    expect(paymentIssue(null)).toBeNull();
    expect(paymentIssue(undefined)).toBeNull();
    expect(paymentIssue(subscription({ status: "active" }))).toBeNull();
    expect(paymentIssue(subscription({ status: "canceled" }))).toBeNull();
  });

  it("reports the grace period while the payment is retried", () => {
    expect(
      paymentIssue(
        subscription({
          status: "past_due",
          past_due_at: "2026-11-10T09:00:00.000Z",
          on_payment_grace_period: true,
          payment_grace_ends_at: "2026-11-17T09:00:00.000Z",
        }),
      ),
    ).toEqual({ kind: "grace", endsAt: "2026-11-17T09:00:00.000Z" });
  });

  it("reports a lapsed plan once the grace period is over", () => {
    expect(
      paymentIssue(
        subscription({
          status: "past_due",
          past_due_at: "2026-11-01T09:00:00.000Z",
          on_payment_grace_period: false,
          payment_grace_ends_at: "2026-11-08T09:00:00.000Z",
        }),
      ),
    ).toEqual({ kind: "lapsed" });
  });

  it("keeps the plan when the API does not send the grace period", () => {
    const older = subscription({ status: "past_due" });
    delete older.past_due_at;
    delete older.on_payment_grace_period;
    delete older.payment_grace_ends_at;

    expect(paymentIssue(older)).toEqual({ kind: "grace", endsAt: null });
  });
});
