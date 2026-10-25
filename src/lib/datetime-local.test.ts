import { describe, expect, it } from "vitest";

import { fromDateTimeLocal, toDateTimeLocal } from "@/lib/datetime-local";

describe("datetime-local values", () => {
  it("round-trips a date to the minute", () => {
    const date = new Date(2026, 9, 25, 9, 5);

    expect(toDateTimeLocal(date)).toBe("2026-10-25T09:05");
    expect(fromDateTimeLocal(toDateTimeLocal(date))).toBe(date.toISOString());
  });

  it("rejects empty and invalid values", () => {
    expect(fromDateTimeLocal("")).toBeNull();
    expect(fromDateTimeLocal("not a date")).toBeNull();
  });
});
