import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FolderNavigator } from "../src/features/files/components/folder-navigator";
import {
  createFolder,
  deleteFolder,
  listFolders,
  renameFolder,
} from "../src/features/files/api/folders.api";
import { ApiError } from "../src/lib/http/api-client";

vi.mock("../src/features/files/api/folders.api", () => ({
  listFolders: vi.fn(),
  createFolder: vi.fn(),
  renameFolder: vi.fn(),
  deleteFolder: vi.fn(),
}));

const projectId = "00000000-0000-4000-8000-000000000001";
const folder = {
  id: "00000000-0000-4000-8000-000000000002",
  projectId,
  name: "Media",
  createdAt: "2026-11-20T00:00:00.000Z",
  updatedAt: "2026-11-20T00:00:00.000Z",
};

function setup(onSelect = vi.fn(), selectedId?: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <FolderNavigator
        userId="user-a"
        projectId={projectId}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    </QueryClientProvider>,
  );
  return onSelect;
}

describe("FolderNavigator", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
    vi.mocked(listFolders).mockReset().mockResolvedValue([folder]);
    vi.mocked(createFolder).mockReset().mockResolvedValue(folder);
    vi.mocked(renameFolder).mockReset().mockResolvedValue(folder);
    vi.mocked(deleteFolder).mockReset().mockResolvedValue();
  });
  afterEach(cleanup);

  it("keeps special locations visible while the folder group is collapsed", async () => {
    setup();
    const group = await screen.findByRole("button", { name: /Thư mục/ });
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByRole("button", { name: "Media" })).toBeVisible();
    fireEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("button", { name: "Media" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tất cả" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Chưa phân loại" }),
    ).toBeVisible();
  });

  it("selects root or a folder and validates a new name", async () => {
    const onSelect = setup();
    fireEvent.click(screen.getByRole("button", { name: "Chưa phân loại" }));
    expect(onSelect).toHaveBeenCalledWith("root");
    fireEvent.click(await screen.findByRole("button", { name: "Media" }));
    expect(onSelect).toHaveBeenCalledWith(folder.id);
    fireEvent.click(screen.getByRole("button", { name: /Tạo folder/ }));
    expect(
      screen.getByRole("dialog", { name: "Tạo folder mới" }),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText("Tên folder mới"), {
      target: { value: "../bad" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu folder" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "không được chứa",
    );
    expect(createFolder).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Tên folder mới"), {
      target: { value: "Assets" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu folder" }));
    await waitFor(() =>
      expect(createFolder).toHaveBeenCalledWith(projectId, { name: "Assets" }),
    );
  });

  it("renames, and requires confirmation before delete", async () => {
    setup();
    fireEvent.click(
      await screen.findByRole("button", { name: "Đổi tên Media" }),
    );
    expect(screen.getByLabelText("Tên folder").closest("nav")).not.toBeNull();
    fireEvent.change(screen.getByLabelText("Tên folder"), {
      target: { value: "Assets" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu folder" }));
    await waitFor(() =>
      expect(renameFolder).toHaveBeenCalledWith(projectId, folder.id, {
        name: "Assets",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Xóa Media" }));
    expect(deleteFolder).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Xóa thư mục?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));
    await waitFor(() =>
      expect(deleteFolder).toHaveBeenCalledWith(projectId, folder.id),
    );
  });

  it("keeps the selected folder after its row refreshes from the server", async () => {
    const onSelect = vi.fn();
    const renamed = { ...folder, name: "Assets" };
    vi.mocked(renameFolder).mockResolvedValue(renamed);
    vi.mocked(listFolders)
      .mockResolvedValueOnce([folder])
      .mockResolvedValue([renamed]);
    setup(onSelect, folder.id);
    fireEvent.click(
      await screen.findByRole("button", { name: "Đổi tên Media" }),
    );
    fireEvent.change(screen.getByLabelText("Tên folder"), {
      target: { value: "Assets" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu folder" }));
    expect(
      await screen.findByRole("button", { name: "Assets" }),
    ).toHaveAttribute("aria-current", "page");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes the delete dialog without deleting and restores focus", async () => {
    setup();
    const deleteButton = await screen.findByRole("button", {
      name: "Xóa Media",
    });
    fireEvent.click(deleteButton);
    fireEvent.click(screen.getByRole("button", { name: "Hủy xóa" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Xóa thư mục?" })).toBeNull(),
    );
    expect(deleteFolder).not.toHaveBeenCalled();
    expect(deleteButton).toHaveFocus();
  });

  it("explains nonempty-folder deletion conflicts and keeps retry available", async () => {
    vi.mocked(deleteFolder).mockRejectedValue(new ApiError(409, "Conflict"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Xóa Media" }));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Folder còn tệp",
    );
    expect(screen.getByRole("button", { name: "Xác nhận xóa" })).toBeEnabled();
  });
});
