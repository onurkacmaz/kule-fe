import { describe, expect, it } from "vitest";

import { publicOrigin } from "./request-origin";

function request(headers: Record<string, string>) {
  return new Request("https://localhost:3000/status/acme/feed.xml", { headers });
}

describe("publicOrigin", () => {
  it("uses the forwarded host and protocol", () => {
    expect(publicOrigin(request({ "x-forwarded-host": "kule.watch", "x-forwarded-proto": "https" }))).toBe(
      "https://kule.watch",
    );
    expect(
      publicOrigin(request({ "x-forwarded-host": "a.example, b.example", "x-forwarded-proto": "http,https" })),
    ).toBe("http://a.example");
  });

  it("falls back to the Host header and the request's protocol", () => {
    expect(publicOrigin(request({ host: "status.example.com:8443" }))).toBe("https://status.example.com:8443");
  });

  it("ignores malformed hosts and protocols", () => {
    expect(publicOrigin(request({ "x-forwarded-host": "evil.example/path" }))).toBe("https://localhost:3000");
    expect(publicOrigin(request({ host: "kule.watch", "x-forwarded-proto": "javascript" }))).toBe("https://kule.watch");
  });
});
