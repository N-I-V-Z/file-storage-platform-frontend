import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WebhookPanel } from "../src/features/webhooks/components/webhook-panel";
import {
  configureWebhook,
  getWebhook,
  listWebhookDeliveries,
  revokeWebhook,
} from "../src/features/webhooks/api/webhooks.api";

vi.mock("../src/features/webhooks/api/webhooks.api", () => ({
  configureWebhook: vi.fn(),
  getWebhook: vi.fn(),
  listWebhookDeliveries: vi.fn(),
  revokeWebhook: vi.fn(),
}));
const projectId = "00000000-0000-4000-8000-000000000001";
const endpoint = {
  id: "00000000-0000-4000-8000-000000000002",
  projectId,
  url: "https://example.com/events",
  events: ["file.ready"] as ["file.ready"],
  createdAt: "2026-12-17T00:00:00.000Z",
  updatedAt: "2026-12-17T00:00:00.000Z",
};

function show() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <WebhookPanel userId="user-a" projectId={projectId} />
    </QueryClientProvider>,
  );
  return { client, ...view };
}

describe("WebhookPanel", () => {
  beforeEach(() => {
    vi.mocked(getWebhook).mockReset().mockResolvedValue(null);
    vi.mocked(listWebhookDeliveries).mockReset().mockResolvedValue([]);
    vi.mocked(configureWebhook).mockReset();
    vi.mocked(revokeWebhook).mockReset().mockResolvedValue();
  });

  it("shows a new secret once and keeps it out of endpoint metadata", async () => {
    vi.mocked(configureWebhook).mockResolvedValue({
      ...endpoint,
      secret: "whsec_test",
    });
    const { client } = show();
    fireEvent.click(
      await screen.findByRole("button", { name: "Thêm endpoint" }),
    );
    fireEvent.change(screen.getByLabelText("URL HTTPS"), {
      target: { value: endpoint.url },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu và cấp secret" }));
    expect(
      ((await screen.findByLabelText("Secret webhook")) as HTMLInputElement)
        .value,
    ).toBe("whsec_test");
    expect(configureWebhook).toHaveBeenCalledWith(projectId, {
      url: endpoint.url,
      events: ["file.ready", "upload.failed"],
    });
    fireEvent.click(screen.getByRole("button", { name: "Tôi đã lưu secret" }));
    await waitFor(() =>
      expect(screen.queryByLabelText("Secret webhook")).not.toBeInTheDocument(),
    );
    expect(
      JSON.stringify(
        client
          .getMutationCache()
          .getAll()
          .map((mutation) => mutation.state.data),
      ),
    ).not.toContain("whsec_test");
  });

  it("requires confirmation before revoking", async () => {
    vi.mocked(getWebhook).mockResolvedValue(endpoint);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Thu hồi" }));
    expect(revokeWebhook).not.toHaveBeenCalled();
    fireEvent.click(
      screen
        .getByRole("alertdialog")
        .querySelector("button:last-child") as HTMLButtonElement,
    );
    await waitFor(() => expect(revokeWebhook).toHaveBeenCalledWith(projectId));
  });
});
