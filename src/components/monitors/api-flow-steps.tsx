"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AssertionComparison, AssertionSource, HttpMethod, ResponseAssertion } from "@/lib/api/types";

const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "OPTIONS"] as const;
const EXTRACTION_SOURCES = ["json", "header", "body_regex"] as const;
const ASSERTION_SOURCES = ["body", "json", "header", "status", "response_time"] as const;
const ASSERTION_COMPARISONS = [
  "equals",
  "not_equals",
  "contains",
  "not_contains",
  "matches",
  "less_than",
  "greater_than",
  "exists",
] as const;

export interface ApiFlowExtraction {
  name: string;
  from: (typeof EXTRACTION_SOURCES)[number];
  path: string;
}

export interface ApiFlowStep {
  name: string;
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  body: string;
  expected_status: string;
  extract: ApiFlowExtraction[];
  assertions: ResponseAssertion[];
  follow_redirects: boolean;
}

export function emptyApiFlowStep(name = ""): ApiFlowStep {
  return {
    name,
    method: "GET",
    url: "",
    headers: {},
    body: "",
    expected_status: "",
    extract: [],
    assertions: [],
    follow_redirects: false,
  };
}

export function ApiFlowStepsEditor({
  value,
  onChange,
}: {
  value: ApiFlowStep[];
  onChange: (value: ApiFlowStep[]) => void;
}) {
  const t = useTranslations("monitors.form.apiFlow");
  const variables = [...new Set(value.flatMap((step) => step.extract.map((rule) => rule.name.trim())).filter(Boolean))];

  function updateStep(index: number, patch: Partial<ApiFlowStep>) {
    onChange(value.map((step, stepIndex) => (stepIndex === index ? { ...step, ...patch } : step)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <p className="text-sm text-muted-foreground">{t("description")}</p>
        {variables.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("variables")}{" "}
            {variables.map((variable) => (
              <code key={variable} className="mr-2 rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                {`{{${variable}}}`}
              </code>
            ))}
          </p>
        ) : null}
      </div>

      <ol className="divide-y rounded-lg border">
        {value.map((step, index) => {
          const title = step.name || t("stepTitle", { number: index + 1 });
          const headers = Object.entries(step.headers);

          return (
            <li key={index} className="grid gap-5 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-medium">{t("stepTitle", { number: index + 1 })}</h3>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("moveUp", { name: title })}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("moveDown", { name: title })}
                    disabled={index === value.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDownIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("remove", { name: title })}
                    disabled={value.length === 1}
                    onClick={() => onChange(value.filter((_, stepIndex) => stepIndex !== index))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-[1fr_10rem_10rem]">
                <Field label={t("name")}>
                  <Input value={step.name} onChange={(event) => updateStep(index, { name: event.target.value })} />
                </Field>
                <Field label={t("method")}>
                  <Select
                    value={step.method}
                    onValueChange={(method) => updateStep(index, { method: method as HttpMethod })}
                  >
                    <SelectTrigger className="w-full" aria-label={t("method")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {METHODS.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={t("expectedStatus")}>
                  <Input
                    inputMode="numeric"
                    placeholder="200"
                    value={step.expected_status}
                    onChange={(event) => updateStep(index, { expected_status: event.target.value })}
                  />
                </Field>
              </div>

              <Field label={t("url")} description={t("urlHelp")}>
                <Input
                  inputMode="url"
                  className="font-mono text-sm"
                  placeholder="https://api.example.com/users/{{id}}"
                  value={step.url}
                  onChange={(event) => updateStep(index, { url: event.target.value })}
                />
              </Field>

              <section className="grid gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-medium">{t("headers")}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={Object.hasOwn(step.headers, "")}
                    onClick={() => updateStep(index, { headers: { ...step.headers, "": "" } })}
                  >
                    <PlusIcon />
                    {t("addHeader")}
                  </Button>
                </div>
                {headers.map(([name, headerValue], headerIndex) => (
                  <div key={headerIndex} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <Field label={t("headerName")} hideLabel>
                      <Input
                        aria-label={t("headerName")}
                        value={name}
                        onChange={(event) => {
                          const next = { ...step.headers };
                          delete next[name];
                          next[event.target.value] = headerValue;
                          updateStep(index, { headers: next });
                        }}
                      />
                    </Field>
                    <Field label={t("headerValue")} hideLabel>
                      <Input
                        aria-label={t("headerValue")}
                        value={headerValue}
                        onChange={(event) =>
                          updateStep(index, { headers: { ...step.headers, [name]: event.target.value } })
                        }
                      />
                    </Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("removeHeader")}
                      onClick={() => {
                        const next = { ...step.headers };
                        delete next[name];
                        updateStep(index, { headers: next });
                      }}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                ))}
              </section>

              <Field label={t("body")} description={t("bodyHelp")}>
                <Textarea
                  rows={4}
                  spellCheck={false}
                  className="font-mono text-sm"
                  value={step.body}
                  onChange={(event) => updateStep(index, { body: event.target.value })}
                />
              </Field>

              <label className="flex w-fit items-start gap-3">
                <Checkbox
                  checked={step.follow_redirects}
                  onCheckedChange={(checked) => updateStep(index, { follow_redirects: checked === true })}
                  className="mt-0.5"
                />
                <span className="grid gap-1">
                  <span className="text-sm font-medium">{t("followRedirects")}</span>
                  <span className="text-sm text-muted-foreground">{t("followRedirectsHelp")}</span>
                </span>
              </label>

              <section className="grid gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-medium">{t("extract")}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={step.extract.length >= 10}
                    onClick={() =>
                      updateStep(index, {
                        extract: [...step.extract, { name: "", from: "json", path: "" }],
                      })
                    }
                  >
                    <PlusIcon />
                    {t("addExtraction")}
                  </Button>
                </div>
                {step.extract.map((rule, ruleIndex) => (
                  <div key={ruleIndex} className="grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_10rem_1fr_auto]">
                    <Field label={t("variableName")}>
                      <Input
                        value={rule.name}
                        onChange={(event) =>
                          updateStep(index, {
                            extract: step.extract.map((item, itemIndex) =>
                              itemIndex === ruleIndex ? { ...item, name: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label={t("extractFrom")}>
                      <Select
                        value={rule.from}
                        onValueChange={(from) =>
                          updateStep(index, {
                            extract: step.extract.map((item, itemIndex) =>
                              itemIndex === ruleIndex ? { ...item, from: from as ApiFlowExtraction["from"] } : item,
                            ),
                          })
                        }
                      >
                        <SelectTrigger className="w-full" aria-label={t("extractFrom")}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {EXTRACTION_SOURCES.map((source) => (
                            <SelectItem key={source} value={source}>
                              {t(`extractionSources.${source}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label={t(`extractionPaths.${rule.from}`)}>
                      <Input
                        className="font-mono text-sm"
                        value={rule.path}
                        onChange={(event) =>
                          updateStep(index, {
                            extract: step.extract.map((item, itemIndex) =>
                              itemIndex === ruleIndex ? { ...item, path: event.target.value } : item,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("removeExtraction")}
                      onClick={() =>
                        updateStep(index, {
                          extract: step.extract.filter((_, itemIndex) => itemIndex !== ruleIndex),
                        })
                      }
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                ))}
              </section>

              <StepAssertions
                assertions={step.assertions}
                onChange={(assertions) => updateStep(index, { assertions })}
              />
            </li>
          );
        })}
      </ol>

      <Button
        type="button"
        variant="outline"
        disabled={value.length >= 10}
        onClick={() => onChange([...value, emptyApiFlowStep()])}
      >
        <PlusIcon />
        {t("addStep")}
      </Button>
    </div>
  );
}

function StepAssertions({
  assertions,
  onChange,
}: {
  assertions: ResponseAssertion[];
  onChange: (assertions: ResponseAssertion[]) => void;
}) {
  const t = useTranslations("monitors.form.apiFlow");

  function update(index: number, patch: Partial<ResponseAssertion>) {
    onChange(
      assertions.map((assertion, assertionIndex) =>
        assertionIndex === index ? { ...assertion, ...patch } : assertion,
      ),
    );
  }

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-medium">{t("assertions")}</h4>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={assertions.length >= 10}
          onClick={() => onChange([...assertions, { source: "body", comparison: "contains", target: "" }])}
        >
          <PlusIcon />
          {t("addAssertion")}
        </Button>
      </div>
      {assertions.map((assertion, index) => (
        <div
          key={index}
          className="grid gap-3 rounded-md border p-3 sm:grid-cols-2 lg:grid-cols-[10rem_10rem_1fr_1fr_auto]"
        >
          <Field label={t("assertionSource")}>
            <Select
              value={assertion.source}
              onValueChange={(source) => update(index, { source: source as AssertionSource })}
            >
              <SelectTrigger className="w-full" aria-label={t("assertionSource")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSERTION_SOURCES.map((source) => (
                  <SelectItem key={source} value={source}>
                    {t(`assertionSources.${source}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("assertionProperty")}>
            <Input
              value={assertion.property ?? ""}
              disabled={assertion.source !== "json" && assertion.source !== "header"}
              placeholder={assertion.source === "header" ? "Content-Type" : "$.status"}
              onChange={(event) => update(index, { property: event.target.value })}
            />
          </Field>
          <Field label={t("assertionComparison")}>
            <Select
              value={assertion.comparison}
              onValueChange={(comparison) => update(index, { comparison: comparison as AssertionComparison })}
            >
              <SelectTrigger className="w-full" aria-label={t("assertionComparison")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSERTION_COMPARISONS.map((comparison) => (
                  <SelectItem key={comparison} value={comparison}>
                    {t(`assertionComparisons.${comparison}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("assertionTarget")}>
            <Input
              value={assertion.target ?? ""}
              disabled={assertion.comparison === "exists"}
              onChange={(event) => update(index, { target: event.target.value })}
            />
          </Field>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t("removeAssertion")}
            onClick={() => onChange(assertions.filter((_, assertionIndex) => assertionIndex !== index))}
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
    </section>
  );
}
