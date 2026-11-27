// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Incident } from "@/lib/api/types";

import messages from "../../../messages/en.json";
import { PostmortemCard } from "./postmortem-card";

const { apiMock, toastError } = vi.hoisted(() => ({ apiMock: vi.fn(), toastError: vi.fn() }));

vi.mock("@/lib/api/client", () => ({ api: apiMock }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: toastError } }));
vi.mock("@/components/app/session-provider", () => ({
  useSession: () => ({ organization: { id: "org-1" } }),
}));
vi.mock("@/lib/queries", () => ({
  keys: { incident: () => ["incident"], incidents: () => ["incidents"] },
  useMonitoringUsage: () => ({ data: undefined }),
}));

const draft = { data: { summary: "API was down for 12 minutes.", postmortem: "Cause unknown." } };

function incident(overrides: Partial<Incident> = {}): Incident {
  return {
    id: "incident-1",
    status: "resolved",
    postmortem: null,
    postmortem_published_at: null,
    ...overrides,
  } as Incident;
}

function renderCard(props: { incident?: Incident; aiAvailable?: boolean } = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <PostmortemCard incident={props.incident ?? incident()} canManage aiAvailable={props.aiAvailable ?? true} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("PostmortemCard AI draft", () => {
  beforeEach(() => {
    apiMock.mockReset().mockResolvedValue(draft);
    toastError.mockReset();
  });

  it("hides the draft button when AI is not available", () => {
    renderCard({ aiAvailable: false });

    expect(screen.queryByRole("button", { name: "Draft with AI" })).not.toBeInTheDocument();
  });

  it("fills the editor with the summary and postmortem, never saves it, and keeps a note until edited", async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "Draft with AI" }));

    const editor = await screen.findByRole("textbox", { name: "Postmortem" });
    await waitFor(() => expect(editor).toHaveValue("API was down for 12 minutes.\n\nCause unknown."));
    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(apiMock).toHaveBeenCalledWith("/incidents/incident-1/postmortem/draft", { method: "POST" });
    expect(screen.getByText("AI draft, check the facts")).toBeInTheDocument();

    await user.type(editor, "!");

    expect(screen.queryByText("AI draft, check the facts")).not.toBeInTheDocument();
  });

  it("asks before replacing existing text", async () => {
    const user = userEvent.setup();
    renderCard({ incident: incident({ postmortem: "Human written." }) });

    await user.click(screen.getByRole("button", { name: "Draft with AI" }));

    expect(screen.getByText("Replace the current postmortem with an AI draft?")).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
    // The dialog hides the page behind it from the accessibility tree.
    expect(screen.getByRole("textbox", { name: "Postmortem", hidden: true })).toHaveValue("Human written.");
  });

  it.each([
    [429, "You have reached the daily draft limit."],
    [502, "Could not generate a draft. Try again."],
  ])("shows a specific message for a %i", async (status, message) => {
    const { ApiError } = await import("@/lib/api/errors");
    apiMock.mockRejectedValue(new ApiError(status, "failed", null));
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole("button", { name: "Draft with AI" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith(message));
  });
});
