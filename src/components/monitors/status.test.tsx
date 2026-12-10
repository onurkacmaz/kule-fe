// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "../../../messages/en.json";
import { MonitorStatusBadge, type MonitorState } from "./status";
import type { Monitor } from "@/lib/api/types";

function renderBadge(state: MonitorState, type?: Monitor["type"]) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <MonitorStatusBadge state={state} type={type} />
    </NextIntlClientProvider>,
  );
}

describe("MonitorStatusBadge", () => {
  it("reads Listening for an incoming-alerts monitor that has not received an alert", () => {
    renderBadge("pending", "inbound");

    expect(screen.getByText("Listening")).toBeInTheDocument();
  });

  it("keeps Pending for other monitor types", () => {
    renderBadge("pending", "http");

    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("shows the real state once an incoming-alerts monitor has one", () => {
    renderBadge("down", "inbound");

    expect(screen.getByText("Down")).toBeInTheDocument();
  });
});
