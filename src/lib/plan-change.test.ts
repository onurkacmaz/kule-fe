import { describe, expect, it } from "vitest";

import type { Plan, Subscription } from "@/lib/api/types";

import { paidPlanChange } from "./plan-change";

function plan(overrides: Partial<Plan>): Plan {
  return {
    id: "plan",
    name: "Pro",
    slug: "pro",
    description: null,
    price: 900,
    formatted_price: "$9",
    currency: "USD",
    interval: "monthly",
    trial_days: 0,
    is_active: true,
    features: [],
    limits: {},
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function subscription(overrides: Partial<Subscription>): Subscription {
  return {
    id: "sub",
    organization_id: "org",
    plan: plan({ id: "pro-monthly" }),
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
    ...overrides,
  };
}

const yearly = plan({ id: "pro-yearly", interval: "yearly", price: 9000 });
const free = plan({ id: "free", name: "Free", slug: "free", price: 0 });

describe("paidPlanChange", () => {
  it("warns of the immediate charge when a paid subscription moves to another paid plan", () => {
    expect(paidPlanChange(subscription({}), yearly)).toBe("charge");
    expect(paidPlanChange(subscription({ status: "past_due" }), yearly)).toBe("charge");
  });

  it("tells a trialing subscription changes without a charge now", () => {
    expect(paidPlanChange(subscription({ status: "trialing", is_trialing: true }), yearly)).toBe("trial");
  });

  it("does not apply when no paid subscription is changed", () => {
    expect(paidPlanChange(null, yearly)).toBeNull();
    expect(paidPlanChange(subscription({ plan: free, is_local: true }), yearly)).toBeNull();
    expect(paidPlanChange(subscription({ is_local: true }), yearly)).toBeNull();
    expect(paidPlanChange(subscription({ status: "canceled" }), yearly)).toBeNull();
    expect(paidPlanChange(subscription({ status: "expired" }), yearly)).toBeNull();
  });

  it("does not apply to the free plan, which is scheduled for the end of the period", () => {
    expect(paidPlanChange(subscription({}), free)).toBeNull();
  });
});
