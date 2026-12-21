import { describe, expect, it } from "vitest";

import { safeNext } from "./navigation";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/monitors/1?tab=checks")).toBe("/monitors/1?tab=checks");
  });

  it("keeps an encoded tab, which stays a path on this site", () => {
    // Only a raw tab is dropped by the URL parser; %09 is a path segment here.
    expect(safeNext("/%09/evil.example")).toBe("/%09/evil.example");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    // URL parsing drops tabs and newlines, so these become //evil.example.
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "monitors",
    "",
    null,
    undefined,
  ])("falls back for %s", (value) => {
    expect(safeNext(value)).toBe("/dashboard");
  });
});
