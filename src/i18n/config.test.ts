import { describe, expect, it } from "vitest";

import { isLocale, negotiateLocale } from "./config";

describe("negotiateLocale", () => {
  it("picks the preferred supported language", () => {
    expect(negotiateLocale("tr-TR,tr;q=0.9,en;q=0.8")).toBe("tr");
    expect(negotiateLocale("de-DE,de;q=0.9,en;q=0.5,tr;q=0.4")).toBe("en");
  });

  it("respects quality values over order", () => {
    expect(negotiateLocale("en;q=0.2, tr;q=0.8")).toBe("tr");
  });

  it("falls back to English", () => {
    expect(negotiateLocale("fr-FR,fr;q=0.9")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
    expect(negotiateLocale("")).toBe("en");
  });
});

describe("isLocale", () => {
  it("only accepts supported locales", () => {
    expect(isLocale("tr")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
