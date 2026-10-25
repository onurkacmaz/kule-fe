import { describe, expect, it } from "vitest";

import { planRequestHref } from "./plan-request";

describe("planRequestHref", () => {
  it("builds a mailto link with the subject and body encoded", () => {
    expect(
      planRequestHref({ subject: "Pro for Acme & Co", body: "Organization ID: 01\nThanks" }, "hi@kule.watch"),
    ).toBe("mailto:hi@kule.watch?subject=Pro%20for%20Acme%20%26%20Co&body=Organization%20ID%3A%2001%0AThanks");
  });

  it("offers no link without a contact address", () => {
    expect(planRequestHref({ subject: "Pro", body: "" }, "")).toBeNull();
  });
});
