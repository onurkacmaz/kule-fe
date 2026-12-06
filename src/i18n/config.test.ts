import { describe, expect, it } from "vitest";

import { hasLocaleChoice, isLocale, locales, negotiateLocale } from "./config";

// The interface is offered in English only for now (see `locales`).

describe("negotiateLocale", () => {
  it("picks English when it is among the browser's languages", () => {
    expect(negotiateLocale("de-DE,de;q=0.9,en;q=0.5")).toBe("en");
    expect(negotiateLocale("en-GB,en;q=0.9")).toBe("en");
  });

  it("does not offer Turkish, however strongly it is preferred", () => {
    expect(negotiateLocale("tr-TR,tr;q=0.9,en;q=0.8")).toBe("en");
    expect(negotiateLocale("en;q=0.2, tr;q=0.8")).toBe("en");
  });

  it("falls back to English", () => {
    expect(negotiateLocale("fr-FR,fr;q=0.9")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
    expect(negotiateLocale("")).toBe("en");
  });
});

describe("isLocale", () => {
  it("only accepts offered locales", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("tr")).toBe(false);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});

describe("hasLocaleChoice", () => {
  it("is off while one language is offered", () => {
    expect(locales).toEqual(["en"]);
    expect(hasLocaleChoice).toBe(false);
  });
});
