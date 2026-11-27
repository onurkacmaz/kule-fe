// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const source = readFileSync(resolve(process.cwd(), "public/widget.js"), "utf8");
let script: HTMLScriptElement;

function respond(payload: unknown, ok = true) {
  return { ok, json: vi.fn().mockResolvedValue(payload) };
}

function runWidget(): Promise<void> {
  return window.eval(source) as Promise<void>;
}

beforeEach(() => {
  document.body.innerHTML = "";
  script = document.createElement("script");
  script.src = "https://kule.watch/widget.js";
  script.dataset.page = "acme";
  document.body.append(script);
  Object.defineProperty(document, "currentScript", { configurable: true, get: () => script });
});

afterEach(() => {
  Reflect.deleteProperty(document, "currentScript");
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("public status widget", () => {
  it("inserts an operational status link after the script without cookies", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        respond({ status: "operational", name: "Acme Status", url: "https://status.example.com", updated_at: "now" }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(runWidget()).resolves.toBeUndefined();

    const container = script.nextElementSibling;
    const link = container?.querySelector("a");
    expect(container?.tagName).toBe("SPAN");
    expect(container?.textContent).toContain("Acme Status");
    expect(container?.textContent).toContain("All systems operational");
    expect(link).toHaveAttribute("href", "https://status.example.com/");
    expect(link?.style.color).toBe("inherit");
    expect(fetchMock).toHaveBeenCalledWith("https://kule.watch/api/backend/public/status-pages/acme/widget", {
      credentials: "omit",
    });
    expect(document.querySelector("style")).toBeNull();
  });

  it("links to the validated absolute address, resolving a relative url against the script origin", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          respond({ status: "operational", name: "Acme Status", url: "/status/acme", updated_at: "now" }),
        ),
    );

    await runWidget();

    // Never the raw value: a relative href would point at the host site that embeds the widget.
    expect(script.nextElementSibling?.querySelector("a")).toHaveAttribute("href", "https://kule.watch/status/acme");
  });

  it("shows a partial outage and renders the page name as text", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          respond({ status: "partial_outage", name: "Acme <img src=x>", url: "https://status.example.com" }),
        ),
    );

    await runWidget();

    expect(script.nextElementSibling?.textContent).toContain("Partial outage");
    expect(script.nextElementSibling?.textContent).toContain("Acme <img src=x>");
    expect(script.nextElementSibling?.querySelector("img")).toBeNull();
  });

  it("shows nothing and never throws when fetch fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    await expect(runWidget()).resolves.toBeUndefined();
    expect(script.nextElementSibling).toBeNull();
  });

  it("shows nothing for an unsuccessful response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond({}, false)));

    await expect(runWidget()).resolves.toBeUndefined();
    expect(script.nextElementSibling).toBeNull();
  });

  it("never throws without a script element", () => {
    Object.defineProperty(document, "currentScript", { configurable: true, get: () => null });

    expect(() => window.eval(source)).not.toThrow();
  });

  it("stays under 2 KB", () => {
    expect(Buffer.byteLength(source)).toBeLessThan(2048);
  });
});
