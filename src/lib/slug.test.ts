import { describe, expect, it } from "vitest";

import { SLUG_PATTERN, slugify } from "./slug";

describe("slugify", () => {
  it("makes a lowercase hyphenated slug", () => {
    expect(slugify("Acme Status Page")).toBe("acme-status-page");
  });

  it("transliterates Turkish letters", () => {
    expect(slugify("Şirket Durumu İçin Güncel Ölçüm")).toBe("sirket-durumu-icin-guncel-olcum");
  });

  it("strips accents and punctuation and trims hyphens", () => {
    expect(slugify("  Café — API (v2)!  ")).toBe("cafe-api-v2");
  });

  it("never ends with a hyphen after cutting to length", () => {
    const slug = slugify("a".repeat(59) + " b", 60);
    expect(slug).toBe("a".repeat(59));
    expect(SLUG_PATTERN.test(slug)).toBe(true);
  });

  it("produces slugs the API accepts", () => {
    for (const title of ["Acme", "Ödeme servisleri", "API #2", "x--y"]) {
      expect(SLUG_PATTERN.test(slugify(title))).toBe(true);
    }
  });
});
