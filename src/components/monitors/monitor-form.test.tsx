// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import { MonitorForm } from "./monitor-form";

const { apiMock, usageMock } = vi.hoisted(() => ({
  apiMock: vi.fn(),
  usageMock: {
    min_interval_seconds: 300,
    regions: [],
    ping_available: true,
    browser_available: true,
    available_types: ["http", "heartbeat", "tcp", "dns", "ping", "smtp", "udp", "grpc", "browser"],
    features: { heartbeat_monitors: true, browser_checks: true },
  },
}));

vi.mock("@/lib/api/client", () => ({ api: apiMock, imageObjectUrl: vi.fn().mockResolvedValue("blob:screenshot") }));

beforeEach(() => {
  apiMock.mockReset();
  apiMock.mockResolvedValue({ data: { id: "monitor-1" } });
  usageMock.browser_available = true;
});

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/components/app/session-provider", () => ({
  useSession: () => ({ organization: { id: "org-1" }, isAdmin: true }),
}));

vi.mock("@/lib/queries", () => ({
  keys: { monitors: () => ["monitors"], usage: () => ["usage"] },
  useMonitoringUsage: () => ({ data: usageMock }),
  useNotificationChannels: () => ({ data: [], isPending: false }),
  useEscalationPolicies: () => ({ data: [] }),
  useMonitors: () => ({ data: { data: [] } }),
}));

function renderForm() {
  const client = new QueryClient();

  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={client}>
        <MonitorForm />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe("MonitorForm network types", () => {
  it("shows only the fields of the selected type", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /SMTP server/ }));
    expect(screen.getByText("Connection security")).toBeInTheDocument();
    expect(screen.getByText("STARTTLS")).toBeInTheDocument();
    expect(screen.queryByText("Payload (hex)")).not.toBeInTheDocument();
    expect(screen.queryByText("Service name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /UDP datagram/ }));
    expect(screen.getByText("Payload (hex)")).toBeInTheDocument();
    expect(screen.getByText("Expected response (hex)")).toBeInTheDocument();
    expect(screen.queryByText("Connection security")).not.toBeInTheDocument();
    expect(screen.queryByText("Service name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /gRPC health/ }));
    expect(screen.getByText("Service name")).toBeInTheDocument();
    expect(screen.getByText("Use TLS")).toBeInTheDocument();
    expect(screen.queryByText("Connection security")).not.toBeInTheDocument();
    expect(screen.queryByText("Payload (hex)")).not.toBeInTheDocument();
    expect(screen.queryByText("Expected response (hex)")).not.toBeInTheDocument();
  });

  it("offers the browser type only when the runner is available", async () => {
    usageMock.browser_available = false;
    const user = userEvent.setup();
    const first = renderForm();

    expect(screen.queryByRole("radio", { name: /Browser flow/ })).not.toBeInTheDocument();
    first.unmount();

    usageMock.browser_available = true;
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Browser flow/ }));
    expect(screen.getByRole("button", { name: "Add step" })).toBeInTheDocument();
    expect(screen.getByLabelText("Page URL")).toBeInTheDocument();
  });

  it("sends browser steps in the backend's field names", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Browser flow/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Checkout");
    await user.type(screen.getByRole("textbox", { name: "Page URL" }), "https://shop.example.com");
    await user.click(screen.getByRole("button", { name: "Add step" }));
    await user.type(screen.getByLabelText("Selector"), "#pay");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "browser",
      interval_seconds: 300,
      browser_steps: [
        { type: "goto", url: "https://shop.example.com" },
        { type: "click", selector: "#pay" },
      ],
    });
  });

  it("sends the backend field names for SMTP settings", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /SMTP server/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Mail server");
    await user.type(screen.getByRole("textbox", { name: "Host" }), "mail.example.com");
    await user.type(screen.getByRole("textbox", { name: "Port" }), "587");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "smtp",
      host: "mail.example.com",
      port: 587,
      smtp_security: "starttls",
    });
  });
});
