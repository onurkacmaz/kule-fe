"use client";

import { Tabs as TabsPrimitive } from "radix-ui";

import { CopyButton } from "@/components/copy-button";
import { cn } from "@/lib/utils";

/** c: comment, s: string, v: the heartbeat URL variable, k: keyword; anything else is plain. */
type Token = [text: string, kind?: "c" | "s" | "v" | "k"];

/**
 * The same calls the monitor page hands out (see monitor-configuration.tsx):
 * a single ping on success, or /start plus an exit code around the job.
 */
const SNIPPETS: { key: string; label: string; lines: Token[][] }[] = [
  {
    key: "cron",
    label: "crontab",
    lines: [
      [["# Every night at 03:00, ping only if the backup succeeded", "c"]],
      [["0 3 * * * /usr/local/bin/backup.sh && curl -fsS -m 10 --retry 3 "], ["$KULE_HEARTBEAT_URL", "v"]],
    ],
  },
  {
    key: "bash",
    label: "bash",
    lines: [
      [["# Report the start, then the exit code, so a hung run is caught too", "c"]],
      [["curl -fsS -m 10 "], ['"', "s"], ["$KULE_HEARTBEAT_URL", "v"], ['/start"', "s"]],
      [["./backup.sh"]],
      [["curl -fsS -m 10 "], ['"', "s"], ["$KULE_HEARTBEAT_URL", "v"], ['?exit_code=$?"', "s"]],
    ],
  },
  {
    key: "node",
    label: "Node.js",
    lines: [
      [["await", "k"], [" runBackup();"]],
      [["await", "k"], [" fetch(process.env."], ["KULE_HEARTBEAT_URL", "v"], [");"]],
    ],
  },
  {
    key: "python",
    label: "Python",
    lines: [
      [["import", "k"], [" os, urllib.request"]],
      [[""]],
      [["run_backup()"]],
      [["urllib.request.urlopen(os.environ["], ['"', "s"], ["KULE_HEARTBEAT_URL", "v"], ['"', "s"], ["], timeout=10)"]],
    ],
  },
];

const TONE = {
  c: "text-muted-foreground/70",
  s: "text-foreground/55",
  v: "font-medium text-foreground",
  k: "text-foreground/55",
} as const;

function plainText(lines: Token[][]): string {
  return lines.map((line) => line.map(([text]) => text).join("")).join("\n");
}

export function HeartbeatSnippets({ label }: { label: string }) {
  return (
    <TabsPrimitive.Root
      defaultValue={SNIPPETS[0].key}
      className="self-start overflow-hidden rounded-lg border bg-background"
      aria-label={label}
    >
      <div className="flex items-center gap-2 border-b pr-2 pl-1">
        <TabsPrimitive.List className="flex min-w-0 flex-1 overflow-x-auto overflow-y-hidden">
          {SNIPPETS.map((snippet) => (
            <TabsPrimitive.Trigger
              key={snippet.key}
              value={snippet.key}
              className={cn(
                "relative h-11 shrink-0 px-3 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground",
                "focus-visible:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
                "data-[state=active]:text-foreground",
                "after:absolute after:inset-x-3 after:bottom-0 after:h-px after:rounded-full after:bg-transparent data-[state=active]:after:bg-foreground",
              )}
            >
              {snippet.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
      </div>
      {SNIPPETS.map((snippet) => (
        <TabsPrimitive.Content key={snippet.key} value={snippet.key} className="relative outline-none">
          <CopyButton value={plainText(snippet.lines)} className="absolute top-3 right-3 text-muted-foreground" />
          <pre className="px-5 py-5 pr-14 font-mono text-[13px] leading-6 [overflow-wrap:anywhere] whitespace-pre-wrap text-foreground/80">
            <code>
              {snippet.lines.map((line, index) => (
                <span key={index} className="block min-h-6">
                  {line.map(([text, kind], part) => (
                    <span key={part} className={kind ? TONE[kind] : undefined}>
                      {text}
                    </span>
                  ))}
                </span>
              ))}
            </code>
          </pre>
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
