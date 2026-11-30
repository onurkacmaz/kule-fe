import { describe, expect, it, vi } from "vitest";

import { APP_NAME } from "./config";
import { legalDetailsFrom } from "./legal";

// The real module throws outside a React server environment.
vi.mock("server-only", () => ({}));

describe("legalDetailsFrom", () => {
  it("reads every detail, trimmed", () => {
    expect(
      legalDetailsFrom({
        LEGAL_COMPANY: " Kule Yazılım A.Ş. ",
        LEGAL_MERSIS: "0123456789000015",
        LEGAL_TAX_ID: "1234567890",
        LEGAL_ADDRESS: "Örnek Mah. 1\nİstanbul",
        LEGAL_PHONE: "+90 212 000 00 00",
        CONTACT_EMAIL: "hello@kule.watch ",
        LEGAL_KEP: "kule@hs01.kep.tr",
        LEGAL_CHAMBER: "İstanbul Ticaret Odası",
      }),
    ).toEqual({
      company: "Kule Yazılım A.Ş.",
      mersis: "0123456789000015",
      taxId: "1234567890",
      address: "Örnek Mah. 1\nİstanbul",
      phone: "+90 212 000 00 00",
      email: "hello@kule.watch",
      kep: "kule@hs01.kep.tr",
      chamber: "İstanbul Ticaret Odası",
    });
  });

  it("names the product as the operator and leaves the rest empty when nothing is set", () => {
    expect(legalDetailsFrom({ LEGAL_COMPANY: "  " })).toEqual({
      company: APP_NAME,
      mersis: "",
      taxId: "",
      address: "",
      phone: "",
      email: "",
      kep: "",
      chamber: "",
    });
  });

  it("ignores the old build-time names", () => {
    expect(legalDetailsFrom({ NEXT_PUBLIC_LEGAL_COMPANY: "Old", NEXT_PUBLIC_CONTACT_EMAIL: "old@x.y" })).toMatchObject({
      company: APP_NAME,
      email: "",
    });
  });
});
