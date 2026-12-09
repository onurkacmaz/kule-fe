import { describe, expect, it } from "vitest";

import {
  addDays,
  budgetPercent,
  heatLevel,
  pastMonths,
  rangeOf,
  readSearch,
  stripCells,
  todayIn,
  trendOf,
  writeSearch,
} from "./reports";

const TODAY = "2026-12-09";

describe("ranges", () => {
  it("does calendar arithmetic across months and leap days", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("reads today in the organization's time zone", () => {
    const instant = new Date("2026-12-09T22:30:00Z");
    expect(todayIn("Europe/Istanbul", instant)).toBe("2026-12-10");
    expect(todayIn("America/New_York", instant)).toBe("2026-12-09");
    expect(todayIn("Not/AZone", instant)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("turns presets and months into days, never past today", () => {
    expect(rangeOf("7d", TODAY)).toEqual({ from: "2026-12-03", to: TODAY });
    expect(rangeOf("30d", TODAY)).toEqual({ from: "2026-11-10", to: TODAY });
    expect(rangeOf("90d", TODAY)).toEqual({ from: "2026-09-11", to: TODAY });
    expect(rangeOf("this-month", TODAY)).toEqual({ from: "2026-12-01", to: TODAY });
    expect(rangeOf("last-month", TODAY)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(rangeOf("2026-02", TODAY)).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(rangeOf("last-month", "2027-01-15")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });

  it("lists the past twelve months, newest first", () => {
    const months = pastMonths(TODAY);
    expect(months).toHaveLength(12);
    expect(months[0]).toBe("2026-11");
    expect(months[11]).toBe("2025-12");
  });
});

describe("address", () => {
  it("defaults to the last 30 days with the comparison on", () => {
    expect(readSearch(new URLSearchParams(""), TODAY)).toEqual({
      range: "30d",
      from: "2026-11-10",
      to: TODAY,
      tag: null,
      compare: true,
    });
  });

  it("reads a custom range, clamping its end to today", () => {
    const search = readSearch(
      new URLSearchParams("range=custom&from=2026-12-01&to=2027-01-05&tag=api&compare=0"),
      TODAY,
    );
    expect(search).toEqual({ range: "custom", from: "2026-12-01", to: TODAY, tag: "api", compare: false });
  });

  it("falls back to the default on anything malformed", () => {
    expect(readSearch(new URLSearchParams("range=forever"), TODAY).range).toBe("30d");
    expect(readSearch(new URLSearchParams("range=custom&from=2026-12-05&to=2026-12-01"), TODAY).range).toBe("30d");
    expect(readSearch(new URLSearchParams("range=custom&from=2024-01-01&to=2026-12-01"), TODAY).range).toBe("30d");
    expect(readSearch(new URLSearchParams("range=custom&from=2026-02-31&to=x"), TODAY).range).toBe("30d");
    // A day that does not exist rolls over in Date.parse; it must not slip through.
    expect(readSearch(new URLSearchParams("range=custom&from=2026-02-31&to=2026-03-02"), TODAY).range).toBe("30d");
    expect(readSearch(new URLSearchParams("range=custom&from=2026-04-30&to=2026-04-31"), TODAY).range).toBe("30d");
    expect(readSearch(new URLSearchParams("range=2026-13"), TODAY).range).toBe("30d");
  });

  it("leaves the address keys it does not own alone", () => {
    const others = new URLSearchParams("tab=reports&range=7d&compare=0");

    expect(writeSearch({ ...readSearch(others, TODAY), range: "90d", compare: true }, others)).toBe(
      "tab=reports&range=90d",
    );
  });

  it("writes only what differs from the default, and reads it back", () => {
    expect(writeSearch({ range: "30d", from: "a", to: "b", tag: null, compare: true })).toBe("");

    const query = writeSearch({ range: "custom", from: "2026-11-01", to: "2026-11-15", tag: "prod", compare: false });
    expect(query).toBe("range=custom&from=2026-11-01&to=2026-11-15&tag=prod&compare=0");
    expect(readSearch(new URLSearchParams(query), TODAY)).toMatchObject({ from: "2026-11-01", to: "2026-11-15" });
  });
});

describe("figures", () => {
  it("reads a change with whether higher is better", () => {
    expect(trendOf(99.95, 99.9, true)).toBe("better");
    expect(trendOf(4, 2, false)).toBe("worse");
    expect(trendOf(120, 180, false)).toBe("better");
    expect(trendOf(3, 3, false)).toBe("same");
    expect(trendOf(3, null, false)).toBeNull();
  });

  it("keeps a cell per day when they fit, and groups them evenly when not", () => {
    const dates = Array.from({ length: 10 }, (_, index) => addDays("2026-12-01", index));
    const values = [100, null, 98, 100, 100, 100, null, null, 100, 99];

    expect(stripCells(dates, values, 30)).toHaveLength(10);

    const grouped = stripCells(dates, values, 4);
    expect(grouped).toHaveLength(4);
    expect(grouped[0]).toEqual({ from: "2026-12-01", to: "2026-12-03", uptime: 99 });
    expect(grouped[2]).toEqual({ from: "2026-12-07", to: "2026-12-09", uptime: 100 });
    expect(grouped[3]).toEqual({ from: "2026-12-10", to: "2026-12-10", uptime: 99 });
  });

  it("steps heat relative to the busiest cell", () => {
    expect(heatLevel(0, 5)).toBe(0);
    expect(heatLevel(1, 8)).toBe(1);
    expect(heatLevel(8, 8)).toBe(4);
    expect(heatLevel(3, 8)).toBe(2);
  });

  it("expresses the remaining budget as a share of it", () => {
    expect(budgetPercent(50, 200)).toBe(25);
    expect(budgetPercent(-100, 200)).toBe(-50);
    expect(budgetPercent(0, 0)).toBe(100);
  });
});
