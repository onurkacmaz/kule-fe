import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

const EVENTS = [
  { key: "healthy", time: "12:40" },
  { key: "deployed", time: "12:42" },
  { key: "incident", time: "12:44" },
] as const;

export async function McpSpotlight() {
  const t = await getTranslations("marketing.hero.mcp");

  return (
    <section
      aria-labelledby="mcp-spotlight"
      className="grid border-t [--signal:#17643e] [--spotlight-padding:clamp(1.25rem,3.4vw,2.5rem)] min-[721px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] dark:[--signal:#72d597]"
    >
      <div className="grid content-center justify-items-start p-(--spotlight-padding)">
        <p className="mb-4 flex items-center gap-2.5 text-xs font-semibold tracking-wide text-(--signal)">
          <span aria-hidden="true" className="size-[0.45rem] bg-current" />
          {t("label")}
        </p>
        <h2
          id="mcp-spotlight"
          className="max-w-[18ch] text-[clamp(2.25rem,4.5vw,3.65rem)] leading-[0.99] font-semibold tracking-[-0.05em] text-balance"
        >
          {t("title")}
        </h2>
        <p className="mt-[1.2rem] mb-[1.45rem] max-w-[34ch] text-[0.92rem] leading-normal text-pretty text-muted-foreground">
          {t("description")}
        </p>
        <a
          href="#mcp"
          className="inline-flex min-h-10 items-center gap-3 border-b border-up/70 text-sm font-semibold hover:text-(--signal) focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {t("link")}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      </div>

      <figure className="grid min-w-0 content-center border-t bg-card p-(--spotlight-padding) text-card-foreground [--alert:#a63428] min-[721px]:border-t-0 min-[721px]:border-l dark:[--alert:#ff8b7f]">
        <figcaption className="grid gap-2.5 border-b pb-[1.15rem]">
          <span className="text-xs font-semibold text-muted-foreground">{t("example")}</span>
          <blockquote className="text-[clamp(1.05rem,2.2vw,1.45rem)] leading-[1.22] font-semibold tracking-tight text-balance">
            {t("prompt")}
          </blockquote>
        </figcaption>
        <ol className="pt-4">
          {EVENTS.map(({ key, time }) => (
            <li key={key} className="group grid min-h-[3.1rem] grid-cols-[3.05rem_0.65rem_minmax(0,1fr)] gap-[0.65rem]">
              <time className="font-mono text-xs leading-[1.55] text-muted-foreground">{time}</time>
              <span
                aria-hidden="true"
                className="flex flex-col items-center pt-[0.36rem] text-up/80 after:-mb-[0.36rem] after:w-px after:flex-1 after:bg-current group-last:after:hidden"
              >
                <span className="size-2.5 rounded-full border border-current group-last:border-(--alert) group-last:bg-(--alert)" />
              </span>
              <span className="grid content-start gap-0.5 pb-3">
                <strong className="text-[0.85rem] leading-[1.35] font-semibold">{t(`events.${key}.title`)}</strong>
                <span className="text-xs leading-normal text-muted-foreground group-last:text-(--alert)">
                  {t(`events.${key}.detail`)}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="border-t pt-[0.85rem] text-[0.8rem] leading-normal text-pretty text-muted-foreground">
          {t("summary")}
        </p>
      </figure>
    </section>
  );
}
