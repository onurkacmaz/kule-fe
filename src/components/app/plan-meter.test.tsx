// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { PlanMeter } from "./plan-card";

const { session } = vi.hoisted(() => ({ session: { isAdmin: true, selfHosted: false } }));

vi.mock("@/components/app/session-provider", () => ({ useSession: () => session }));
vi.mock("@/lib/queries", () => ({
  useSubscription: () => ({ data: { plan: { name: "Self-hosted", price: 0 } } }),
  useMonitoringUsage: () => ({ data: { monitors: { current: 4, limit: -1 } } }),
  useUsage: () => ({ data: undefined }),
}));

function renderMeter(selfHosted: boolean) {
  session.selfHosted = selfHosted;
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <PlanMeter />
    </NextIntlClientProvider>,
  );
}

describe("PlanMeter", () => {
  it("opens the plan menu for an admin on the hosted service", () => {
    renderMeter(false);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("only shows the plan on a self-hosted instance, with nothing to upgrade", () => {
    renderMeter(true);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Self-hosted")).toBeInTheDocument();
  });
});
