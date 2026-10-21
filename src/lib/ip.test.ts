import { describe, expect, it } from "vitest";

import { isIpOrCidr } from "./ip";

describe("isIpOrCidr", () => {
  it.each(["203.0.113.7", "10.0.0.0/8", "0.0.0.0/0", "2001:db8::1", "2001:db8::/32", "::1"])("accepts %s", (value) => {
    expect(isIpOrCidr(value)).toBe(true);
  });

  it.each(["256.1.1.1", "10.0.0.0/33", "2001:db8::/129", "10.0.0.1/8/1", "example.com", "", "1.2.3", "10.0.0.0/x"])(
    "rejects %s",
    (value) => {
      expect(isIpOrCidr(value)).toBe(false);
    },
  );
});
