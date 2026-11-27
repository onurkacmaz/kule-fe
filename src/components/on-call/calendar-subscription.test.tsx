// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/api/client";

import messages from "../../../messages/en.json";
import { CalendarSubscription } from "./calendar-subscription";

vi.mock("@/lib/api/client", () => ({ api: vi.fn() }));

const url = "https://kule.test/api/v1/public/on-call-schedules/secret-token/calendar.ics";

function renderComponent() {
  const client = new QueryClient();

  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <CalendarSubscription scheduleId="schedule-1" />
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("CalendarSubscription", () => {
  let existingUrl: string | null;

  beforeEach(() => {
    existingUrl = null;
    // GET reads the link already handed out; POST creates or rotates it.
    vi.mocked(api)
      .mockReset()
      .mockImplementation(async (_path, options) => ({
        data: { url: options?.method === "POST" ? url : existingUrl },
      }));
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn() }, configurable: true });
  });

  it("creates a subscription URL with a webcal link and a copy control", async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.click(await screen.findByRole("button", { name: "Subscribe in calendar" }));

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith("/on-call-schedules/schedule-1/ical-token", { method: "POST" }),
    );
    expect(await screen.findByText(url)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open in calendar" })).toHaveAttribute(
      "href",
      url.replace(/^https:/, "webcal:"),
    );
    expect(screen.getByRole("button", { name: "Copy subscription link" })).toBeInTheDocument();
  });

  it("shows the existing link on load without creating a new one", async () => {
    existingUrl = url;
    renderComponent();

    expect(await screen.findByText(url)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Subscribe in calendar" })).not.toBeInTheDocument();
    expect(api).toHaveBeenCalledTimes(1);
    expect(api).not.toHaveBeenCalledWith(expect.anything(), { method: "POST" });
  });

  it("asks for confirmation before rotating the link", async () => {
    const user = userEvent.setup();
    existingUrl = url;
    renderComponent();

    await screen.findByText(url);
    vi.mocked(api).mockClear();

    await user.click(screen.getByRole("button", { name: "Reset link" }));
    expect(screen.getByText("Resetting breaks existing subscriptions.")).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Reset subscription link" }));

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith("/on-call-schedules/schedule-1/ical-token", { method: "POST" }),
    );
  });
});
