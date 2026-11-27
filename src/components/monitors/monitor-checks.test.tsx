// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import type { Monitor, MonitorCheck, Paginated } from "@/lib/api/types";
import { MonitorChecks } from "./monitor-checks";

const { checksMock, monitorMock, imageObjectUrl } = vi.hoisted(() => ({
  checksMock: vi.fn(),
  monitorMock: vi.fn(),
  imageObjectUrl: vi.fn(),
}));

vi.mock("@/lib/api/client", () => ({ imageObjectUrl }));
vi.mock("@/lib/queries", () => ({
  useMonitorChecks: () => checksMock(),
  useMonitor: (id: string) => monitorMock(id),
}));

const failed: MonitorCheck = {
  id: "check-1",
  monitor_id: "monitor-1",
  status: "down",
  status_code: null,
  response_time_ms: 2400,
  error: 'Step 3 "Click Pay": Could not click "#pay".',
  response: null,
  has_screenshot: true,
  region: null,
  checked_at: "2026-11-27T12:00:00Z",
};

const monitor: Monitor = {
  type: "browser",
  browser_steps: [
    { type: "goto", name: "Open", url: "https://shop.example.com" },
    { type: "fill", name: "E-mail", selector: "#email", value: "alice@example.com" },
    { type: "click", name: "Click Pay", selector: "#pay" },
    { type: "expect_text", text: "Order confirmed" },
  ],
} as unknown as Monitor;

beforeEach(() => {
  checksMock.mockReturnValue({
    data: { data: [failed], meta: { current_page: 1, last_page: 1, total: 1 } } as Paginated<MonitorCheck>,
    isPending: false,
    isError: false,
  });
  monitorMock.mockReturnValue({ data: monitor });
  imageObjectUrl.mockReset();
  imageObjectUrl.mockResolvedValue("blob:screenshot");
});

function renderChecks() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <MonitorChecks monitorId="monitor-1" />
    </NextIntlClientProvider>,
  );
}

describe("MonitorChecks screenshots", () => {
  it("shows the screenshot of a failed browser check", async () => {
    const user = userEvent.setup();
    renderChecks();

    await user.click(screen.getByRole("button", { name: /Click Pay/ }));

    expect(imageObjectUrl).toHaveBeenCalledWith("/monitors/monitor-1/checks/check-1/screenshot");

    const screenshot = await screen.findByRole("img", { name: "Screenshot of the failed check" });
    expect(screenshot).toHaveProperty("src", expect.stringContaining("blob:screenshot"));
  });

  it("lists the steps with the failing one highlighted", async () => {
    const user = userEvent.setup();
    renderChecks();

    await user.click(screen.getByRole("button", { name: /Click Pay/ }));

    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[2]).toHaveAttribute("aria-current", "true");
    expect(steps[2]).toHaveTextContent("Click Pay");
    expect(steps[0]).not.toHaveAttribute("aria-current");
  });

  it("shows no screenshot panel for checks without one", async () => {
    const user = userEvent.setup();
    checksMock.mockReturnValue({
      data: {
        data: [
          { ...failed, has_screenshot: false, error: 'Step 2: The text "Welcome" was not found.' } as MonitorCheck,
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
      isError: false,
    });

    renderChecks();
    await user.click(screen.getByRole("button", { name: /Step 2/ }));

    // The steps still appear, the failing one highlighted...
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[1]).toHaveAttribute("aria-current", "true");
    expect(steps[1]).toHaveTextContent("E-mail");

    // ...but no screenshot is fetched or shown.
    expect(screen.queryByRole("img", { name: "Screenshot of the failed check" })).not.toBeInTheDocument();
    expect(imageObjectUrl).not.toHaveBeenCalled();
  });
});
