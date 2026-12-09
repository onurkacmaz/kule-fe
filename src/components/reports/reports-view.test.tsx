// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ReportOverview } from "@/lib/api/types";

import messages from "../../../messages/en.json";
import { ReportsView } from "./reports-view";

const { replace, search, useReportOverviewMock } = vi.hoisted(() => ({
  replace: vi.fn(),
  search: { current: "" },
  useReportOverviewMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/reports",
  useSearchParams: () => new URLSearchParams(search.current),
}));
vi.mock("@/lib/queries", () => ({
  useReportOverview: useReportOverviewMock,
  useOrganizationSettings: () => ({ data: { timezone: "UTC" }, isPending: false }),
}));
vi.mock("./report-emails", () => ({ ReportEmails: () => null }));

const totals = (overrides: Partial<ReportOverview["totals"]> = {}): ReportOverview["totals"] => ({
  monitors: 2,
  checks: 4000,
  uptime_percentage: 99.95,
  incidents: 3,
  downtime_seconds: 1500,
  mtta_seconds: 120,
  mttr_seconds: 500,
  acknowledged_percentage: 66.7,
  p95_ms: 320,
  ...overrides,
});

function report(): ReportOverview {
  const dates = ["2026-12-07", "2026-12-08", "2026-12-09"];
  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  heatmap[1][10] = 2;

  return {
    range: { from: dates[0], to: dates[2], days: 3, timezone: "UTC", retention_days: 90, data_from: dates[0] },
    previous: { from: "2026-12-04", to: "2026-12-06" },
    filters: { tag: null, tags: ["production"] },
    totals: totals(),
    previous_totals: totals({ uptime_percentage: 99.9, incidents: 5 }),
    daily: dates.map((date, index) => ({
      date,
      checks: 1000,
      failed: index,
      uptime_percentage: 100 - index * 0.05,
      incidents: index,
      downtime_seconds: index * 500,
      p50: 100,
      p95: 300,
      p99: 600,
      failures: { http_5xx: index, http_4xx: 0, no_response: 0, other: 0 },
    })),
    maintenance: [],
    error_budgets: [
      {
        monitor_id: "m1",
        name: "API",
        target: 99.9,
        allowed_seconds: 259,
        downtime_seconds: 600,
        remaining_seconds: -341,
        used_percentage: 231.7,
        met: false,
        burn: dates.map((date, index) => ({ date, remaining_seconds: 259 - index * 300 })),
      },
    ],
    heatmap,
    causes: [{ category: "timeout", incidents: 2 }],
    noisiest: [{ monitor_id: "m1", name: "API", incidents: 3, downtime_seconds: 1500 }],
    responders: [{ user_id: "u1", name: "Ada", acknowledged: 2, after_hours: 1, mtta_seconds: 120 }],
    regions: [],
    monitors: [
      row({ monitor_id: "m1", name: "API", downtime_seconds: 1500, slo_target: 99.9, slo_met: false }),
      row({ monitor_id: "m2", name: "Docs", downtime_seconds: 0 }),
    ],
    pdf_available: false,
  };
}

function row(overrides: Partial<ReportOverview["monitors"][number]>): ReportOverview["monitors"][number] {
  return {
    monitor_id: "m",
    name: "M",
    target: "https://example.com",
    deleted: false,
    uptime_percentage: 99.9,
    checks: 2000,
    failed_checks: 2,
    avg_response_time_ms: 150,
    p95_ms: 300,
    incidents: 0,
    downtime_seconds: 0,
    mtta_seconds: null,
    mttr_seconds: null,
    slo_target: null,
    slo_met: null,
    daily: [100, 99.9, null],
    ...overrides,
  };
}

function renderView() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
        <TooltipProvider>
          <ReportsView />
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("ReportsView", () => {
  beforeEach(() => {
    replace.mockReset();
    search.current = "";
    useReportOverviewMock.mockReset().mockReturnValue({
      data: report(),
      isError: false,
      isFetching: false,
      isPlaceholderData: false,
    });
  });

  it("leads with uptime and its change, then the other totals", () => {
    renderView();

    // The hero figure (the daily table behind its disclosure repeats the values).
    expect(screen.getByText("99.95%", { selector: "p" })).toHaveClass("text-5xl");
    const uptimeChange = screen.getByText("+0.05 pts").parentElement!;
    expect(uptimeChange).toHaveClass("text-up");
    expect(uptimeChange).toHaveTextContent("Better than the previous period");
    // Fewer incidents than before reads as better too.
    expect(screen.getByText("−2").parentElement).toHaveClass("text-up");
    expect(screen.getByText("2 monitors · 4,000 checks")).toBeInTheDocument();
  });

  it("asks for the last 30 days with the comparison by default", () => {
    renderView();

    expect(useReportOverviewMock).toHaveBeenCalledWith(
      expect.objectContaining({ compare: true, tag: undefined }),
      expect.objectContaining({ enabled: true }),
    );
  });

  it("reads a custom range and a tag from the address", () => {
    search.current = "range=custom&from=2026-11-01&to=2026-11-15&tag=production&compare=0";
    renderView();

    expect(useReportOverviewMock).toHaveBeenCalledWith(
      { from: "2026-11-01", to: "2026-11-15", tag: "production", compare: false },
      expect.anything(),
    );
  });

  it("puts the comparison choice in the address", async () => {
    renderView();

    await userEvent.click(screen.getByRole("switch", { name: "Compare with the previous period" }));

    expect(replace).toHaveBeenCalledWith("/reports?compare=0", { scroll: false });
  });

  it("shows an overspent error budget in words, not only in color", () => {
    renderView();

    expect(screen.getByText("5m over budget")).toHaveClass("text-down");
  });

  it("reads a heatmap cell out when pointed at", () => {
    const { container } = renderView();
    const cells = container.querySelectorAll('[role="img"] > span.aspect-square');

    // Tuesday (second row), 10:00.
    fireEvent.mouseEnter(cells[24 + 10]);

    expect(screen.getByText("Tuesday 10:00: 2 incidents")).toBeInTheDocument();
  });

  it("sorts the monitors by a column, problems first", async () => {
    renderView();
    const table = screen.getByRole("button", { name: "Sort by Downtime" }).closest("table")!;
    const names = () =>
      within(table)
        .getAllByRole("link")
        .map((link) => link.textContent);

    expect(names()).toEqual(["API", "Docs"]);

    await userEvent.click(within(table).getByRole("button", { name: "Sort by Downtime" }));
    expect(names()).toEqual(["API", "Docs"]);
    expect(within(table).getByRole("columnheader", { name: /Downtime/ })).toHaveAttribute("aria-sort", "descending");

    await userEvent.click(within(table).getByRole("button", { name: "Sort by Downtime" }));
    expect(names()).toEqual(["Docs", "API"]);
  });

  it("tells when no monitor carries the chosen tag", () => {
    search.current = "tag=staging";
    useReportOverviewMock.mockReturnValue({
      data: { ...report(), monitors: [] },
      isError: false,
      isFetching: false,
      isPlaceholderData: false,
    });
    renderView();

    expect(screen.getByText("No monitor carries this tag in this range.")).toBeInTheDocument();
  });
});
