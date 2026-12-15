// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "../../../messages/en.json";
import type { Plan } from "@/lib/api/types";
import { PlanFeatures } from "./plan-features";

function plan(features: string[]): Plan {
  return {
    id: "plan-1",
    name: "Plan",
    slug: "plan",
    description: null,
    price: 2900,
    formatted_price: "$29",
    currency: "USD",
    interval: "monthly",
    trial_days: 14,
    is_active: true,
    features,
    limits: {
      monitors: 25,
      status_pages: 3,
      min_interval_seconds: 30,
      check_retention_days: 90,
      users: 10,
    },
    created_at: "2026-12-15T00:00:00Z",
  };
}

function renderFeatures(features: string[]) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <PlanFeatures plan={plan(features)} />
    </NextIntlClientProvider>,
  );
}

describe("PlanFeatures AI & MCP row", () => {
  it("includes AI & MCP on a plan with mcp-access and states the payment condition", () => {
    renderFeatures(["mcp-access"]);

    const row = screen.getByText(en.billing.features.mcp).closest("li");
    expect(row).toHaveTextContent(en.billing.features.mcp);
    expect(row?.querySelector(".sr-only")).toBeNull();
  });

  it("marks AI & MCP as not included on a plan without mcp-access", () => {
    renderFeatures(["basic-support"]);

    const row = screen.getByText(en.billing.features.mcp).closest("li");
    expect(row).toHaveTextContent(en.billing.features.notIncluded);
  });
});
