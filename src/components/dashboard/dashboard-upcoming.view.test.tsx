// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { DashboardUpcoming } from "./dashboard-upcoming";

const { schedules, windows } = vi.hoisted(() => ({
  schedules: { current: {} as Record<string, unknown> },
  windows: { current: {} as Record<string, unknown> },
}));

vi.mock("@/lib/queries", () => ({
  useOnCallSchedules: () => schedules.current,
  useMaintenanceWindows: () => windows.current,
}));

function renderCard() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <DashboardUpcoming monitors={[]} />
    </NextIntlClientProvider>,
  );
}

describe("DashboardUpcoming", () => {
  beforeEach(() => {
    schedules.current = { data: [], isPending: false, isError: false, refetch: vi.fn() };
    windows.current = { data: [], isPending: false, isError: false, refetch: vi.fn() };
  });

  it("says nothing is coming up when every request answered empty", () => {
    renderCard();

    expect(screen.getByText("Nothing coming up")).toBeTruthy();
  });

  it("shows the failure, not an all-clear, when a request failed, and retries it", () => {
    const refetch = vi.fn();
    windows.current = { data: undefined, isPending: false, isError: true, error: new Error("boom"), refetch };

    renderCard();

    expect(screen.queryByText("Nothing coming up")).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: messages.common.actions.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
