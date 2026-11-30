import { getTranslations } from "next-intl/server";

import { LOCALE_COOKIE, TIME_ZONE_COOKIE } from "@/i18n/config";
import { CHALLENGE_COOKIE, ORGANIZATION_COOKIE, SESSION_COOKIE } from "@/lib/config";
import { statusPageTokenCookie } from "@/lib/public-status";
import { SUBSCRIPTION_KEY } from "@/lib/push/subscribe";

/** next-themes keeps the chosen theme under this local storage key by default. */
const THEME_STORAGE_KEY = "theme";

/**
 * Every cookie and local storage entry the app sets, named from the constants
 * that set them, so the list cannot drift from the code.
 */
const ENTRIES = [
  { key: "session", name: SESSION_COOKIE, kind: "cookie" },
  { key: "challenge", name: CHALLENGE_COOKIE, kind: "cookie" },
  { key: "organization", name: ORGANIZATION_COOKIE, kind: "cookie" },
  { key: "locale", name: LOCALE_COOKIE, kind: "cookie" },
  { key: "timeZone", name: TIME_ZONE_COOKIE, kind: "cookie" },
  { key: "statusPage", name: statusPageTokenCookie("*"), kind: "cookie" },
  { key: "theme", name: THEME_STORAGE_KEY, kind: "storage" },
  { key: "push", name: SUBSCRIPTION_KEY, kind: "storage" },
] as const;

/**
 * The cookie policy's list: name and kind, purpose, duration. A table from sm
 * up; on a phone each row stacks (name and duration on top, purpose below), so
 * no name is broken across lines. The ARIA roles keep it a table to screen
 * readers whichever way it is laid out.
 */
export async function CookieTable() {
  const t = await getTranslations("legal.cookies.table");

  return (
    <section aria-labelledby="cookies-table" className="grid gap-4">
      <h2 id="cookies-table" className="text-xl font-semibold tracking-tight">
        {t("title")}
      </h2>
      <div className="rounded-xl border bg-card">
        <table role="table" aria-labelledby="cookies-table" className="block w-full text-left text-sm sm:table">
          <thead role="rowgroup" className="hidden border-b text-muted-foreground sm:table-header-group">
            <tr role="row">
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">
                {t("name")}
              </th>
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium">
                {t("purpose")}
              </th>
              <th role="columnheader" scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {t("duration")}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block divide-y sm:table-row-group">
            {ENTRIES.map((entry) => (
              <tr
                key={entry.key}
                role="row"
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 px-4 py-3 sm:table-row sm:p-0 sm:align-top"
              >
                <th role="rowheader" scope="row" className="col-start-1 row-start-1 font-normal sm:px-4 sm:py-3">
                  <code className="font-mono text-[0.8125rem] break-words">{entry.name}</code>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {entry.kind === "cookie" ? t("cookie") : t("storage")}
                  </span>
                </th>
                <td role="cell" className="col-span-2 row-start-2 text-pretty sm:px-4 sm:py-3">
                  {t(`rows.${entry.key}.purpose`)}
                </td>
                <td
                  role="cell"
                  className="col-start-2 row-start-1 text-right text-muted-foreground sm:px-4 sm:py-3 sm:text-left sm:whitespace-nowrap"
                >
                  {t(`rows.${entry.key}.duration`)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
