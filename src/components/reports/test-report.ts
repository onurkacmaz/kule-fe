import type { ReportOverview } from "@/lib/api/types";

/** A small organization report for component tests: three days, two monitors, one overspent budget. */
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

export function report(): ReportOverview {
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

export function row(overrides: Partial<ReportOverview["monitors"][number]>): ReportOverview["monitors"][number] {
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
