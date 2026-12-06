import { MARK_BARS, MARK_BAR_HEIGHT, MARK_BAR_RADIUS, MARK_TILE_RADIUS } from "@/components/brand";
import { cn } from "@/lib/utils";

/** The stack's box centre: halfway between the top of the first bar and the bottom of the last. */
const BOX_CENTRE = (MARK_BARS[0].y + MARK_BARS[MARK_BARS.length - 1].y + MARK_BAR_HEIGHT) / 2;
/** The tile's centre, where the stack is placed to look centred. */
const OPTICAL_CENTRE = 512;

/** Room left and right of the 1024 tile for the guides and their labels. */
const MARGIN = 300;

/**
 * The mark drawn as its own construction sheet: the tile outline, the bars with
 * their widths, and the two centre lines that explain where the stack sits.
 */
export function MarkConstruction({
  labels,
  className,
}: {
  labels: { boxCentre: string; opticalCentre: string };
  className?: string;
}) {
  return (
    <svg
      viewBox={`${-MARGIN} -40 ${1024 + 2 * MARGIN} 1104`}
      role="img"
      aria-label={`${labels.opticalCentre}, ${labels.boxCentre}`}
      className={cn("h-auto w-full", className)}
    >
      <rect
        x="0"
        y="0"
        width="1024"
        height="1024"
        rx={MARK_TILE_RADIUS}
        fill="none"
        className="stroke-border"
        strokeWidth="4"
        strokeDasharray="2 14"
        strokeLinecap="round"
      />

      {MARK_BARS.map((bar, i) => (
        <g key={bar.y}>
          <rect
            {...bar}
            height={MARK_BAR_HEIGHT}
            rx={MARK_BAR_RADIUS}
            className={i === 0 ? "fill-up" : "fill-foreground"}
          />
          <text
            x={1024 + 36}
            y={bar.y + MARK_BAR_HEIGHT / 2}
            dominantBaseline="central"
            className="fill-muted-foreground font-mono text-[56px] sm:text-[40px]"
          >
            {bar.width}
          </text>
        </g>
      ))}

      <Guide y={OPTICAL_CENTRE} label={labels.opticalCentre} below strong />
      <Guide y={BOX_CENTRE} label={labels.boxCentre} />
    </svg>
  );
}

/**
 * A centre line from the left margin to the tile's right edge, stopping short of
 * the width labels. The two lines are close, so one label sits above its line
 * and the other below.
 */
function Guide({ y, label, below, strong }: { y: number; label: string; below?: boolean; strong?: boolean }) {
  return (
    <g className={strong ? "text-up" : "text-muted-foreground"}>
      <line
        x1={-MARGIN + 8}
        x2={1024 + 8}
        y1={y}
        y2={y}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={strong ? undefined : "10 12"}
      />
      <text
        x={-MARGIN + 8}
        y={below ? y + 16 : y - 16}
        dominantBaseline={below ? "hanging" : "auto"}
        className="fill-current font-mono text-[50px] sm:text-[34px]"
      >
        {label}
      </text>
    </g>
  );
}
