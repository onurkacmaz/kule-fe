import { cn } from "@/lib/utils";

/** A fixed strip of daily bars: up, except for the degraded and down days given. */
export function sampleDays(degraded: number[] = [], down: number[] = [], days = 30): string[] {
  return Array.from({ length: days }, (_, day) =>
    down.includes(day) ? "bg-down" : degraded.includes(day) ? "bg-paused" : "bg-up",
  );
}

export function SampleBars({ days, className }: { days: string[]; className?: string }) {
  return (
    <div className={cn("flex h-6 items-stretch gap-px", className)} aria-hidden="true">
      {days.map((tone, index) => (
        <span key={index} className={cn("flex-1 rounded-[2px]", tone)} />
      ))}
    </div>
  );
}
