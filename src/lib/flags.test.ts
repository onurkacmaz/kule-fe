import { describe, expect, it, vi } from "vitest";

import { evaluateFlags, flagValue } from "./flags";

describe("flagValue", () => {
  it("uses the served value when the flag is on and of the same type", () => {
    expect(flagValue({ enabled: true, value: true }, false)).toBe(true);
    expect(flagValue({ enabled: true, value: "dark" }, "light")).toBe("dark");
    expect(flagValue({ enabled: true, value: 50 }, 10)).toBe(50);
  });

  it("keeps the fallback when the flag is off, missing or of another type", () => {
    expect(flagValue({ enabled: false, value: true }, false)).toBe(false);
    expect(flagValue(null, false)).toBe(false);
    expect(flagValue({ enabled: true, value: "yes" }, false)).toBe(false);
    expect(flagValue({ enabled: true, value: null }, 10)).toBe(10);
  });
});

describe("evaluateFlags", () => {
  const defaults = { "new-dashboard": false, "max-items": 10 };

  it("evaluates every flag with the context", async () => {
    const evaluate = vi.fn(async (key: string) => ({ enabled: true, value: key === "new-dashboard" ? true : 25 }));

    const flags = await evaluateFlags({ evaluate } as never, defaults, { user_id: "u1" });

    expect(flags).toEqual({ "new-dashboard": true, "max-items": 25 });
    expect(evaluate).toHaveBeenCalledWith("new-dashboard", { user_id: "u1" });
    expect(evaluate).toHaveBeenCalledWith("max-items", { user_id: "u1" });
  });

  it("keeps the default of a flag that fails, and the others still apply", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const evaluate = vi.fn(async (key: string) => {
      if (key === "max-items") {
        throw new Error("timeout");
      }
      return { enabled: true, value: true };
    });

    const flags = await evaluateFlags({ evaluate } as never, defaults, {});

    expect(flags).toEqual({ "new-dashboard": true, "max-items": 10 });
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it("uses the defaults without a client", async () => {
    await expect(evaluateFlags(null, defaults, {})).resolves.toEqual(defaults);
  });
});
