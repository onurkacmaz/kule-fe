import type { LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const COLUMNS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
} as const;

/**
 * A choice of one option drawn as a block of cells, like the stats strips: one
 * border around the block, 1px rules between cells. The last row is topped up
 * with empty cells so the rule color never shows through as a grey slab.
 *
 * Every cell block clips its background to the padding box (bg-clip-padding):
 * the rule color is translucent in the dark theme, and painted under the outer
 * border as well it would make that border twice as bright as the inner rules.
 */
export function OptionGrid({
  label,
  columns = 2,
  className,
  children,
}: {
  label: string;
  columns?: keyof typeof COLUMNS;
  className?: string;
  children: React.ReactNode;
}) {
  const count = React.Children.toArray(children).length;
  const fillTwo = (2 - (count % 2)) % 2;
  const fillThree = (3 - (count % 3)) % 3;
  const fillers = columns === 3 ? Math.max(fillTwo, fillThree) : fillTwo;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "grid gap-px overflow-hidden rounded-lg border bg-border bg-clip-padding",
        COLUMNS[columns],
        className,
      )}
    >
      {children}
      {Array.from({ length: fillers }, (_, index) => (
        // One column below sm needs no filler; each breakpoint shows only the fillers its row count needs.
        <div
          key={`filler-${index}`}
          aria-hidden="true"
          className={cn(
            "hidden bg-background",
            index < fillTwo && "sm:block",
            columns === 3 && (index < fillThree ? "lg:block" : "lg:hidden"),
          )}
        />
      ))}
    </div>
  );
}

/** One cell of an OptionGrid: icon, title, an optional line under it, and a radio mark. */
export function OptionCell({
  selected,
  disabled,
  onSelect,
  icon: Icon,
  title,
  description,
  note,
}: {
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon: LucideIcon;
  title: string;
  description?: string;
  /** A short word beside the title, e.g. the plan an option needs. */
  note?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        // Solid fills only: a translucent one would let the rule color behind the cell show through.
        "flex gap-3 bg-background text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset disabled:cursor-not-allowed disabled:*:opacity-50",
        description ? "items-start p-4" : "items-center px-4 py-3",
        selected ? "bg-accent" : "hover:bg-[color-mix(in_oklab,var(--accent)_50%,var(--background))]",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0",
          description && "mt-0.5",
          selected ? "text-foreground" : "text-muted-foreground",
        )}
        aria-hidden="true"
      />
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="flex items-baseline gap-2 text-sm font-medium">
          {title}
          {note ? <span className="text-xs font-normal text-muted-foreground">{note}</span> : null}
        </span>
        {description ? <span className="text-sm text-pretty text-muted-foreground">{description}</span> : null}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
          description && "mt-0.5",
          selected ? "border-foreground" : "border-input",
        )}
      >
        {selected ? <span className="size-2 rounded-full bg-foreground" /> : null}
      </span>
    </button>
  );
}
