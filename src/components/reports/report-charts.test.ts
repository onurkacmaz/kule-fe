import { describe, expect, it } from "vitest";

import { uptimeTicks } from "./report-charts";

describe("uptimeTicks", () => {
  it("steps down from 100% in round values that cover the lowest day", () => {
    expect(uptimeTicks([99.95, 99.1, 100], null)).toEqual([99, 99.25, 99.5, 99.75, 100]);
    expect(uptimeTicks([99.95, 98.9, 100], null)).toEqual([98.5, 99, 99.5, 100]);
  });

  it("includes the target even when every day is above it", () => {
    expect(uptimeTicks([100, 99.99], 99.5)).toEqual([99.25, 99.5, 99.75, 100]);
  });

  it("keeps a small band when every day was perfect", () => {
    expect(uptimeTicks([100, 100], null)).toEqual([99.95, 100]);
  });

  it("never goes below zero", () => {
    expect(uptimeTicks([5], null)[0]).toBe(0);
  });
});
