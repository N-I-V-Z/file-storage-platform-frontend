import { describe, expect, it, vi } from "vitest";
import {
  ApiClient,
  ApiError,
  ApiUnavailableError,
} from "../src/lib/http/api-client";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const wrapped = (status: number, data: unknown) =>
  json(status, {
    success: true,
    data,
    timestamp: "2026-11-19T00:00:00.000Z",
  });

describe("ApiClient", () => {
  it.each([409, 422, 503])(
    "keeps API error code, request ID and retry delay for status %i",
    async (status) => {
      const fetcher = vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              success: false,
              requestId: "74cdd0a3-e3e0-4528-a675-4527c2938025",
              error: {
                code: "UPLOAD_SESSION_FAILED",
                message: "Failure",
                details: [],
              },
            }),
            {
              status,
              headers: {
                "Content-Type": "application/json",
                "Retry-After": "2",
              },
            },
          ),
      );
      const client = new ApiClient(
        "http://localhost/api/v1",
        fetcher as typeof fetch,
      );
      await expect(
        client.requestNoContent("/test", { method: "DELETE" }),
      ).rejects.toMatchObject({
        status,
        code: "UPLOAD_SESSION_FAILED",
        requestId: "74cdd0a3-e3e0-4528-a675-4527c2938025",
        retryAfterSeconds: 2,
      });
    },
  );

  it("uses the gateway header when a 502 has no JSON envelope", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response("<html>bad gateway</html>", {
          status: 502,
          headers: { "X-Request-Id": "ab8d3c40-fb43-45b0-9fca-2c5cd9241ec1" },
        }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    try {
      await client.requestRaw("/test", { method: "POST" });
      throw new Error("Expected request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 502,
        requestId: "ab8d3c40-fb43-45b0-9fca-2c5cd9241ec1",
      });
      expect((error as Error).message).not.toContain("<html>");
    }
  });

  it("falls back safely for malformed JSON errors", async () => {
    const client = new ApiClient(
      "http://localhost/api/v1",
      vi.fn(async () => new Response("{", { status: 502 })) as typeof fetch,
    );
    await expect(
      client.requestRaw("/test", { method: "POST" }),
    ).rejects.toMatchObject({
      status: 502,
      code: undefined,
      requestId: undefined,
    });
  });
  it("calls browser fetch with the global receiver", async () => {
    const fetcher: typeof fetch = function (this: unknown): Promise<Response> {
      if (this !== globalThis) throw new TypeError("Illegal invocation");
      return Promise.resolve(json(401, {}));
    };
    const client = new ApiClient("http://localhost/api/v1", fetcher);

    await expect(client.refresh()).resolves.toBe(false);
  });

  it("retries a temporary 503 during session restoration without clearing the session", async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(null, { status: 503, headers: { "Retry-After": "1" } }),
        )
        .mockResolvedValueOnce(wrapped(200, { accessToken: "fresh" }));
      const client = new ApiClient(
        "http://localhost/api/v1",
        fetcher as typeof fetch,
      );
      const lost = vi.fn();
      client.onSessionLost(lost);
      const refresh = client.refresh();
      await vi.runAllTimersAsync();
      await expect(refresh).resolves.toBe(true);
      expect(fetcher).toHaveBeenCalledTimes(2);
      expect(lost).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the session after repeated network failure", async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi
        .fn()
        .mockRejectedValue(new TypeError("Failed to fetch"));
      const client = new ApiClient(
        "http://localhost/api/v1",
        fetcher as typeof fetch,
      );
      const lost = vi.fn();
      client.onSessionLost(lost);
      client.setAccessToken("existing");
      const refresh = client.refresh();
      const result =
        expect(refresh).rejects.toBeInstanceOf(ApiUnavailableError);
      await vi.runAllTimersAsync();
      await result;
      expect(lost).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads enveloped register and login responses", async () => {
    const user = { id: "u1", email: "a@example.com", role: "USER" };
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith("/auth/register")
        ? wrapped(201, user)
        : wrapped(200, { accessToken: "fresh", user }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    const credentials = { email: user.email, password: "password123456" };
    await expect(client.register(credentials)).resolves.toEqual(user);
    await expect(client.login(credentials)).resolves.toEqual(user);
  });

  it("refreshes and retries me with enveloped responses", async () => {
    const user = { id: "u1", email: "a@example.com", role: "ADMIN" };
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input);
        if (path.endsWith("/auth/refresh"))
          return wrapped(200, { accessToken: "fresh", user });
        if (new Headers(init?.headers).get("Authorization") === "Bearer stale")
          return json(401, { success: false });
        return wrapped(200, user);
      },
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("stale");
    await expect(client.me()).resolves.toEqual(user);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("rejects an invalid success envelope instead of trusting nested data", async () => {
    const client = new ApiClient(
      "http://localhost/api/v1",
      vi.fn(async () =>
        json(200, {
          success: true,
          data: { id: "u1", email: "a@example.com" },
          timestamp: "not-a-date",
        }),
      ) as typeof fetch,
    );
    await expect(client.me()).rejects.toMatchObject({ status: 502 });
  });
  it("accepts a 204 mutation response without parsing JSON", async () => {
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) =>
        String(input).includes("/projects/") && init?.method === "DELETE"
          ? new Response(null, { status: 204 })
          : json(500, {}),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("access");

    await expect(
      client.requestNoContent("/projects/id", { method: "DELETE" }),
    ).resolves.toBeUndefined();
    expect(
      new Headers(fetcher.mock.calls[0]?.[1]?.headers).get("Authorization"),
    ).toBe("Bearer access");
  });
  it("rotates one refresh token for concurrent expired requests", async () => {
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input);
        const token = new Headers(init?.headers).get("Authorization");
        if (path.endsWith("/auth/refresh"))
          return wrapped(200, { accessToken: "fresh" });
        if (token === "Bearer stale") return json(401, {});
        return wrapped(200, { id: "u1", email: "a@example.com", role: "USER" });
      },
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("stale");

    await Promise.all([client.me(), client.me()]);

    expect(
      fetcher.mock.calls.filter(([path]) =>
        String(path).endsWith("/auth/refresh"),
      ),
    ).toHaveLength(1);
    expect(
      fetcher.mock.calls.filter(
        ([, init]) =>
          new Headers(init?.headers).get("Authorization") === "Bearer fresh",
      ),
    ).toHaveLength(2);
  });

  it("does not retry after failed refresh", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) =>
      String(input).endsWith("/auth/refresh") ? json(401, {}) : json(401, {}),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("stale");

    await expect(client.me()).rejects.toMatchObject({ status: 401 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("keeps the session when logout fails so the user can retry", async () => {
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) =>
        json(503, { path: String(input), method: init?.method }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("secret");

    await expect(client.logout()).rejects.toMatchObject({ status: 503 });
    await expect(client.me()).rejects.toMatchObject({ status: 503 });
    expect(
      new Headers(fetcher.mock.calls[1]?.[1]?.headers).get("Authorization"),
    ).toBe("Bearer secret");
  });

  it("refreshes an expired access token before logging out", async () => {
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input);
        const token = new Headers(init?.headers).get("Authorization");
        if (path.endsWith("/auth/refresh"))
          return wrapped(200, { accessToken: "fresh" });
        if (path.endsWith("/auth/logout") && token === "Bearer stale")
          return json(401, {});
        if (path.endsWith("/auth/logout") && token === "Bearer fresh")
          return new Response(null, { status: 204 });
        return json(500, {});
      },
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    const onSessionLost = vi.fn();
    client.onSessionLost(onSessionLost);
    client.setAccessToken("stale");

    await client.logout();

    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(onSessionLost).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed login responses without storing a token", async () => {
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) =>
        String(input).endsWith("/auth/login")
          ? json(200, { accessToken: "token", user: { id: "u1" } })
          : json(401, { method: init?.method }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );

    await expect(
      client.login({ email: "a@example.com", password: "password123456" }),
    ).rejects.toMatchObject({ status: 502 });
    await expect(client.me()).rejects.toMatchObject({ status: 401 });
    expect(
      new Headers(fetcher.mock.calls[1]?.[1]?.headers).has("Authorization"),
    ).toBe(false);
  });
});
