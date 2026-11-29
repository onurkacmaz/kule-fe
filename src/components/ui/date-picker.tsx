"use client";

import { format as formatDate } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** "2026-11-29" (or "2026-11-29T09:00") as a local date, or undefined when it is not one. */
function parseDay(value: string | undefined): Date | undefined {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

type FieldProps = {
  id?: string;
  className?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/**
 * The button both pickers open from, drawn like an input. Its width never
 * comes from its text ([contain:inline-size]): in a narrow column a long date
 * is cut short with an ellipsis instead of pushing the column, and the dialog
 * around it, wider than it is.
 */
function Trigger({
  id,
  className,
  disabled,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  empty,
  children,
  ...props
}: FieldProps & { empty: boolean; children: React.ReactNode } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      id={id}
      disabled={disabled}
      // A button cannot carry aria-invalid; the error is read out through aria-describedby and shown by data-invalid.
      data-invalid={invalid ? "" : undefined}
      aria-describedby={describedBy}
      className={cn(
        "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm transition-[border-color,box-shadow] [contain:inline-size] outline-none hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-invalid:border-destructive data-invalid:ring-destructive/20 data-[state=open]:border-ring dark:data-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    >
      <span className={cn("truncate tabular-nums", empty && "text-muted-foreground")}>{children}</span>
      <CalendarIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

/**
 * A date field: a button that reads like an input and opens the app's
 * calendar in a popover, instead of the browser's own date picker. Its value
 * is a "yyyy-MM-dd" string, as an `<input type="date">` would give.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder,
  clearable = false,
  ...field
}: FieldProps & {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  /** Offers a way back to no date, for optional filters. */
  clearable?: boolean;
}) {
  const t = useTranslations("common.datePicker");
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const selected = parseDay(value);
  const from = parseDay(min);
  const to = parseDay(max);
  const disabledDays = [...(from ? [{ before: from }] : []), ...(to ? [{ after: to }] : [])];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Trigger {...field} empty={!selected}>
          {selected
            ? format.dateTime(selected, { day: "numeric", month: "short", year: "numeric" })
            : (placeholder ?? t("placeholder"))}
        </Trigger>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? to ?? from}
          disabled={disabledDays}
          onSelect={(day) => {
            if (!day) return;
            onChange(formatDate(day, "yyyy-MM-dd"));
            setOpen(false);
          }}
          autoFocus
        />
        {clearable && selected ? (
          <div className="border-t p-1.5">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="w-full rounded-md px-2 py-1.5 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {t("clear")}
            </button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/**
 * A date and a time in one field, for "yyyy-MM-ddTHH:mm" values (what an
 * `<input type="datetime-local">` gives). The field reads "29 Nov 2026, 09:00";
 * its popover holds the calendar and, under it, the time.
 */
export function DateTimePicker({
  value,
  onChange,
  ...field
}: FieldProps & { value: string; onChange: (value: string) => void }) {
  const t = useTranslations("common.datePicker");
  const format = useFormatter();
  const [day = "", time = ""] = value.split("T");
  const selected = parseDay(day);
  const [hours, minutes] = time.split(":").map(Number);
  const shown =
    selected && Number.isFinite(hours) && Number.isFinite(minutes)
      ? new Date(selected.getFullYear(), selected.getMonth(), selected.getDate(), hours, minutes)
      : selected;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Trigger {...field} empty={!shown}>
          {shown
            ? format.dateTime(shown, {
                day: "numeric",
                month: "short",
                year: "numeric",
                ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
              })
            : t("placeholder")}
        </Trigger>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(next) => {
            if (next) onChange(`${formatDate(next, "yyyy-MM-dd")}T${time || "00:00"}`);
          }}
          autoFocus
        />
        <label className="flex items-center justify-between gap-3 border-t px-3 py-2.5 text-sm text-muted-foreground">
          {t("time")}
          <TimeInput
            value={time}
            disabled={!day}
            onChange={(event) => onChange(day ? `${day}T${event.target.value}` : "")}
            className="w-28"
          />
        </label>
      </PopoverContent>
    </Popover>
  );
}

/** A typed "HH:mm" field without the browser's clock popup, so it matches the other fields. */
export function TimeInput({ className, ...props }: Omit<React.ComponentProps<typeof Input>, "type">) {
  return (
    <Input
      type="time"
      className={cn("tabular-nums [&::-webkit-calendar-picker-indicator]:hidden", className)}
      {...props}
    />
  );
}
