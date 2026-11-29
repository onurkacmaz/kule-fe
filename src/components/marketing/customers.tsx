import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { FrameSection } from "@/components/marketing/frame";
import { APP_NAME } from "@/lib/config";
import { CUSTOMERS } from "@/lib/customers";

/** The organizations in lib/customers.ts, each with how it uses the product. */
export async function Customers() {
  const t = await getTranslations("marketing.customers");

  if (CUSTOMERS.length === 0) {
    return null;
  }

  return (
    <FrameSection aria-labelledby="customers">
      <h2 id="customers" className="px-5 pt-14 text-sm text-muted-foreground sm:px-10 sm:pt-20">
        {t("title", { app: APP_NAME })}
      </h2>
      <ul className="grid gap-px pt-6 pb-14 sm:pb-20">
        {CUSTOMERS.map((customer) => (
          <li
            key={customer.key}
            className="grid gap-6 px-5 sm:px-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-16"
          >
            <div className="flex items-center gap-4">
              <Image
                src={customer.logo}
                alt=""
                width={44}
                height={44}
                className="size-11 rounded-[11px] ring-1 ring-border"
              />
              <div className="grid">
                <h3 className="text-2xl font-semibold tracking-[-0.03em]">{customer.name}</h3>
                <p className="text-sm text-muted-foreground">{t(`items.${customer.key}.tagline`)}</p>
              </div>
            </div>
            <div className="grid gap-4">
              <p className="text-pretty text-muted-foreground">
                {t(`items.${customer.key}.description`, { app: APP_NAME })}
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
                {"statusPage" in customer ? (
                  <a
                    href={customer.statusPage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-muted-foreground"
                  >
                    {t("statusPage", { name: customer.name })}
                    <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                  </a>
                ) : null}
                <a
                  href={customer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {new URL(customer.url).hostname}
                  <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </FrameSection>
  );
}
