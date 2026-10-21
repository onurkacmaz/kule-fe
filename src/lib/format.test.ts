import { describe, expect, it } from "vitest";

import { formatDuration, formatMs, formatUptime, initials } from "./format";

describe("initials", () => {
  it("takes the first letters of the first and last names", () => {
    expect(initials("Ayşe Demir")).toBe("AD");
    expect(initials("Mehmet Can Yılmaz")).toBe("MY");
  });

  it("handles single names and blank input", () => {
    expect(initials("elif")).toBe("E");
    expect(initials("   ")).toBe("?");
  });
});

describe("formatUptime", () => {
  it("formats percentages for the locale", () => {
    expect(formatUptime(99.5, "en")).toBe("99.5%");
    expect(formatUptime(99.5, "tr")).toBe("%99,5");
  });

  it("shows three decimals just below 100% so it never rounds up to 100%", () => {
    expect(formatUptime(99.995, "en")).toBe("99.995%");
    expect(formatUptime(100, "en")).toBe("100%");
  });

  it("shows a dash without data", () => {
    expect(formatUptime(null, "en")).toBe("—");
  });
});

describe("formatMs", () => {
  it("rounds and groups digits", () => {
    expect(formatMs(1234.6, "en")).toBe("1,235 ms");
    expect(formatMs(null, "en")).toBe("—");
  });
});

describe("formatDuration", () => {
  const unit = (key: string, values: { count: number }) =>
    `${values.count}${{ shortSeconds: "s", shortMinutes: "m", shortHours: "h", shortDays: "d" }[key]}`;

  it.each([
    [0, "0s"],
    [45, "45s"],
    [60, "1m"],
    [12 * 60 + 29, "12m"],
    [3600, "1h"],
    [3 * 3600 + 20 * 60, "3h 20m"],
    [86400, "1d"],
    [2 * 86400 + 4 * 3600, "2d 4h"],
  ])("formats %i seconds as %s", (seconds, expected) => {
    expect(formatDuration(seconds, unit)).toBe(expected);
  });

  it("treats negative durations as zero", () => {
    expect(formatDuration(-5, unit)).toBe("0s");
  });
});
