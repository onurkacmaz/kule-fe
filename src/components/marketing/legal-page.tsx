import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { APP_NAME } from "@/lib/config";
import { getLegalDetails } from "@/lib/legal";

export type LegalDocument = "terms" | "privacy" | "refunds" | "kvkk" | "cookies";

type Sections = Record<string, { title: string; paragraphs?: Record<string, string>; items?: Record<string, string> }>;

/**
 * A legal document from the `legal.<document>` messages, in the order of the
 * messages file: each section's paragraphs, then its items as a list. Both are
 * plain text, without placeholders. `children` come after the sections, before
 * the operator's details.
 */
export async function LegalPage({ document, children }: { document: LegalDocument; children?: ReactNode }) {
  const t = await getTranslations("legal");
  const sections = (await getMessages()).legal[document].sections as Sections;
  const { company } = await getLegalDetails();

  return (
    <>
      <section className="border-b">
        <div className="mx-auto grid max-w-3xl gap-3 px-4 py-14 sm:px-6 sm:py-16">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">{t(`${document}.title`)}</h1>
          <p className="text-sm text-muted-foreground">{t("updated", { date: t(`${document}.updatedDate`) })}</p>
        </div>
      </section>

      <article className="mx-auto grid max-w-3xl gap-10 px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-base text-pretty text-muted-foreground">{t(`${document}.intro`, { company })}</p>
        {Object.entries(sections).map(([key, section]) => (
          <section key={key} aria-labelledby={`${document}-${key}`} className="grid gap-3">
            <h2 id={`${document}-${key}`} className="text-xl font-semibold tracking-tight">
              {section.title}
            </h2>
            {Object.entries(section.paragraphs ?? {}).map(([paragraph, text]) => (
              <p key={paragraph} className="text-sm leading-relaxed text-pretty sm:text-base">
                {text}
              </p>
            ))}
            {section.items ? (
              <ul className="grid list-disc gap-2 pl-5 text-sm leading-relaxed text-pretty marker:text-muted-foreground sm:text-base">
                {Object.entries(section.items).map(([item, text]) => (
                  <li key={item}>{text}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        {children}
        <ContactDetails />
      </article>
    </>
  );
}

/**
 * The operator's details, as far as the server's environment sets them: the
 * ones Türkiye's e-commerce regulation (2022, art. 5) asks for under "Contact".
 */
export async function ContactDetails() {
  const t = await getTranslations("legal.contact");
  const legal = await getLegalDetails();

  const rows: { label: string; value: ReactNode }[] = [
    { label: t("company"), value: legal.company },
    legal.company !== APP_NAME ? { label: t("brand"), value: APP_NAME } : null,
    legal.mersis ? { label: t("mersis"), value: legal.mersis } : null,
    legal.taxId ? { label: t("taxId"), value: legal.taxId } : null,
    legal.address ? { label: t("address"), value: legal.address } : null,
    legal.phone
      ? {
          label: t("phone"),
          value: <ContactLink href={`tel:${legal.phone.replace(/[^\d+]/g, "")}`}>{legal.phone}</ContactLink>,
        }
      : null,
    legal.email
      ? { label: t("email"), value: <ContactLink href={`mailto:${legal.email}`}>{legal.email}</ContactLink> }
      : null,
    legal.kep ? { label: t("kep"), value: legal.kep } : null,
    legal.chamber ? { label: t("chamber"), value: legal.chamber } : null,
  ].filter((row) => row !== null);

  return (
    <section aria-labelledby="legal-contact" className="grid gap-3 rounded-xl border bg-card p-6">
      <h2 id="legal-contact" className="text-lg font-semibold tracking-tight">
        {t("detailsTitle")}
      </h2>
      <dl className="grid gap-4 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-8 sm:gap-y-3">
        {/* Each pair stacks tight on a phone; from sm up both sit on the list's two columns. */}
        {rows.map((row) => (
          <div key={row.label} className="grid gap-0.5 sm:contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="break-words whitespace-pre-line">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ContactLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-4 hover:text-foreground">
      {children}
    </a>
  );
}
