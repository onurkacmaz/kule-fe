import { getTranslations } from "next-intl/server";

const EXAMPLES = ["report", "incident", "deploy"] as const;

export interface McpExample {
  prompt: string;
  tools: string;
  note: string;
}

/** The example requests as a plain list of the prompt and the tools it runs. */
export function McpExampleList({ label, examples }: { label: string; examples: McpExample[] }) {
  return (
    <ul aria-label={label} className="divide-y border-y">
      {examples.map((example) => (
        <li
          key={example.prompt}
          className="grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-10"
        >
          <p className="max-w-md text-pretty">{example.prompt}</p>
          <div className="grid content-start gap-1.5">
            <p className="font-mono text-[13px] leading-6 text-foreground/80">{example.tools}</p>
            <p className="max-w-sm text-sm text-pretty text-muted-foreground">{example.note}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export async function McpExamples() {
  const t = await getTranslations("marketing.mcp");
  const examples = EXAMPLES.map((key) => ({
    prompt: t(`examples.${key}.prompt`),
    tools: t(`examples.${key}.tools`),
    note: t(`examples.${key}.note`),
  }));

  return <McpExampleList label={t("examplesLabel")} examples={examples} />;
}
