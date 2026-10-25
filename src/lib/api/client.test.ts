import { describe, expect, it } from "vitest";

import { filenameOf } from "./client";

describe("filenameOf", () => {
  it("reads plain and quoted file names", () => {
    expect(filenameOf("attachment; filename=sla-2026-10.csv")).toBe("sla-2026-10.csv");
    expect(filenameOf('attachment; filename="sla 2026-10.csv"')).toBe("sla 2026-10.csv");
  });

  it("prefers the encoded file name", () => {
    expect(filenameOf("attachment; filename=rapor.csv; filename*=UTF-8''rapor%20%C3%B6zet.csv")).toBe("rapor özet.csv");
  });

  it("returns null without a file name", () => {
    expect(filenameOf(null)).toBeNull();
    expect(filenameOf("attachment")).toBeNull();
  });
});
