import { describe, expect, it, vi } from "vitest";

import { checkoutSuccessUrl, initializePaddle, onPaddleEvent, type PaddleJs } from "./paddle-js";

function fakePaddle(): PaddleJs & { Initialize: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> } {
  const set = vi.fn();
  const paddle = {
    Initialized: false,
    Environment: { set },
    set,
    Checkout: { open: vi.fn() },
    Initialize: vi.fn(() => {
      paddle.Initialized = true;
    }),
  };
  return paddle;
}

describe("initializePaddle", () => {
  it("initializes once, in the sandbox when asked", () => {
    const paddle = fakePaddle();

    expect(initializePaddle(paddle, { token: "test_1", environment: "sandbox", successUrl: "https://x/ok" })).toBe(
      true,
    );
    expect(initializePaddle(paddle, { token: "test_1", environment: "sandbox" })).toBe(false);

    expect(paddle.set).toHaveBeenCalledWith("sandbox");
    expect(paddle.Initialize).toHaveBeenCalledTimes(1);
    expect(paddle.Initialize.mock.calls[0][0]).toMatchObject({
      token: "test_1",
      checkout: { settings: { successUrl: "https://x/ok" } },
    });
  });

  it("stays live and hands events to the current listener", () => {
    const paddle = fakePaddle();
    const first = vi.fn();
    const second = vi.fn();

    initializePaddle(paddle, { token: "live_1", environment: "production" });
    const callback = paddle.Initialize.mock.calls[0][0].eventCallback;

    onPaddleEvent(first);
    callback({ name: "checkout.loaded" });
    onPaddleEvent(second);
    callback({ name: "checkout.closed" });
    onPaddleEvent(null);
    callback({ name: "checkout.closed" });

    expect(paddle.set).not.toHaveBeenCalled();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledWith({ name: "checkout.closed" });
  });
});

describe("checkoutSuccessUrl", () => {
  it("returns to the success page with the transaction", () => {
    expect(checkoutSuccessUrl("txn_1", "https://kule.watch")).toBe(
      "https://kule.watch/subscriptions/success?session_id=txn_1",
    );
  });
});
