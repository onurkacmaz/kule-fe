import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/**
 * The tower's bars on a 1024 grid, top to bottom. The stack sits a third of
 * the way from its box centre towards its area centroid, so it looks centred
 * (a pyramid centred by its box looks low). Same geometry as icon.svg and the
 * PWA icons.
 */
export const MARK_BARS = [
  { x: 448, y: 221, width: 128 },
  { x: 384, y: 365, width: 256 },
  { x: 320, y: 509, width: 384 },
  { x: 256, y: 653, width: 512 },
] as const;
export const MARK_BAR_HEIGHT = 102;
export const MARK_BAR_RADIUS = 30;
export const MARK_TILE_RADIUS = 232;

/** The symbol: uptime bars stacked into a tower, its top green ("up"). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1024 1024" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect width="1024" height="1024" rx={MARK_TILE_RADIUS} className="fill-primary" />
      {MARK_BARS.map((bar, i) => (
        <rect
          key={bar.y}
          {...bar}
          height={MARK_BAR_HEIGHT}
          rx={MARK_BAR_RADIUS}
          className={i === 0 ? "fill-up" : "fill-primary-foreground"}
        />
      ))}
    </svg>
  );
}

/** The name in lower case with a green full stop, as in kule.watch. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-semibold tracking-[-0.04em]", className)}>
      {APP_NAME.toLowerCase()}
      <span className="text-up">.</span>
    </span>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <Wordmark className="text-xl" />
    </span>
  );
}
