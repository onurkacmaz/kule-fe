// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { report, row } from "@/components/reports/test-report";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ReportOverview } from "@/lib/api/types";

import messages from "../../../messages/en.json";
import { MonitorReports } from "./monitor-reports";

const { replace, search, useReportOverviewMock } = vi.hoisted(() => ({
  replace: vi.fn(),
  search: { current: "" },
  useReportOverviewMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/monitors/m1",
  useSearchParams: () => new URLSearchParams(search.current),
}));
vi.mock("@/lib/queries", () => ({
  useReportOverview: useReportOverviewMock,
  useOrganizationSettings: () => ({ data: { timezone: "UTC" }, isPending: false }),
}));

/** The organization fixture narrowed to its first monitor, as the API answers `?monitor=`. */
function monitorReport(overrides: Partial<ReportOverview> = {}): ReportOverview {
  const base = report();

  return {
    ...base,
    filters: { tag: null, tags: ["production"], monitor: { id: "m1", name: "API" } },
    totals: { ...base.totals, monitors: 1 },
    monitors: [row({ monitor_id: "m1", name: "API", slo_target: 99.9, slo_met: false })],
    noisiest: [{ monitor_id: "m1", name: "API", incidents: 3, downtime_seconds: 1500 }],
    ...overrides,
  };
}

function renderTab(data: ReportOverview = monitorReport()) {
  useReportOverviewMock.mockReturnValue({ data, isError: false, isFetching: false, isPlaceholderData: false });

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <TooltipProvider>
          <MonitorReports monitorId="m1" />
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("MonitorReports", () => {
  beforeEach(() => {
    replace.mockReset();
    useReportOverviewMock.mockReset();
    search.current = "tab=reports";
  });

  it("asks for this monitor's report, ignoring a tag left in the address", () => {
    search.current = "tab=reports&tag=production";
    renderTab();

    expect(useReportOverviewMock).toHaveBeenCalledWith(
      expect.objectContaining({ monitor: "m1", compare: true }),
      expect.objectContaining({ enabled: true }),
    );
    expect(useReportOverviewMock.mock.calls[0][0]).not.toHaveProperty("tag", "production");
    expect(screen.queryByRole("combobox", { name: "Monitors" })).not.toBeInTheDocument();
  });

  it("shows the monitor's figures without ranking monitors", () => {
    renderTab();

    expect(screen.getByText("4,000 checks")).toBeInTheDocument();
    expect(screen.getByText("Error budgets")).toBeInTheDocument();
    expect(screen.queryByText("Most incidents")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sort by Downtime" })).not.toBeInTheDocument();
  });

  it("leaves out the budget card when the monitor has no SLO", () => {
    renderTab(monitorReport({ error_budgets: [] }));

    expect(screen.queryByText("Error budgets")).not.toBeInTheDocument();
    expect(screen.getByText("Daily uptime")).toBeInTheDocument();
  });

  it("keeps the tab in the address when a filter changes", async () => {
    renderTab();

    await userEvent.click(screen.getByRole("switch", { name: "Compare with the previous period" }));

    expect(replace).toHaveBeenCalledWith("/monitors/m1?tab=reports&compare=0", { scroll: false });
  });

  it("offers this monitor's summary as CSV", async () => {
    renderTab();

    await userEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(await screen.findByRole("menuitem", { name: "Summary as CSV" })).toBeInTheDocument();
  });

  it("tells when the monitor did not exist yet", () => {
    renderTab(monitorReport({ monitors: [] }));

    expect(screen.getByText("This monitor did not exist during this range.")).toBeInTheDocument();
  });
});
