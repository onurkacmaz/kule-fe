/**
 * The product pages under /features, one per thing Kule does. The header's
 * Product menu, the page route and its static params all read this list, so a
 * menu link always has a page behind it.
 */
export const PRODUCT_PAGES = [
  { key: "http", slug: "http-checks", group: "monitor", plan: "all" },
  { key: "keyword", slug: "keyword-checks", group: "monitor", plan: "all" },
  { key: "heartbeat", slug: "heartbeat-monitoring", group: "monitor", plan: "pro" },
  { key: "alerts", slug: "alerts", group: "respond", plan: "all" },
  { key: "incidents", slug: "incidents", group: "respond", plan: "all" },
  { key: "statusPages", slug: "status-pages", group: "respond", plan: "all" },
] as const;

export type ProductPage = (typeof PRODUCT_PAGES)[number];
export type ProductPageKey = ProductPage["key"];

export function productHref(page: Pick<ProductPage, "slug">): string {
  return `/features/${page.slug}`;
}

/** The page of a product key; the key type guarantees there is one. */
export function productHrefFor(key: ProductPageKey): string {
  return productHref(PRODUCT_PAGES.find((page) => page.key === key) ?? PRODUCT_PAGES[0]);
}

export function findProductPage(slug: string): ProductPage | undefined {
  return PRODUCT_PAGES.find((page) => page.slug === slug);
}

/** The pages shown under a product page as related: the rest of its group first, then the other group. */
export function relatedProductPages(page: ProductPage, count = 3): ProductPage[] {
  const others = PRODUCT_PAGES.filter((other) => other.key !== page.key);
  return [
    ...others.filter((other) => other.group === page.group),
    ...others.filter((other) => other.group !== page.group),
  ].slice(0, count);
}
