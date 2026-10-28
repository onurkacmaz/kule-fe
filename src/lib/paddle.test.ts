import { describe, expect, it } from "vitest";

import { isTransactionId, paddleEnvironment } from "./paddle";

describe("isTransactionId", () => {
  it("accepts Paddle transaction ids", () => {
    expect(isTransactionId("txn_01m62bqh1jjpm9306tafy266na")).toBe(true);
  });

  it.each(["", "txn_", "sub_01abc", "txn_1&next=evil", "TXN_1", undefined, ["txn_1"]])("rejects %s", (value) => {
    expect(isTransactionId(value)).toBe(false);
  });
});

describe("paddleEnvironment", () => {
  it("is sandbox only when asked", () => {
    expect(paddleEnvironment("sandbox")).toBe("sandbox");
    expect(paddleEnvironment(" Sandbox ")).toBe("sandbox");
    expect(paddleEnvironment("production")).toBe("production");
    expect(paddleEnvironment(undefined)).toBe("production");
  });
});
