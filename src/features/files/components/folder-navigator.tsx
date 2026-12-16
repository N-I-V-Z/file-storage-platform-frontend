"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, FolderOpen, Folders, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/http/api-client";
import { deleteFolder } from "../api/folders.api";
import { folderKeys } from "../api/folders.keys";
import { useFolders } from "../hooks/use-folders";
import type { Folder as ProjectFolder } from "../schemas/folders.schemas";
import {
  FolderCreateDialog,
  FOLDER_DIALOG_CLASS,
} from "./folder-create-dialog";
import {
  FolderRow,
  FOLDER_SELECT_CLASS,
  FOLDER_ICON_CLASS,
} from "./folder-row";

type FolderSelection = string | undefined;

export function FolderNavigator({
  userId,
  projectId,
  selectedId,
  onSelect,
}: {
  userId: string;
  projectId: string;
  selectedId: FolderSelection;
  onSelect: (id: FolderSelection) => void;
}) {
  const queryClient = useQueryClient();
  const foldersQuery = useFolders(userId, projectId);
  const [creating, setCreating] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [foldersExpanded, setFoldersExpanded] = useState(true);
  const [actionError, setActionError] = useState("");
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const createTriggerRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (confirmId && !dialog.open) dialog.showModal();
    if (!confirmId && dialog.open) dialog.close();
  }, [confirmId]);
  const deleteMutation = useMutation({
    mutationFn: (folderId: string) => deleteFolder(projectId, folderId),
    onSuccess: async (_, folderId) => {
      if (selectedId === folderId) onSelect("root");
      setConfirmId(null);
      await queryClient.invalidateQueries({
        queryKey: folderKeys.list(userId, projectId),
      });
    },
  });

  function start() {
    setActionError("");
    setConfirmId(null);
    setCreating(true);
  }

  async function remove(id: string) {
    setActionError("");
    try {
      await deleteMutation.mutateAsync(id);
    } catch (error) {
      setActionError(
        error instanceof ApiError && error.status === 409
          ? "Folder còn tệp nên chưa thể xóa."
          : error instanceof ApiError
            ? error.message
            : "Không thể xóa folder. Vui lòng thử lại.",
      );
    }
  }

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-4.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="m-0 text-[13px] font-semibold">Folder</h4>
        <button
          type="button"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          onClick={(event) => {
            createTriggerRef.current = event.currentTarget;
            start();
          }}
        >
          <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
          Tạo folder
        </button>
      </div>
      <nav
        aria-label="Lọc theo folder"
        className="mt-3.5 flex flex-col gap-0.5"
      >
        <button
          type="button"
          className={FOLDER_SELECT_CLASS}
          aria-current={selectedId === undefined ? "page" : undefined}
          onClick={() => onSelect(undefined)}
        >
          <Folders
            size={17}
            strokeWidth={1.5}
            aria-hidden="true"
            className={FOLDER_ICON_CLASS}
          />
          <span className="truncate">Tất cả</span>
        </button>
        <button
          type="button"
          className={FOLDER_SELECT_CLASS}
          aria-current={selectedId === "root" ? "page" : undefined}
          onClick={() => onSelect("root")}
        >
          <FolderOpen
            size={17}
            strokeWidth={1.5}
            aria-hidden="true"
            className={FOLDER_ICON_CLASS}
          />
          <span className="truncate">Chưa phân loại</span>
        </button>
        <div className="my-2 h-px bg-slate-200" aria-hidden="true" />
        <button
          type="button"
          className="flex min-h-8.5 w-full items-center gap-2 rounded-md px-2 text-left text-xs font-semibold text-slate-500 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          aria-expanded={foldersExpanded}
          aria-controls="project-folder-list"
          onClick={() => setFoldersExpanded((current) => !current)}
        >
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className={`shrink-0 transition-transform duration-150 ${foldersExpanded ? "rotate-0" : "-rotate-90"}`}
          />
          <span>Thư mục</span>
          {foldersQuery.data ? (
            <span
              className="ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-500"
              aria-label={`${foldersQuery.data.length} thư mục`}
            >
              {foldersQuery.data.length}
            </span>
          ) : null}
        </button>
        <div
          id="project-folder-list"
          className={`ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-slate-300 pl-3.5 max-sm:max-h-[260px] max-sm:overflow-y-auto ${foldersExpanded ? "" : "!hidden"}`}
          hidden={!foldersExpanded}
        >
          {foldersQuery.data?.map((folder) => (
            <FolderRow
              key={folder.id}
              folder={folder}
              projectId={projectId}
              userId={userId}
              selectedId={selectedId}
              onSelect={onSelect}
              onDeleteRequest={(
                target: ProjectFolder,
                trigger: HTMLButtonElement,
              ) => {
                deleteTriggerRef.current = trigger;
                setActionError("");
                setConfirmId(target.id);
              }}
            />
          ))}
          {foldersQuery.data?.length === 0 ? (
            <p className="m-2 text-xs text-slate-500">Chưa có thư mục nào.</p>
          ) : null}
        </div>
      </nav>
      {foldersQuery.isPending ? (
        <p role="status" className="mt-2.5 text-xs text-slate-500">
          Đang tải folder...
        </p>
      ) : null}
      {foldersQuery.isError ? (
        <p role="alert" className="mt-2.5 text-xs text-slate-500">
          Không thể tải folder.{" "}
          <button
            type="button"
            className={uiStyles.textAction}
            onClick={() => void foldersQuery.refetch()}
          >
            Thử lại
          </button>
        </p>
      ) : null}
      {creating ? (
        <FolderCreateDialog
          projectId={projectId}
          userId={userId}
          onClose={() => {
            setCreating(false);
            createTriggerRef.current?.focus();
          }}
        />
      ) : null}
      <dialog
        ref={confirmDialogRef}
        className={FOLDER_DIALOG_CLASS}
        aria-labelledby="folder-delete-title"
        aria-describedby="folder-delete-description"
        onClose={() => {
          setConfirmId(null);
          setActionError("");
          deleteTriggerRef.current?.focus();
        }}
      >
        <div className="grid size-10 place-items-center rounded-lg bg-rose-50 text-rose-700">
          <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h4
          id="folder-delete-title"
          className="mb-2 mt-4 text-lg font-semibold"
        >
          Xóa thư mục?
        </h4>
        <p
          id="folder-delete-description"
          className="text-[13px] leading-normal text-slate-500"
        >
          Xóa folder “
          {foldersQuery.data?.find((folder) => folder.id === confirmId)?.name}”?
          Chỉ folder trống mới xóa được.
        </p>
        {confirmId && actionError ? (
          <p role="alert" className="mt-3 text-[13px] text-rose-700">
            {actionError}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2.5 [&_button]:min-h-9.5 [&_button]:px-3.5 [&_button]:text-xs">
          <button
            type="button"
            className={uiStyles.buttonOutline}
            autoFocus
            onClick={() => setConfirmId(null)}
          >
            Hủy xóa
          </button>
          <button
            type="button"
            className={uiStyles.buttonDanger}
            disabled={deleteMutation.isPending}
            onClick={() => confirmId && void remove(confirmId)}
          >
            Xác nhận xóa
          </button>
        </div>
      </dialog>
    </div>
  );
}
