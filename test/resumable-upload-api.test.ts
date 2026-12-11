import { describe, expect, it, vi } from "vitest";
import { ApiClient } from "../src/lib/http/api-client";
import { uploadResumableFile } from "../src/features/files/api/resumable-upload.api";

const projectId = "00000000-0000-4000-8000-000000000001";
const sessionId = "00000000-0000-4000-8000-000000000002";
const fileId = "00000000-0000-4000-8000-000000000003";
const MB = 1024 * 1024;

function response(status: number, data: unknown, headers?: HeadersInit) {
  return new Response(
    status === 204
      ? null
      : JSON.stringify({
          success: true,
          data,
          timestamp: "2026-12-11T00:00:00.000Z",
        }),
    { status, headers },
  );
}

describe("resumable upload", () => {
  it("sends a 50 MB file as 4 MiB parts, then polls until ready", async () => {
    const size = 50 * MB;
    const session = {
      id: sessionId,
      fileId,
      state: "uploading",
      originalName: "archive.zip",
      contentType: "application/zip",
      sizeBytes: size,
      offsetBytes: 0,
      partSizeBytes: 4 * MB,
      expiresAt: "2026-12-12T00:00:00.000Z",
      parts: [],
    };
    let offset = 0;
    let polls = 0;
    const calls: Array<{
      method: string;
      url: string;
      body?: BodyInit | null;
      headers: Headers;
    }> = [];
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      const method = init.method ?? "GET";
      calls.push({
        method,
        url,
        body: init.body,
        headers: new Headers(init.headers),
      });
      if (method === "POST" && url.endsWith("upload-sessions"))
        return response(201, session);
      if (method === "PUT") {
        offset += (init.body as Blob).size;
        return response(204, null, { "Upload-Offset": String(offset) });
      }
      if (method === "POST" && url.endsWith("complete"))
        return response(
          202,
          { id: sessionId, state: "processing" },
          { "Retry-After": "0" },
        );
      if (method === "GET") {
        polls++;
        return response(200, {
          ...session,
          offsetBytes: offset,
          state: "ready",
          file: {
            id: fileId,
            projectId,
            folderId: null,
            originalName: "archive.zip",
            contentType: "application/zip",
            sizeBytes: size,
            sha256: "a".repeat(64),
            status: "ready",
            createdAt: "2026-12-11T00:00:00.000Z",
          },
        });
      }
      throw new Error(`Unexpected ${method} ${url}`);
    });
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("secret");
    const file = new File([new Uint8Array(size)], "archive.zip", {
      type: "application/zip",
    });
    await uploadResumableFile(
      projectId,
      file,
      undefined,
      new AbortController().signal,
      vi.fn(),
      client,
    );
    const parts = calls.filter((call) => call.method === "PUT");
    expect(parts).toHaveLength(13);
    expect(parts[0].body).toHaveProperty("size", 4 * MB);
    expect(parts.at(-1)?.body).toHaveProperty("size", 2 * MB);
    expect(parts[0].headers.get("Content-Type")).toBe(
      "application/octet-stream",
    );
    expect(parts[0].headers.get("X-Content-SHA256")).toMatch(/^[0-9a-f]{64}$/);
    expect(parts[0].headers.get("Authorization")).toBe("Bearer secret");
    expect(polls).toBeGreaterThan(0);
  });

  it("checks the server offset after a lost acknowledgement", async () => {
    const size = 5 * MB;
    let puts = 0;
    let gets = 0;
    let firstHash = "";
    let completed = false;
    const session = {
      id: sessionId,
      fileId,
      state: "uploading",
      originalName: "archive.zip",
      contentType: "application/zip",
      sizeBytes: size,
      offsetBytes: 0,
      partSizeBytes: 4 * MB,
      expiresAt: "2026-12-12T00:00:00.000Z",
      parts: [],
    };
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === "POST" && url.endsWith("upload-sessions"))
        return response(201, session);
      if (init.method === "PUT") {
        puts++;
        if (puts === 1) {
          firstHash = new Headers(init.headers).get("X-Content-SHA256")!;
          throw new TypeError("lost response");
        }
        return response(204, null, { "Upload-Offset": String(size) });
      }
      if (!init.method || init.method === "GET") {
        gets++;
        return response(200, {
          ...session,
          state: completed ? "ready" : "uploading",
          offsetBytes: completed ? size : 4 * MB,
          parts: [{ number: 0, sizeBytes: 4 * MB, sha256: firstHash }],
          ...(completed
            ? {
                file: {
                  id: fileId,
                  projectId,
                  folderId: null,
                  originalName: "archive.zip",
                  contentType: "application/zip",
                  sizeBytes: size,
                  sha256: "a".repeat(64),
                  status: "ready",
                  createdAt: "2026-12-11T00:00:00.000Z",
                },
              }
            : {}),
        });
      }
      if (init.method === "POST") {
        completed = true;
        return response(202, { id: sessionId, state: "processing" });
      }
      throw new Error(`Unexpected ${url}`);
    });
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("secret");
    const file = new File([new Uint8Array(size)], "archive.zip", {
      type: "application/zip",
    });
    await expect(
      uploadResumableFile(
        projectId,
        file,
        undefined,
        new AbortController().signal,
        vi.fn(),
        client,
      ),
    ).resolves.toMatchObject({ state: "ready" });
    expect(gets).toBeGreaterThan(0);
    expect(puts).toBe(2);
  });

  it("rejects a different file before resuming an existing session", async () => {
    const fetcher = vi.fn(async () =>
      response(200, {
        id: sessionId,
        fileId,
        state: "uploading",
        originalName: "expected.zip",
        contentType: "application/zip",
        sizeBytes: 5 * MB,
        offsetBytes: 4 * MB,
        partSizeBytes: 4 * MB,
        expiresAt: "2026-12-12T00:00:00.000Z",
        parts: [],
      }),
    );
    const client = new ApiClient(
      "http://localhost/api/v1",
      fetcher as typeof fetch,
    );
    client.setAccessToken("secret");
    const wrong = new File([new Uint8Array(5 * MB)], "wrong.zip", {
      type: "application/zip",
    });
    await expect(
      uploadResumableFile(
        projectId,
        wrong,
        undefined,
        new AbortController().signal,
        vi.fn(),
        client,
        sessionId,
      ),
    ).rejects.toThrow(/không khớp/);
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
