import { afterEach, describe, expect, it, vi } from "vitest";

import { appOrigin, customDomainOf, normalizeHost, publicHref } from "./custom-domain";

describe("appOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is the first of the app's hosts, over https", () => {
    vi.stubEnv("APP_HOSTS", " Kule.watch:443, www.kule.watch");

    expect(appOrigin()).toBe("https://kule.watch");
  });

  it("is null without APP_HOSTS", () => {
    vi.stubEnv("APP_HOSTS", "");

    expect(appOrigin()).toBeNull();
  });
});

describe("customDomainOf", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("treats every host as the app's without APP_HOSTS", () => {
    vi.stubEnv("APP_HOSTS", "");

    expect(customDomainOf("status.acme.com")).toBeNull();
  });

  it("recognizes the app's own hosts", () => {
    vi.stubEnv("APP_HOSTS", "kule.watch, www.kule.watch");

    expect(customDomainOf("kule.watch")).toBeNull();
    expect(customDomainOf("WWW.Kule.watch:443")).toBeNull();
    expect(customDomainOf("localhost:3000")).toBeNull();
    expect(customDomainOf(null)).toBeNull();
  });

  it("returns other hosts normalized", () => {
    vi.stubEnv("APP_HOSTS", "kule.watch");

    expect(customDomainOf("Status.Acme.com.")).toBe("status.acme.com");
    expect(customDomainOf("status.acme.com:8443")).toBe("status.acme.com");
  });
});

describe("normalizeHost", () => {
  it("drops the port and the trailing dot", () => {
    expect(normalizeHost(" Example.COM.:80 ")).toBe("example.com");
    expect(normalizeHost("example.com.")).toBe("example.com");
  });
});

describe("publicHref", () => {
  const domain = {
    domain: "status.acme.com",
    error: null,
    dns_records: [],
    checked_at: null,
    verified_at: null,
  };

  it("opens the custom domain once it is active", () => {
    expect(publicHref({ slug: "acme", custom_domain: { ...domain, status: "active" } })).toBe(
      "https://status.acme.com",
    );
  });

  it("opens the page's own address otherwise", () => {
    expect(publicHref({ slug: "acme", custom_domain: null })).toBe("/status/acme");
    expect(publicHref({ slug: "acme", custom_domain: { ...domain, status: "pending" } })).toBe("/status/acme");
  });
});
