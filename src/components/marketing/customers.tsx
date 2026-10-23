import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { SectionHeading } from "@/components/marketing/section-heading";
import { APP_NAME } from "@/lib/config";
import { CUSTOMERS } from "@/lib/customers";
import { cn } from "@/lib/utils";

/** The organizations in lib/customers.ts, each with how it uses the product. */
export async function Customers() {
  const t = await getTranslations("marketing.customers");

  if (CUSTOMERS.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="customers" className="border-b">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading
          id="customers"
          eyebrow={t("eyebrow")}
          title={t("title", { app: APP_NAME })}
          description={t("description", { app: APP_NAME })}
        />
        <ul className={cn("mx-auto grid w-full gap-4", CUSTOMERS.length > 1 ? "lg:grid-cols-2" : "max-w-3xl")}>
          {CUSTOMERS.map((customer) => (
            <li
              key={customer.key}
              className="grid content-start gap-5 rounded-2xl border bg-background p-6 shadow-xs sm:grid-cols-[auto_1fr] sm:gap-6 sm:p-8"
            >
              <Image
                src={customer.logo}
                alt=""
                width={48}
                height={48}
                className="size-12 rounded-xl ring-1 ring-border"
              />
              <div className="grid gap-4">
                <div className="grid gap-1">
                  <h3 className="text-lg font-semibold">{customer.name}</h3>
                  <p className="text-sm text-muted-foreground">{t(`items.${customer.key}.tagline`)}</p>
                </div>
                <p className="text-pretty text-muted-foreground">
                  {t(`items.${customer.key}.description`, { app: APP_NAME })}
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
                  {"statusPage" in customer ? (
                    <a
                      href={customer.statusPage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 underline-offset-4 hover:underline"
                    >
                      <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
                      {t("statusPage", { name: customer.name })}
                      <ArrowUpRightIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    </a>
                  ) : null}
                  <a
                    href={customer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {new URL(customer.url).hostname}
                    <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
