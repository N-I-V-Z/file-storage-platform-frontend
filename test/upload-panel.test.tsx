import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UploadPanel } from "../src/features/files/components/upload-panel";
import { uploadFile } from "../src/features/files/api/upload.api";
import { ApiError } from "../src/lib/http/api-client";
import { folderKeys } from "../src/features/files/api/folders.keys";
import { uploadResumableFile } from "../src/features/files/api/resumable-upload.api";

vi.mock(
  "../src/features/files/api/resumable-upload.api",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../src/features/files/api/resumable-upload.api")
      >();
    return { ...actual, uploadResumableFile: vi.fn() };
  },
);

vi.mock("../src/features/files/api/upload.api", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../src/features/files/api/upload.api")
    >();
  return { ...actual, uploadFile: vi.fn() };
});

const projectId = "00000000-0000-4000-8000-000000000001";
const folderId = "00000000-0000-4000-8000-000000000002";
const folder = { id: folderId, name: "Ảnh sản phẩm" };
const sample = new File(["%PDF-1.7"], "note.pdf", { type: "application/pdf" });

function setup(selectedFolderId = folderId) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(folderKeys.list("user-a", projectId), [
    {
      ...folder,
      projectId,
      createdAt: "2026-11-20T00:00:00.000Z",
      updatedAt: "2026-11-20T00:00:00.000Z",
    },
  ]);
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <UploadPanel
        userId="user-a"
        projectId={projectId}
        folderId={selectedFolderId}
      />
    </QueryClientProvider>,
  );
  return invalidate;
}

describe("UploadPanel", () => {
  beforeEach(() => {
    vi.mocked(uploadFile).mockReset();
    vi.mocked(uploadResumableFile).mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows a safe error code and request ID for a failed upload", async () => {
    vi.mocked(uploadFile).mockRejectedValue(
      new ApiError(
        503,
        "Service unavailable",
        "SCAN_UNAVAILABLE",
        "74cdd0a3-e3e0-4528-a675-4527c2938025",
      ),
    );
    setup();
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample] },
    });
    expect(await screen.findByText(/SCAN_UNAVAILABLE/)).toBeInTheDocument();
    expect(
      screen.getByText(/74cdd0a3-e3e0-4528-a675-4527c2938025/),
    ).toBeInTheDocument();
  });

  it("refreshes usage while an upload is active and after cancellation", async () => {
    vi.mocked(uploadFile).mockImplementation(
      (_id, _file, _folder, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    const invalidate = setup();
    vi.useFakeTimers();
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample] },
    });
    const usageKey = ["projects", "usage", "user-a", projectId];
    expect(invalidate).toHaveBeenCalledWith({ queryKey: usageKey });
    const beforeTick = invalidate.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(invalidate.mock.calls.length).toBeGreaterThan(beforeTick);
    fireEvent.click(screen.getByRole("button", { name: "Hủy note.pdf" }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      invalidate.mock.calls.filter(
        ([options]) =>
          JSON.stringify(options?.queryKey) === JSON.stringify(usageKey),
      ).length,
    ).toBeGreaterThanOrEqual(3);
    const afterCancel = invalidate.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(invalidate.mock.calls.length).toBe(afterCancel);
  });

  it("accepts several files, reports progress, and refreshes file/usage queries", async () => {
    vi.mocked(uploadFile).mockImplementation(
      async (_id, _file, _folder, _signal, progress) => {
        progress(5, 10);
        return {
          id: "00000000-0000-4000-8000-000000000003",
          projectId,
          folderId,
          originalName: "note.pdf",
          contentType: "application/pdf",
          sizeBytes: 8,
          sha256: "a".repeat(64),
          status: "ready",
          createdAt: "2026-11-20T00:00:00.000Z",
        };
      },
    );
    const invalidate = setup();
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample, sample] },
    });
    await waitFor(() => expect(uploadFile).toHaveBeenCalledTimes(2));
    expect(uploadFile).toHaveBeenCalledWith(
      projectId,
      sample,
      folder,
      expect.any(AbortSignal),
      expect.any(Function),
    );
    expect(await screen.findAllByText("Đã tải lên")).toHaveLength(2);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["files", "list", "user-a", projectId],
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["projects", "usage", "user-a", projectId],
    });
  });

  it("keeps quota failures retryable", async () => {
    vi.mocked(uploadFile)
      .mockRejectedValueOnce(new ApiError(413, "Too large"))
      .mockResolvedValueOnce({
        id: "00000000-0000-4000-8000-000000000003",
        projectId,
        folderId,
        originalName: "note.pdf",
        contentType: "application/pdf",
        sizeBytes: 8,
        sha256: "a".repeat(64),
        status: "ready",
        createdAt: "2026-11-20T00:00:00.000Z",
      });
    setup();
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample] },
    });
    expect(await screen.findByText(/vượt hạn mức/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại note.pdf" }));
    expect(await screen.findByText("Đã tải lên")).toBeInTheDocument();
  });

  it("accepts dropped files and rejects unsupported types locally", async () => {
    setup();
    const file = new File(["x"], "note.txt", { type: "text/plain" });
    fireEvent.drop(screen.getByText(/Kéo thả tệp vào đây/).parentElement!, {
      dataTransfer: { files: [file] },
    });
    expect(
      await screen.findByText("Loại tệp chưa được hỗ trợ."),
    ).toBeInTheDocument();
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it("does not silently upload to the root when a selected folder is missing", async () => {
    setup("00000000-0000-4000-8000-000000000099");
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample] },
    });
    expect(
      await screen.findByText(/Không tìm thấy folder đã chọn/),
    ).toBeInTheDocument();
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it("aborts the request when the user cancels", async () => {
    const abort = vi.fn();
    vi.mocked(uploadFile).mockImplementation(
      (_id, _file, _folder, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            abort();
            reject(new DOMException("aborted", "AbortError"));
          });
        }),
    );
    setup();
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [sample] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hủy note.pdf" }));
    await waitFor(() => expect(abort).toHaveBeenCalledOnce());
    expect(await screen.findByText("Đã hủy tải lên.")).toBeInTheDocument();
  });

  it("queues uploads above two active requests", async () => {
    const resolvers: Array<
      (value: Awaited<ReturnType<typeof uploadFile>>) => void
    > = [];
    vi.mocked(uploadFile).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );
    setup();
    const files = [1, 2, 3].map(
      (number) =>
        new File(["%PDF-1.7"], `note-${number}.pdf`, {
          type: "application/pdf",
        }),
    );
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files },
    });
    expect(uploadFile).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Đang chờ")).toBeInTheDocument();
    resolvers[0]({
      id: "00000000-0000-4000-8000-000000000003",
      projectId,
      folderId,
      originalName: "note-1.pdf",
      contentType: "application/pdf",
      sizeBytes: 8,
      sha256: "a".repeat(64),
      status: "ready",
      createdAt: "2026-11-20T00:00:00.000Z",
    });
    await waitFor(() => expect(uploadFile).toHaveBeenCalledTimes(3));
  });

  it("can cancel a queued file before any request starts", async () => {
    vi.mocked(uploadFile).mockImplementation(() => new Promise(() => {}));
    setup();
    const files = [1, 2, 3].map(
      (number) =>
        new File(["%PDF-1.7"], `note-${number}.pdf`, {
          type: "application/pdf",
        }),
    );
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hủy note-3.pdf" }));
    expect(screen.getByText("Đã hủy tải lên.")).toBeInTheDocument();
    expect(uploadFile).toHaveBeenCalledTimes(2);
  });

  it("uses one-shot through 30 MiB and session upload above 30 MiB", async () => {
    vi.mocked(uploadFile).mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000003",
      projectId,
      folderId,
      originalName: "small.pdf",
      contentType: "application/pdf",
      sizeBytes: 30 * 1024 * 1024,
      sha256: "a".repeat(64),
      status: "ready",
      createdAt: "2026-12-11T00:00:00.000Z",
    });
    vi.mocked(uploadResumableFile).mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000004",
      fileId: "00000000-0000-4000-8000-000000000005",
      state: "ready",
      originalName: "large.pdf",
      contentType: "application/pdf",
      sizeBytes: 30 * 1024 * 1024 + 1,
      offsetBytes: 30 * 1024 * 1024 + 1,
      partSizeBytes: 4 * 1024 * 1024,
      expiresAt: "2026-12-12T00:00:00.000Z",
      parts: [],
    });
    setup();
    const small = new File([new Uint8Array(30 * 1024 * 1024)], "small.pdf", {
      type: "application/pdf",
    });
    const large = new File(
      [new Uint8Array(30 * 1024 * 1024 + 1)],
      "large.pdf",
      { type: "application/pdf" },
    );
    fireEvent.change(screen.getByLabelText(/Tải tệp vào/), {
      target: { files: [small, large] },
    });
    await waitFor(() => expect(uploadFile).toHaveBeenCalledOnce());
    await waitFor(() => expect(uploadResumableFile).toHaveBeenCalledOnce());
    expect(vi.mocked(uploadFile).mock.calls[0][1].name).toBe("small.pdf");
    expect(vi.mocked(uploadResumableFile).mock.calls[0][1].name).toBe(
      "large.pdf",
    );
  });
});
