// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";

const calls = vi.hoisted(() => ({ api: [] as string[] }));

vi.mock("@/components/auth/alternative-sign-in", () => ({ usePasskeysSupported: () => false }));
vi.mock("@/lib/api/client", () => ({
  api: async (path: string) => {
    calls.api.push(path);
    if (path === "/auth/confirm/methods") return { data: { methods: ["password", "email_code"] } };
    return { data: {} };
  },
}));

import { ConfirmIdentityDialog } from "./confirm-identity-dialog";

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <ConfirmIdentityDialog open onConfirmed={() => {}} onCancel={() => {}} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const t = en.auth.confirmIdentity;

describe("ConfirmIdentityDialog", () => {
  beforeEach(() => {
    calls.api = [];
    // input-otp measures the page; jsdom has no layout.
    document.elementFromPoint = () => null;
  });

  it("offers to send a code again after the person switched away and back", async () => {
    renderDialog();

    fireEvent.click(await screen.findByRole("button", { name: t.use.email_code }));
    fireEvent.click(screen.getByRole("button", { name: t.sendCode }));
    await screen.findByText(t.codeSent);

    fireEvent.click(screen.getByRole("button", { name: t.use.password }));
    fireEvent.click(screen.getByRole("button", { name: t.use.email_code }));

    expect(screen.getByRole("button", { name: t.sendCode })).toBeInTheDocument();
    expect(screen.queryByText(t.codeSent)).not.toBeInTheDocument();
  });
});
