// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import tr from "../../../messages/tr.json";
import { McpExamples } from "./mcp-examples";

const { getTranslations } = vi.hoisted(() => ({ getTranslations: vi.fn() }));

vi.mock("next-intl/server", () => ({ getTranslations }));

function messagesFor(messages: typeof en) {
  return (namespace: string) => (key: string) =>
    `${namespace}.${key}`
      .split(".")
      .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], messages) as string;
}

describe("McpExamples", () => {
  beforeEach(() => {
    getTranslations.mockReset();
  });

  it.each([
    ["en", en],
    ["tr", tr],
  ])("lists real example requests and the tools they run in %s", async (_, messages) => {
    getTranslations.mockImplementation(async (namespace: string) => messagesFor(messages)(namespace));

    render(await McpExamples());

    const list = screen.getByRole("list", { name: messages.marketing.mcp.examplesLabel });
    expect(list).toHaveClass("border-y");
    const prompts = Object.values(messages.marketing.mcp.examples).map((example) => example.prompt);
    expect(prompts).toHaveLength(3);
    prompts.forEach((prompt) => expect(screen.getByText(prompt)).toBeInTheDocument());
    Object.values(messages.marketing.mcp.examples).forEach((example) => {
      const tool = screen.getByText(example.tools);
      expect(tool).toHaveClass("font-mono");
      expect(screen.getByText(example.note)).toBeInTheDocument();
    });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
