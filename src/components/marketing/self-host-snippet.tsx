import { CopyButton } from "@/components/copy-button";
import { GITHUB_URL } from "@/lib/config";

/**
 * The install steps of docs/SELF_HOSTING.md in the kule repository, as they
 * are run: get the stack, fill in .env, start it. Keep the two in step.
 * Each step copies on its own: the stack cannot start before .env is filled in.
 */
export function SelfHostSnippet({ label, steps }: { label: string; steps: { get: string; start: string } }) {
  const blocks = [
    {
      comment: steps.get,
      commands: [`git clone ${GITHUB_URL}.git`, "cd kule/deploy/selfhost", "cp .env.example .env"],
    },
    { comment: steps.start, commands: ["docker compose up -d"] },
  ];

  return (
    <figure aria-label={label} className="self-start overflow-hidden rounded-lg border bg-background">
      {blocks.map((block, index) => (
        <div key={index} className="relative border-b last:border-b-0">
          <CopyButton value={block.commands.join("\n")} className="absolute top-3 right-3 text-muted-foreground" />
          <pre className="px-5 py-5 pr-14 font-mono text-[13px] leading-6 [overflow-wrap:anywhere] whitespace-pre-wrap text-foreground/80">
            <code>
              <span className="block text-muted-foreground/70"># {block.comment}</span>
              {block.commands.map((command) => (
                <span key={command} className="block">
                  {command}
                </span>
              ))}
            </code>
          </pre>
        </div>
      ))}
    </figure>
  );
}
