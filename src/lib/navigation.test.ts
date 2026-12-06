import { describe, expect, it } from "vitest";

import { safeNext } from "./navigation";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/monitors/1?tab=checks")).toBe("/monitors/1?tab=checks");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    // URL parsing drops tabs and newlines, so these become //evil.example.
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "/%09/evil.example".replace("%09", "\t"),
    "monitors",
    "",
    null,
    undefined,
  ])(
    "falls back for %s",
    (value) => {
      expect(safeNext(value)).toBe("/dashboard");
    },
  );
});
