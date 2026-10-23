import { getMessages, getTranslations } from "next-intl/server";

import { LEGAL } from "@/lib/config";

export type LegalDocument = "terms" | "privacy" | "refunds";

type Sections = Record<string, { title: string; paragraphs: Record<string, string> }>;

/**
 * A legal document from the `legal.<document>` messages, in the order of the
 * messages file. Section paragraphs are plain text, without placeholders.
 */
export async function LegalPage({ document }: { document: LegalDocument }) {
  const t = await getTranslations("legal");
  const sections = (await getMessages()).legal[document].sections as Sections;

  return (
    <>
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-3xl gap-3 px-4 py-14 sm:px-6 sm:py-16">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">{t(`${document}.title`)}</h1>
          <p className="text-sm text-muted-foreground">{t("updated", { date: t("updatedDate") })}</p>
        </div>
      </section>

      <article className="mx-auto grid max-w-3xl gap-10 px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-base text-pretty text-muted-foreground">
          {t(`${document}.intro`, { company: LEGAL.company })}
        </p>
        {Object.entries(sections).map(([key, section]) => (
          <section key={key} aria-labelledby={`${document}-${key}`} className="grid gap-3">
            <h2 id={`${document}-${key}`} className="text-xl font-semibold tracking-tight">
              {section.title}
            </h2>
            {Object.entries(section.paragraphs).map(([paragraph, text]) => (
              <p key={paragraph} className="text-sm leading-relaxed text-pretty sm:text-base">
                {text}
              </p>
            ))}
          </section>
        ))}
        <ContactDetails />
      </article>
    </>
  );
}

/** The operator's legal name, address and e-mail, as far as they are configured. */
export async function ContactDetails() {
  const t = await getTranslations("legal.contact");

  return (
    <section aria-labelledby="legal-contact" className="grid gap-3 rounded-xl border bg-card p-6">
      <h2 id="legal-contact" className="text-lg font-semibold tracking-tight">
        {t("detailsTitle")}
      </h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-8">
        <dt className="text-muted-foreground">{t("company")}</dt>
        <dd>{LEGAL.company}</dd>
        {LEGAL.address ? (
          <>
            <dt className="text-muted-foreground">{t("address")}</dt>
            <dd className="whitespace-pre-line">{LEGAL.address}</dd>
          </>
        ) : null}
        {LEGAL.email ? (
          <>
            <dt className="text-muted-foreground">{t("email")}</dt>
            <dd>
              <a href={`mailto:${LEGAL.email}`} className="underline underline-offset-4 hover:text-foreground">
                {LEGAL.email}
              </a>
            </dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}
