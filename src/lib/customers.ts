export type Customer = {
  /** Its copy lives under marketing.customers.items.<key> in every messages file. */
  key: string;
  name: string;
  url: string;
  /** A square logo under public/customers. */
  logo: string;
  /** Its public status page on Kule, when it has one. */
  statusPage?: string;
};

/**
 * Organizations that run on Kule and agreed to be named on the landing page.
 * To add one, put its logo in public/customers, list it here and write its copy
 * in every messages file. The section disappears while the list is empty.
 */
const LISTED = [
  {
    key: "togul",
    name: "Togul",
    url: "https://togul.io",
    logo: "/customers/togul.svg",
    statusPage: "https://kule.watch/status/togulio",
  },
] as const satisfies readonly Customer[];

/** Typed as a list rather than a tuple, so it may also be empty. */
export const CUSTOMERS: readonly (typeof LISTED)[number][] = LISTED;
