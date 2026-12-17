import { describe, expect, it, vi } from "vitest";
import { ApiClient } from "../src/lib/http/api-client";
import {
  configureWebhook,
  getWebhook,
  revokeWebhook,
} from "../src/features/webhooks/api/webhooks.api";

const projectId = "00000000-0000-4000-8000-000000000001";
const endpoint = {
  id: "00000000-0000-4000-8000-000000000002",
  projectId,
  url: "https://example.com/events",
  events: ["file.ready"],
  createdAt: "2026-12-17T00:00:00.000Z",
  updatedAt: "2026-12-17T00:00:00.000Z",
};
const wrapped = (data: unknown) =>
  Response.json({ success: true, data, timestamp: "2026-12-17T00:00:00.000Z" });

describe("webhook API", () => {
  it("keeps the issued secret out of metadata reads", async () => {
    const client = new ApiClient(
      "http://localhost/api/v1",
      vi.fn(async () => wrapped(endpoint)) as typeof fetch,
    );
    await expect(getWebhook(projectId, client)).resolves.toEqual(endpoint);
    const leaked = new ApiClient(
      "http://localhost/api/v1",
      vi.fn(async () =>
        wrapped({ ...endpoint, secret: "whsec_leak" }),
      ) as typeof fetch,
    );
    await expect(getWebhook(projectId, leaked)).rejects.toMatchObject({
      status: 502,
    });
  });

  it("sends selected events and receives the one-time secret", async () => {
    const fetcher = vi.fn(async () =>
      wrapped({ ...endpoint, secret: "whsec_test" }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    await expect(
      configureWebhook(
        projectId,
        { url: endpoint.url, events: ["file.ready"] },
        client,
      ),
    ).resolves.toMatchObject({ secret: "whsec_test" });
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining(`/projects/${projectId}/webhooks`),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ url: endpoint.url, events: ["file.ready"] }),
      }),
    );
  });

  it("revokes the endpoint", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await revokeWebhook(
      projectId,
      new ApiClient("http://localhost/api/v1", fetcher as typeof fetch),
    );
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringMatching(/\/webhooks$/),
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
