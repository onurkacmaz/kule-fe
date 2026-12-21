import { afterEach, describe, expect, it, vi } from "vitest";

import { isSelfHosted } from "./self-hosted";

describe("isSelfHosted", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is on only when KULE_SELF_HOSTED is exactly true", () => {
    vi.stubEnv("KULE_SELF_HOSTED", "true");
    expect(isSelfHosted()).toBe(true);

    for (const value of ["", "false", "1", "TRUE"]) {
      vi.stubEnv("KULE_SELF_HOSTED", value);
      expect(isSelfHosted()).toBe(false);
    }
  });

  it("is off when KULE_SELF_HOSTED is unset", () => {
    vi.stubEnv("KULE_SELF_HOSTED", undefined);
    expect(isSelfHosted()).toBe(false);
  });
});
