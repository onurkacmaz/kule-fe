import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import { findProductPage, PRODUCT_PAGES, productHref, productHrefFor, relatedProductPages } from "./product-pages";

describe("product pages", () => {
  it("give every page its own slug and its own copy", () => {
    expect(new Set(PRODUCT_PAGES.map((page) => page.slug)).size).toBe(PRODUCT_PAGES.length);
    for (const page of PRODUCT_PAGES) {
      expect(en.marketing.productPages[page.key].title).toBeTruthy();
      expect(en.marketing.nav.menu.items[page.key].title).toBeTruthy();
    }
  });

  it("find a page by its slug and link back to it", () => {
    for (const page of PRODUCT_PAGES) {
      expect(findProductPage(page.slug)).toBe(page);
      expect(productHrefFor(page.key)).toBe(productHref(page));
    }
    expect(findProductPage("monitoring")).toBeUndefined();
  });

  it("relate a page to the rest of its group first, never to itself", () => {
    const http = findProductPage("http-checks")!;
    const related = relatedProductPages(http);

    expect(related.map((page) => page.key)).toEqual(["keyword", "heartbeat", "alerts"]);
    expect(related).not.toContain(http);
  });
});
