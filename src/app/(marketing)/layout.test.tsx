import { afterEach, describe, expect, it, vi } from "vitest";

const { redirect, hasSession } = vi.hoisted(() => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
  hasSession: { value: false },
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/headers", () => ({ cookies: async () => ({ has: () => hasSession.value }) }));
vi.mock("@/lib/flags-server", () => ({ getFlags: async () => ({}) }));

import MarketingLayout from "./layout";

const render = () => MarketingLayout({ children: null, params: Promise.resolve({}) } as never);

describe("MarketingLayout", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    redirect.mockClear();
  });

  it("sends visitors of a self-hosted instance to the login page", async () => {
    vi.stubEnv("KULE_SELF_HOSTED", "true");
    hasSession.value = false;
    await expect(render()).rejects.toThrow("redirect:/login");
  });

  it("sends signed-in people of a self-hosted instance to the dashboard", async () => {
    vi.stubEnv("KULE_SELF_HOSTED", "true");
    hasSession.value = true;
    await expect(render()).rejects.toThrow("redirect:/dashboard");
  });

  it("renders the marketing site on the hosted service", async () => {
    vi.stubEnv("KULE_SELF_HOSTED", undefined);
    hasSession.value = false;
    await expect(render()).resolves.toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });
});
