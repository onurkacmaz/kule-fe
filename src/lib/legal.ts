import "server-only";

import { connection } from "next/server";

import { APP_NAME } from "@/lib/config";

/**
 * Who runs the service, shown on the legal and contact pages: the details
 * Türkiye's e-commerce rules ask a site to list under "Contact". A detail left
 * empty is left out of the pages.
 */
export type LegalDetails = {
  company: string;
  mersis: string;
  taxId: string;
  address: string;
  phone: string;
  email: string;
  kep: string;
  chamber: string;
};

/**
 * The details from the server's environment (web.env in production), read on
 * each request: a change needs a restart, not a rebuild. Waiting for the
 * request keeps any page that shows them from being prerendered at build time.
 */
export async function getLegalDetails(): Promise<LegalDetails> {
  await connection();
  return legalDetailsFrom(process.env);
}

/** The details in an environment, trimmed; the legal name falls back to the product name. */
export function legalDetailsFrom(env: Record<string, string | undefined>): LegalDetails {
  const read = (name: string) => env[name]?.trim() ?? "";

  return {
    company: read("LEGAL_COMPANY") || APP_NAME,
    mersis: read("LEGAL_MERSIS"),
    taxId: read("LEGAL_TAX_ID"),
    address: read("LEGAL_ADDRESS"),
    phone: read("LEGAL_PHONE"),
    email: read("CONTACT_EMAIL"),
    kep: read("LEGAL_KEP"),
    chamber: read("LEGAL_CHAMBER"),
  };
}
