import { describe, expect, it } from "vitest";

import { splitList } from "@/lib/lists";

describe("splitList", () => {
  it("splits on lines and commas", () => {
    expect(splitList("ops@example.com\n cto@example.com, dev@example.com")).toEqual([
      "ops@example.com",
      "cto@example.com",
      "dev@example.com",
    ]);
  });

  it("drops empty entries", () => {
    expect(splitList("\n , \n")).toEqual([]);
  });
});
