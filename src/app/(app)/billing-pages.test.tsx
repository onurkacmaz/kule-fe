import { afterEach, describe, expect, it, vi } from "vitest";

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));

vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/lib/legal", () => ({ getLegalDetails: async () => ({ email: "billing@example.com" }) }));

import PlansPage from "./plans/page";
import BillingSettingsPage from "./settings/billing/page";

describe("billing pages on a self-hosted instance", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("do not exist", async () => {
    vi.stubEnv("KULE_SELF_HOSTED", "true");
    await expect(PlansPage()).rejects.toThrow("not-found");
    expect(() => BillingSettingsPage()).toThrow("not-found");
  });

  it("render on the hosted service", async () => {
    vi.stubEnv("KULE_SELF_HOSTED", undefined);
    await expect(PlansPage()).resolves.toBeTruthy();
    expect(BillingSettingsPage()).toBeTruthy();
  });
});
