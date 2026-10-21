"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** "GMT+03:00" for a time zone, now. */
function offsetOf(timeZone: string): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(new Date())
      .find((candidate) => candidate.type === "timeZoneName");
    return part?.value === "GMT" ? "GMT+00:00" : (part?.value ?? "");
  } catch {
    return "";
  }
}

function zones(): string[] {
  const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return list.includes("UTC") ? list : ["UTC", ...list];
}

export function TimezonePicker({
  id,
  value,
  onChange,
  disabled,
  ...aria
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const t = useTranslations("settings.general.timezone");
  const [open, setOpen] = useState(false);
  const options = useMemo(() => zones().map((zone) => ({ zone, offset: offsetOf(zone) })), []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
          {...aria}
        >
          <span className="truncate">
            {value.replaceAll("_", " ")}
            <span className="ml-2 text-muted-foreground tabular-nums">{offsetOf(value)}</span>
          </span>
          <ChevronsUpDownIcon className="opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder={t("search")} />
          <CommandList>
            <CommandEmpty>{t("empty")}</CommandEmpty>
            {options.map(({ zone, offset }) => (
              <CommandItem
                key={zone}
                value={`${zone} ${zone.replaceAll("_", " ")} ${offset}`}
                onSelect={() => {
                  onChange(zone);
                  setOpen(false);
                }}
              >
                <CheckIcon className={cn("size-4", zone === value ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                <span className="flex-1 truncate">{zone.replaceAll("_", " ")}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{offset}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
