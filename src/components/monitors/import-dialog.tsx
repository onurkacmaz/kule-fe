"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UploadIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { Field, FormError } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { keys } from "@/lib/queries";

interface ImportResult {
  message: string;
  data: { created: string[]; skipped: { row: number; name: string | null; errors: string[] }[] };
}

const SAMPLE = "name,url,interval_seconds,keyword,tags\nWebsite,https://example.com,300,,prod|web";

export function ImportDialog() {
  const t = useTranslations("monitors.import");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<"csv" | "uptimerobot">("csv");
  const [content, setContent] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult["data"] | null>(null);

  const run = useMutation({
    mutationFn: () =>
      api<ImportResult>("/monitors/import", {
        method: "POST",
        body: source === "csv" ? { source, content } : { source, api_key: apiKey },
      }),
    onSuccess: async (response) => {
      setResult(response.data);
      toast.success(response.message);
      await queryClient.invalidateQueries({ queryKey: keys.monitors(organization.id) });
      await queryClient.invalidateQueries({ queryKey: keys.usage(organization.id) });
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : tc("errors.generic")),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setResult(null);
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        {/* A quiet secondary action beside the page's one solid button, not an outlined twin of it. */}
        <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
          <UploadIcon />
          {t("action")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={tc("actions.close")} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <FormError message={error} />
        {result ? (
          <div className="grid gap-3 text-sm">
            <p>{t("created", { count: result.created.length })}</p>
            {result.skipped.length > 0 ? (
              <ul className="grid max-h-60 gap-2 overflow-y-auto rounded-lg border p-3">
                {result.skipped.map((row) => (
                  <li key={row.row}>
                    <span className="font-medium">{t("row", { row: row.row, name: row.name ?? "—" })}</span>
                    <span className="block text-muted-foreground">{row.errors.join(" ")}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <Tabs value={source} onValueChange={(value) => setSource(value as typeof source)} className="gap-4">
            <TabsList>
              <TabsTrigger value="csv">CSV</TabsTrigger>
              <TabsTrigger value="uptimerobot">UptimeRobot</TabsTrigger>
            </TabsList>
            <TabsContent value="csv" className="grid gap-3">
              <Input
                type="file"
                accept=".csv,text/csv"
                aria-label={t("file")}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (file) setContent(await file.text());
                }}
              />
              <Textarea
                rows={6}
                spellCheck={false}
                className="font-mono text-xs"
                placeholder={SAMPLE}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                aria-label={t("csv")}
              />
              <p className="text-xs text-muted-foreground">{t("csvHelp")}</p>
            </TabsContent>
            <TabsContent value="uptimerobot">
              <Field label={t("apiKey")} description={t("apiKeyHelp")}>
                <Input
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                />
              </Field>
            </TabsContent>
          </Tabs>
        )}
        <DialogFooter>
          {result ? (
            <Button onClick={() => setOpen(false)}>{tc("actions.close")}</Button>
          ) : (
            <Button
              disabled={run.isPending || (source === "csv" ? content.trim() === "" : apiKey.trim() === "")}
              onClick={() => {
                setError(null);
                run.mutate();
              }}
            >
              {run.isPending ? t("running") : t("submit")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
