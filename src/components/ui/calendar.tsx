"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useLocale } from "next-intl";
import { DayPicker } from "react-day-picker";
import { enUS, tr } from "react-day-picker/locale";

import { cn } from "@/lib/utils";

const DAY_PICKER_LOCALES: Record<string, typeof enUS> = { en: enUS, tr };

const navButton =
  "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

/**
 * A month grid drawn in the app's language instead of the browser's: the
 * caption and arrows on one line, quiet weekday initials, square day cells.
 * Day names, month names and the first day of the week follow the app locale.
 */
export function Calendar({ className, classNames, ...props }: React.ComponentProps<typeof DayPicker>) {
  const locale = useLocale();

  return (
    <DayPicker
      locale={DAY_PICKER_LOCALES[locale] ?? enUS}
      showOutsideDays
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col",
        month: "grid gap-2",
        month_caption: "flex h-8 items-center pl-2 pr-20",
        caption_label: "text-sm font-medium",
        nav: "absolute top-0 right-0 flex items-center gap-0.5",
        button_previous: navButton,
        button_next: navButton,
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "flex h-8 w-9 items-center justify-center text-xs font-normal text-muted-foreground",
        week: "mt-0.5 flex",
        day: "size-9 p-0 text-center text-sm",
        day_button:
          "inline-flex size-9 items-center justify-center rounded-md tabular-nums transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
        today: "font-semibold",
        selected:
          "[&>button]:bg-primary [&>button]:font-medium [&>button]:text-primary-foreground [&>button]:hover:bg-primary",
        outside: "text-muted-foreground/50",
        disabled: "text-muted-foreground/40 [&>button]:pointer-events-none",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
          ) : (
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          ),
      }}
      {...props}
    />
  );
}
