import { describe, expect, it } from "vitest";

import { statusPageWidgetSnippet } from "@/lib/status-page-widget";

describe("statusPageWidgetSnippet", () => {
  it("builds the one-line async embed snippet", () => {
    expect(statusPageWidgetSnippet("https://kule.watch", "acme")).toBe(
      '<script async src="https://kule.watch/widget.js" data-page="acme"></script>',
    );
  });

  it("removes trailing slashes from the origin", () => {
    expect(statusPageWidgetSnippet("https://kule.watch/", "acme")).toContain('src="https://kule.watch/widget.js"');
  });

  it("escapes html attribute values", () => {
    const snippet = statusPageWidgetSnippet("https://kule.watch/?a=1&b=2", 'acme"><img src=x>');

    expect(snippet).toContain('data-page="acme&quot;&gt;&lt;img src=x&gt;"');
    expect(snippet).toContain("a=1&amp;b=2");
    expect(snippet).not.toContain("<img");
  });
});
