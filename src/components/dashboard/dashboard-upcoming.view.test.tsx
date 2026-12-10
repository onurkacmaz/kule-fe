// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { DashboardUpcoming } from "./dashboard-upcoming";

const { schedules, windows, expiring, useMonitorsMock } = vi.hoisted(() => ({
  schedules: { current: {} as Record<string, unknown> },
  windows: { current: {} as Record<string, unknown> },
  expiring: { current: {} as Record<string, unknown> },
  useMonitorsMock: vi.fn(),
}));

vi.mock("@/lib/queries", () => ({
  useOnCallSchedules: () => schedules.current,
  useMaintenanceWindows: () => windows.current,
  useMonitors: useMonitorsMock,
}));

function renderCard() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <DashboardUpcoming />
    </NextIntlClientProvider>,
  );
}

describe("DashboardUpcoming", () => {
  beforeEach(() => {
    schedules.current = { data: [], isPending: false, isError: false, refetch: vi.fn() };
    windows.current = { data: [], isPending: false, isError: false, refetch: vi.fn() };
    expiring.current = { data: { data: [] }, isPending: false, isError: false, refetch: vi.fn() };
    useMonitorsMock.mockReset().mockImplementation(() => expiring.current);
  });

  it("asks the server only for monitors with something expiring", () => {
    renderCard();

    expect(useMonitorsMock).toHaveBeenCalledWith(
      expect.objectContaining({ expiring_within: 120, per_page: 100 }),
      expect.anything(),
    );
  });

  it("lists an expiring certificate the server returned", () => {
    expiring.current = {
      ...expiring.current,
      data: {
        data: [
          {
            id: "m1",
            name: "Checkout API",
            certificate: {
              alert_days: 14,
              expires_at: "2027-01-01T00:00:00Z",
              days_left: 5,
              checked_at: null,
              error: null,
              issuer: null,
            },
          },
        ],
      },
    };

    renderCard();

    expect(screen.getByText("Checkout API")).toBeTruthy();
    expect(screen.getByText("in 5 days")).toBeTruthy();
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

  it("shows the failure when the expiring monitors could not be loaded", () => {
    expiring.current = { data: undefined, isPending: false, isError: true, error: new Error("boom"), refetch: vi.fn() };

    renderCard();

    expect(screen.queryByText("Nothing coming up")).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
