import { getFormatter, getTranslations } from "next-intl/server";

import { cn } from "@/lib/utils";

/**
 * The brand mark drawn at the scale of a hero and read as a diagram: four tiers
 * of tiny squares, one square per check. Each tier is a monitor and the green
 * top tier is the status page customers see, as in the logo. A beam sweeps
 * across and lights the squares it passes; with reduced motion it is not drawn.
 */

const PITCH = 8; // one square plus its gap, in SVG units
const CELL = 6;
const ROWS_PER_TIER = 6;
const TIER_GAP_ROWS = 2;
/** Tier widths in squares, top to bottom, in the 1:2:3:4 steps of the logo. */
const TIERS = [24, 48, 72, 96] as const;

const COLUMNS = TIERS[TIERS.length - 1];
const ROWS = TIERS.length * ROWS_PER_TIER + (TIERS.length - 1) * TIER_GAP_ROWS;
const WIDTH = COLUMNS * PITCH - (PITCH - CELL);
const HEIGHT = ROWS * PITCH - (PITCH - CELL);
const TIER_HEIGHT = ROWS_PER_TIER * PITCH - (PITCH - CELL);

type CellState = "up" | "degraded" | "down";

/** A small, stable hash so the same squares are slow on every render, server and client alike. */
function hash(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * One real-looking outage, the way failures actually show up in a check log:
 * a run of slow checks, a short streak of failed ones, one slow check on the
 * way back up. Read along a row, left to right, as time passing. The rest of
 * the tower is healthy apart from a rare slow check, and the green top tier
 * never fails, as in the logo.
 */
const OUTAGE = { tier: 2, row: 3, slowFrom: 41, downFrom: 44, downTo: 48, recovered: 49, time: "14:02" } as const;
const OUTAGE_CHECKS = OUTAGE.downTo - OUTAGE.downFrom + 1;

function cellState(tier: number, row: number, column: number): CellState {
  if (tier === 0) return "up";

  if (tier === OUTAGE.tier && row === OUTAGE.row) {
    if (column >= OUTAGE.downFrom && column <= OUTAGE.downTo) return "down";
    if ((column >= OUTAGE.slowFrom && column < OUTAGE.downFrom) || column === OUTAGE.recovered) return "degraded";
  }

  return hash(tier, row, column) < 0.004 ? "degraded" : "up";
}

/** The monitor each tier stands for, top to bottom. Their copy is under marketing.tower.monitors. */
const MONITORS = ["status", "api", "checkout", "backup"] as const;

const tiers = TIERS.map((width, index) => ({
  index,
  width,
  monitor: MONITORS[index],
  x: ((COLUMNS - width) / 2) * PITCH,
  y: index * (ROWS_PER_TIER + TIER_GAP_ROWS) * PITCH,
}));

const marked = tiers.flatMap((tier) =>
  Array.from({ length: ROWS_PER_TIER * tier.width }, (_, i) => {
    const row = Math.floor(i / tier.width);
    const column = i % tier.width;
    const state = cellState(tier.index, row, column);
    return state === "up"
      ? null
      : { key: `${tier.index}-${i}`, tier: tier.index, state, x: tier.x + column * PITCH, y: tier.y + row * PITCH };
  }).filter((cell) => cell !== null),
);

/** Uptime per tier, counted from the squares themselves, so the labels never disagree with the picture. */
const uptime = tiers.map(
  (tier) =>
    1 -
    marked.filter((cell) => cell.tier === tier.index && cell.state === "down").length / (ROWS_PER_TIER * tier.width),
);

/**
 * The label column's rows, in the same proportions as the tiers and the gaps
 * between them, so each label lines up with its tier at any width. Computed,
 * so it is an inline style: Tailwind only sees class names written out in full.
 */
const GAP_HEIGHT = (HEIGHT - TIER_HEIGHT * TIERS.length) / (TIERS.length - 1);
const LABEL_ROWS = TIERS.map(() => `${TIER_HEIGHT}fr`).join(` ${GAP_HEIGHT}fr `);

function KuleTower({ className, leaders = true }: { className?: string; leaders?: boolean }) {
  const outageTier = tiers[OUTAGE.tier];

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <pattern id="kule-cells" width={PITCH} height={PITCH} patternUnits="userSpaceOnUse">
          <rect width={CELL} height={CELL} rx="1.25" className="fill-foreground" fillOpacity="0.13" />
        </pattern>
        <pattern id="kule-cells-up" width={PITCH} height={PITCH} patternUnits="userSpaceOnUse">
          <rect width={CELL} height={CELL} rx="1.25" className="fill-up" />
        </pattern>
        <pattern id="kule-cells-mask" width={PITCH} height={PITCH} patternUnits="userSpaceOnUse">
          <rect width={CELL} height={CELL} rx="1.25" fill="white" />
        </pattern>
        <mask id="kule-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
          {tiers.map((tier) => (
            <rect
              key={tier.index}
              x={tier.x}
              y={tier.y}
              width={tier.width * PITCH}
              height={ROWS_PER_TIER * PITCH}
              fill="url(#kule-cells-mask)"
            />
          ))}
        </mask>
        <linearGradient id="kule-beam" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--foreground)", stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: "var(--foreground)", stopOpacity: 0.6 }} />
          <stop offset="1" style={{ stopColor: "var(--foreground)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>

      {/* Leader lines from each tier to its label, drawn only where the labels sit beside the tower. */}
      <g className={leaders ? "max-lg:hidden" : "hidden"}>
        {tiers
          .filter((tier) => tier.x > 0)
          .map((tier) => (
            <path
              key={tier.index}
              d={`M${tier.x + tier.width * PITCH + 8} ${tier.y + TIER_HEIGHT / 2}H${WIDTH - 1}`}
              className="stroke-foreground/30"
              strokeWidth="1"
              strokeDasharray="1 5"
              strokeLinecap="round"
              fill="none"
            />
          ))}
      </g>

      {tiers.map((tier) => (
        <rect
          key={tier.index}
          x={tier.x}
          y={tier.y}
          width={tier.width * PITCH}
          height={ROWS_PER_TIER * PITCH}
          fill={tier.index === 0 ? "url(#kule-cells-up)" : "url(#kule-cells)"}
        />
      ))}

      {marked.map((cell) => (
        <rect
          key={cell.key}
          x={cell.x}
          y={cell.y}
          width={CELL}
          height={CELL}
          rx="1.25"
          className={cell.state === "down" ? "fill-down" : "fill-paused"}
        />
      ))}

      {/* The outage, ringed so it reads as an event rather than noise. */}
      <rect
        x={outageTier.x + OUTAGE.downFrom * PITCH - 2.5}
        y={outageTier.y + OUTAGE.row * PITCH - 2.5}
        width={OUTAGE_CHECKS * PITCH - (PITCH - CELL) + 5}
        height={CELL + 5}
        rx="3"
        className="stroke-down"
        strokeWidth="1"
        fill="none"
      />

      <g mask="url(#kule-mask)" className="motion-reduce:hidden">
        <rect
          className="kule-beam animate-kule-sweep"
          x={-180}
          y="0"
          width="180"
          height={HEIGHT}
          fill="url(#kule-beam)"
        />
      </g>
    </svg>
  );
}

/**
 * The tower with what it means: a caption and key above, each tier's monitor
 * beside or below it. `stacked` keeps the labels in the list below the tower at
 * every width, for a frame narrower than the page (the sign-in panel).
 */
export async function TowerDiagram({ stacked = false }: { stacked?: boolean }) {
  const t = await getTranslations("marketing.tower");
  const format = await getFormatter();

  /**
   * Beside the tower a label must fit its tier's height, so its lines stay on one
   * line each; in the list below the tower (compact) they may wrap instead.
   */
  const label = (tier: (typeof tiers)[number], compact: boolean) => {
    const key = tier.monitor;
    const incident = key === "checkout";
    const line = compact ? "text-pretty" : "truncate";

    return (
      <>
        <p className="flex items-baseline justify-between gap-3 text-sm">
          <span className="truncate font-medium">{t(`monitors.${key}.name`)}</span>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {format.number(uptime[tier.index], { style: "percent", maximumFractionDigits: 2 })}
          </span>
        </p>
        {incident ? (
          <p className={cn("text-xs text-down", line)}>
            {t("monitors.checkout.incident", { time: OUTAGE.time, count: OUTAGE_CHECKS })}
          </p>
        ) : null}
        {!incident || compact ? (
          <p className={cn("text-xs text-muted-foreground", line)}>{t(`monitors.${key}.meta`)}</p>
        ) : null}
      </>
    );
  };

  return (
    <figure aria-label={t("label")} className="flex flex-1 flex-col">
      <figcaption
        className={cn(
          "flex flex-col gap-4 px-5 pt-6 sm:px-10",
          !stacked && "sm:flex-row sm:items-start sm:justify-between",
        )}
      >
        <p className="max-w-sm text-sm text-pretty text-muted-foreground">{t("caption")}</p>
        <ul className="flex gap-4 text-xs text-muted-foreground" aria-hidden="true">
          {(
            [
              ["up", "bg-foreground/20"],
              ["slow", "bg-paused"],
              ["down", "bg-down"],
            ] as const
          ).map(([key, tone]) => (
            <li key={key} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-[2px]", tone)} />
              {t(`legend.${key}`)}
            </li>
          ))}
        </ul>
      </figcaption>

      {stacked ? (
        // Drawn wider than the panel, its base running off both sides, so the tower holds the panel's height.
        <div className="mt-auto flex justify-center overflow-hidden pt-6">
          <KuleTower className="block h-auto w-[150%] shrink-0" leaders={false} />
        </div>
      ) : (
        <div className="mt-auto pt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:px-10">
          {/* On narrow screens the tower is drawn wider than the frame and its base runs off both sides. */}
          <div className="flex justify-center overflow-hidden sm:px-10 lg:overflow-visible lg:px-0">
            <KuleTower className="block h-auto w-[160%] max-w-4xl shrink-0 sm:w-full lg:max-w-none" />
          </div>
          <ul className="hidden self-stretch pl-4 lg:grid" style={{ gridTemplateRows: LABEL_ROWS }}>
            {tiers.map((tier) => (
              <li key={tier.index} className="grid content-center gap-0.5" style={{ gridRow: tier.index * 2 + 1 }}>
                {label(tier, false)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className={cn("grid grid-cols-2 gap-px border-t bg-border bg-clip-padding", !stacked && "lg:hidden")}>
        {tiers.map((tier) => (
          <li key={tier.index} className="grid content-start gap-0.5 bg-background px-5 py-4 sm:px-10">
            {label(tier, true)}
          </li>
        ))}
      </ul>
    </figure>
  );
}
