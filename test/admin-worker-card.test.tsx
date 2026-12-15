import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminWorkerCard } from "../src/features/admin/components/admin-worker-card";
import { getAdminOperations } from "../src/features/admin/api/admin.api";

vi.mock("../src/features/admin/api/admin.api", () => ({
  getAdminOperations: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function show() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <AdminWorkerCard userId="admin" />
    </QueryClientProvider>,
  );
}

const operations = {
  diskFreeBytes: "1000",
  minDiskFreeBytes: "100",
  temporaryBytes: "0",
  temporaryFiles: 0,
  temporaryTruncated: false,
  activeUploads: 0,
  activeDownloads: 0,
  processRssBytes: "1000",
  processUptimeSeconds: 100,
  thumbnailWorker: "up" as const,
  thumbnailPendingOverFiveMinutes: 0,
  thumbnailFailed: 0,
};

it("shows worker health and counts without identifiers", async () => {
  vi.mocked(getAdminOperations).mockResolvedValue(operations);
  show();
  expect(await screen.findByText("Đang hoạt động")).toBeInTheDocument();
  expect(screen.getByText(/Chờ quá 5 phút/)).toBeInTheDocument();
  expect(screen.getByText(/Thất bại/)).toBeInTheDocument();
  expect(
    screen.queryByText(/fileId|storageRoot|token/i),
  ).not.toBeInTheDocument();
});

it("warns when state is unknown and offers retry on error", async () => {
  vi.mocked(getAdminOperations).mockResolvedValueOnce({
    ...operations,
    thumbnailWorker: "unknown",
  });
  show();
  expect(await screen.findByText("Chưa xác định")).toBeInTheDocument();
  vi.mocked(getAdminOperations).mockRejectedValueOnce(new Error("offline"));
  fireEvent.click(
    screen.getByRole("button", { name: "Làm mới trạng thái worker" }),
  );
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument(),
  );
});
