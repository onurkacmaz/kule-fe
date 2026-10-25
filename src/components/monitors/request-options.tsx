"use client";

import { ChevronRightIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AssertionComparison, AssertionSource, Monitor, ResponseAssertion } from "@/lib/api/types";

export const ASSERTION_SOURCES: AssertionSource[] = ["body", "json", "header", "status", "response_time"];
export const ASSERTION_COMPARISONS: AssertionComparison[] = [
  "equals",
  "not_equals",
  "contains",
  "not_contains",
  "matches",
  "less_than",
  "greater_than",
  "exists",
];

export interface RequestOptions {
  headers: { name: string; value: string }[];
  body: string;
  authType: "none" | "basic" | "bearer";
  username: string;
  /** Left empty to keep the saved password or token. */
  secret: string;
  followRedirects: boolean;
  assertions: ResponseAssertion[];
}

export function initialRequestOptions(monitor?: Monitor): RequestOptions {
  return {
    headers: Object.entries(monitor?.request_headers ?? {}).map(([name, value]) => ({ name, value })),
    body: monitor?.request_body ?? "",
    authType: monitor?.request_auth?.type ?? "none",
    username: monitor?.request_auth?.username ?? "",
    secret: "",
    followRedirects: monitor?.follow_redirects ?? false,
    assertions: monitor?.assertions ?? [],
  };
}

/** The request options as the API expects them. */
export function requestOptionsBody(options: RequestOptions, method: string) {
  const headers = Object.fromEntries(
    options.headers.filter((header) => header.name.trim() !== "").map((header) => [header.name.trim(), header.value]),
  );

  return {
    request_headers: Object.keys(headers).length > 0 ? headers : null,
    request_body: ["GET", "HEAD"].includes(method) || options.body.trim() === "" ? null : options.body,
    request_auth:
      options.authType === "none"
        ? null
        : options.authType === "basic"
          ? { type: "basic", username: options.username, password: options.secret }
          : { type: "bearer", token: options.secret },
    follow_redirects: options.followRedirects,
    assertions: options.assertions.map((assertion) => ({
      source: assertion.source,
      property: ["json", "header"].includes(assertion.source) ? (assertion.property ?? "") : null,
      comparison: assertion.comparison,
      target: assertion.comparison === "exists" ? null : (assertion.target ?? ""),
    })),
  };
}

export function hasRequestOptions(options: RequestOptions): boolean {
  return (
    options.headers.length > 0 ||
    options.body !== "" ||
    options.authType !== "none" ||
    options.followRedirects ||
    options.assertions.length > 0
  );
}

export function RequestOptionsEditor({
  value,
  onChange,
  method,
  savedAuth,
  errors,
}: {
  value: RequestOptions;
  onChange: (value: RequestOptions) => void;
  method: string;
  /** Whether a password or token is already saved for this kind of authentication. */
  savedAuth: boolean;
  errors: Record<string, string>;
}) {
  const t = useTranslations("monitors.form.request");
  const [open, setOpen] = useState(hasRequestOptions(value));
  const set = (patch: Partial<RequestOptions>) => onChange({ ...value, ...patch });

  return (
    <div className="grid gap-4">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ChevronRightIcon
          className={open ? "size-4 rotate-90 transition-transform" : "size-4 transition-transform"}
          aria-hidden="true"
        />
        {t("toggle")}
      </button>

      {open ? (
        <div className="grid gap-6 border-l pl-5">
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>{t("headers")}</Label>
              <p className="text-sm text-muted-foreground">{t("headersHelp")}</p>
            </div>
            {value.headers.map((header, index) => (
              <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <Input
                  aria-label={t("headerName")}
                  placeholder="X-Api-Key"
                  className="font-mono text-sm"
                  value={header.name}
                  onChange={(event) =>
                    set({
                      headers: value.headers.map((item, i) =>
                        i === index ? { ...item, name: event.target.value } : item,
                      ),
                    })
                  }
                />
                <Input
                  aria-label={t("headerValue")}
                  className="font-mono text-sm"
                  value={header.value}
                  onChange={(event) =>
                    set({
                      headers: value.headers.map((item, i) =>
                        i === index ? { ...item, value: event.target.value } : item,
                      ),
                    })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("remove")}
                  onClick={() => set({ headers: value.headers.filter((_, i) => i !== index) })}
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            {errors.request_headers ? <p className="text-sm text-destructive">{errors.request_headers}</p> : null}
            {value.headers.length < 20 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => set({ headers: [...value.headers, { name: "", value: "" }] })}
              >
                <PlusIcon />
                {t("addHeader")}
              </Button>
            ) : null}
          </div>

          {!["GET", "HEAD"].includes(method) ? (
            <div className="grid gap-2">
              <Label htmlFor="request-body">{t("body")}</Label>
              <Textarea
                id="request-body"
                rows={4}
                spellCheck={false}
                className="font-mono text-sm"
                placeholder='{"ping": true}'
                value={value.body}
                onChange={(event) => set({ body: event.target.value })}
              />
              <p className="text-sm text-muted-foreground">{t("bodyHelp")}</p>
            </div>
          ) : null}

          <div className="grid gap-3">
            <Label>{t("auth")}</Label>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                value={value.authType}
                onValueChange={(authType) => set({ authType: authType as RequestOptions["authType"] })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("authNone")}</SelectItem>
                  <SelectItem value="basic">{t("authBasic")}</SelectItem>
                  <SelectItem value="bearer">{t("authBearer")}</SelectItem>
                </SelectContent>
              </Select>
              {value.authType === "basic" ? (
                <Input
                  aria-label={t("username")}
                  placeholder={t("username")}
                  autoComplete="off"
                  value={value.username}
                  onChange={(event) => set({ username: event.target.value })}
                />
              ) : null}
              {value.authType !== "none" ? (
                <Input
                  type="password"
                  aria-label={value.authType === "basic" ? t("password") : t("token")}
                  placeholder={savedAuth ? t("secretKept") : value.authType === "basic" ? t("password") : t("token")}
                  autoComplete="new-password"
                  value={value.secret}
                  onChange={(event) => set({ secret: event.target.value })}
                />
              ) : null}
            </div>
          </div>

          <label className="flex items-start justify-between gap-6 rounded-lg border p-4">
            <span className="grid gap-1">
              <span className="text-sm font-medium">{t("followRedirects")}</span>
              <span className="text-sm text-muted-foreground">{t("followRedirectsHelp")}</span>
            </span>
            <Switch checked={value.followRedirects} onCheckedChange={(followRedirects) => set({ followRedirects })} />
          </label>

          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>{t("assertions")}</Label>
              <p className="text-sm text-muted-foreground">{t("assertionsHelp")}</p>
            </div>
            {value.assertions.map((assertion, index) => {
              const update = (patch: Partial<ResponseAssertion>) =>
                set({ assertions: value.assertions.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
              const error = Object.entries(errors).find(([key]) => key.startsWith(`assertions.${index}.`))?.[1];

              return (
                <div key={index} className="grid gap-2">
                  <div className="grid gap-2 sm:grid-cols-[9rem_1fr_9rem_1fr_auto]">
                    <Select
                      value={assertion.source}
                      onValueChange={(source) => update({ source: source as AssertionSource })}
                    >
                      <SelectTrigger className="w-full" aria-label={t("source")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ASSERTION_SOURCES.map((source) => (
                          <SelectItem key={source} value={source}>
                            {t(`sources.${source}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {["json", "header"].includes(assertion.source) ? (
                      <Input
                        aria-label={t("property")}
                        placeholder={assertion.source === "json" ? "$.status" : "Content-Type"}
                        className="font-mono text-sm"
                        value={assertion.property ?? ""}
                        onChange={(event) => update({ property: event.target.value })}
                      />
                    ) : (
                      <span className="hidden sm:block" />
                    )}
                    <Select
                      value={assertion.comparison}
                      onValueChange={(comparison) => update({ comparison: comparison as AssertionComparison })}
                    >
                      <SelectTrigger className="w-full" aria-label={t("comparison")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ASSERTION_COMPARISONS.map((comparison) => (
                          <SelectItem key={comparison} value={comparison}>
                            {t(`comparisons.${comparison}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {assertion.comparison !== "exists" ? (
                      <Input
                        aria-label={t("target")}
                        className="font-mono text-sm"
                        value={assertion.target ?? ""}
                        onChange={(event) => update({ target: event.target.value })}
                      />
                    ) : (
                      <span className="hidden sm:block" />
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("remove")}
                      onClick={() => set({ assertions: value.assertions.filter((_, i) => i !== index) })}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
              );
            })}
            {value.assertions.length < 10 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() =>
                  set({
                    assertions: [
                      ...value.assertions,
                      { source: "json", property: "$.status", comparison: "equals", target: "ok" },
                    ],
                  })
                }
              >
                <PlusIcon />
                {t("addAssertion")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
