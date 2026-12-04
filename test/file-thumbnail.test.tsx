import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileThumbnail } from "../src/features/files/components/file-thumbnail";
import { fetchThumbnail } from "../src/features/files/api/thumbnail.api";

vi.mock("../src/features/files/api/thumbnail.api", () => ({
  fetchThumbnail: vi.fn(),
  ThumbnailPendingError: class ThumbnailPendingError extends Error {},
}));

const file = {
  id: "00000000-0000-4000-8000-000000000003",
  projectId: "00000000-0000-4000-8000-000000000001",
  folderId: null,
  originalName: "photo.png",
  contentType: "image/png" as const,
  sizeBytes: "1024",
  sha256: "a".repeat(64),
  status: "ready" as const,
  createdAt: "2026-11-20T00:00:00.000Z",
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(fetchThumbnail).mockReset();
});

describe("FileThumbnail", () => {
  it("loads an image and revokes its blob URL when removed", async () => {
    const create = vi.fn(() => "blob:test-thumbnail");
    const revoke = vi.fn();
    vi.stubGlobal(
      "URL",
      Object.assign(class extends URL {}, {
        createObjectURL: create,
        revokeObjectURL: revoke,
      }),
    );
    vi.mocked(fetchThumbnail).mockResolvedValue(
      new Blob(["webp"], { type: "image/webp" }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const view = render(
      <QueryClientProvider client={client}>
        <FileThumbnail userId="user-a" projectId={file.projectId} file={file} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(fetchThumbnail).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    view.unmount();
    expect(revoke).toHaveBeenCalledWith("blob:test-thumbnail");
  });
});
