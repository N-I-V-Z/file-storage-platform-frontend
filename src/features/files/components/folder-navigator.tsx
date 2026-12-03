"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  Folder,
  FolderOpen,
  Folders,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/src/lib/http/api-client";
import { createFolder, deleteFolder, renameFolder } from "../api/folders.api";
import { folderKeys } from "../api/folders.keys";
import { useFolders } from "../hooks/use-folders";
import {
  folderFormSchema,
  type FolderFormValues,
} from "../schemas/folders.schemas";

type FolderSelection = string | undefined;
const FOLDER_SELECT_CLASS =
  "group/select relative flex min-h-9.5 w-full min-w-0 items-center gap-2.5 rounded-lg border-l-2 border-transparent px-2.5 text-left text-[13px] text-slate-900 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-[current=page]:border-blue-600 aria-[current=page]:bg-blue-50 aria-[current=page]:font-semibold aria-[current=page]:text-blue-600";
const FOLDER_ICON_CLASS =
  "shrink-0 text-slate-500 group-aria-[current=page]/select:text-blue-600";
const FOLDER_ACTION_CLASS =
  "inline-flex size-8.5 items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const FOLDER_INPUT_CLASS =
  "min-h-9.5 w-full rounded-md border border-slate-300 px-2.5 text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-200";
const FOLDER_DIALOG_CLASS =
  "m-auto max-h-[calc(100dvh-32px)] w-[min(420px,calc(100%-32px))] max-w-none overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/40";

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
  const [mode, setMode] = useState<"create" | "rename" | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [foldersExpanded, setFoldersExpanded] = useState(true);
  const [actionError, setActionError] = useState("");
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const createTriggerRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;
    if (mode === "create" && !dialog.open) dialog.showModal();
    if (mode !== "create" && dialog.open) dialog.close();
  }, [mode]);
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (confirmId && !dialog.open) dialog.showModal();
    if (!confirmId && dialog.open) dialog.close();
  }, [confirmId]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FolderFormValues>({
    resolver: zodResolver(folderFormSchema),
    defaultValues: { name: "" },
  });
  const saveMutation = useMutation({
    mutationFn: (values: FolderFormValues) =>
      mode === "rename" && targetId
        ? renameFolder(projectId, targetId, values)
        : createFolder(projectId, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: folderKeys.list(userId, projectId),
      });
      setMode(null);
      setTargetId(null);
      reset();
    },
  });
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

  function start(mode: "create" | "rename", id?: string, name = "") {
    setActionError("");
    setConfirmId(null);
    setMode(mode);
    setTargetId(id ?? null);
    reset({ name });
  }

  async function save(values: FolderFormValues) {
    setActionError("");
    try {
      await saveMutation.mutateAsync(values);
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Không thể lưu folder. Vui lòng thử lại.",
      );
    }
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
            start("create");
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
            <div
              className="group/folder flex min-w-0 items-center gap-1"
              key={folder.id}
            >
              {mode === "rename" && targetId === folder.id ? (
                <form
                  className="grid w-full grid-cols-[minmax(0,1fr)_32px_32px] items-center gap-1 py-0.5"
                  noValidate
                  onSubmit={handleSubmit(save)}
                >
                  <input
                    autoFocus
                    className={FOLDER_INPUT_CLASS}
                    aria-label="Tên folder"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name ? "folder-name-error" : undefined
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setMode(null);
                        setActionError("");
                      }
                    }}
                    {...register("name")}
                  />
                  <button
                    type="submit"
                    className={FOLDER_ACTION_CLASS}
                    aria-label="Lưu folder"
                    title="Lưu folder"
                    disabled={saveMutation.isPending}
                  >
                    <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={FOLDER_ACTION_CLASS}
                    aria-label="Hủy đổi tên"
                    title="Hủy đổi tên"
                    onClick={() => {
                      setMode(null);
                      setActionError("");
                    }}
                  >
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  {errors.name ? (
                    <p
                      id="folder-name-error"
                      role="alert"
                      className="col-span-full mt-0.5 text-xs text-rose-700"
                    >
                      {errors.name.message}
                    </p>
                  ) : null}
                  {actionError ? (
                    <p
                      role="alert"
                      className="col-span-full mt-0.5 text-xs text-rose-700"
                    >
                      {actionError}
                    </p>
                  ) : null}
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className={`${FOLDER_SELECT_CLASS} flex-1`}
                    aria-current={selectedId === folder.id ? "page" : undefined}
                    onClick={() => onSelect(folder.id)}
                  >
                    <Folder
                      size={17}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={FOLDER_ICON_CLASS}
                    />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <div className="pointer-events-none flex shrink-0 gap-0.5 opacity-0 transition-opacity duration-150 group-hover/folder:pointer-events-auto group-hover/folder:opacity-100 group-focus-within/folder:pointer-events-auto group-focus-within/folder:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100">
                    <button
                      type="button"
                      className={FOLDER_ACTION_CLASS}
                      aria-label={`Đổi tên ${folder.name}`}
                      title={`Đổi tên ${folder.name}`}
                      onClick={() => start("rename", folder.id, folder.name)}
                    >
                      <Pencil size={15} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={FOLDER_ACTION_CLASS}
                      aria-label={`Xóa ${folder.name}`}
                      title={`Xóa ${folder.name}`}
                      onClick={(event) => {
                        deleteTriggerRef.current = event.currentTarget;
                        setMode(null);
                        setActionError("");
                        setConfirmId(folder.id);
                      }}
                    >
                      <Trash2 size={15} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </div>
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
      <dialog
        ref={createDialogRef}
        className={FOLDER_DIALOG_CLASS}
        aria-labelledby="folder-create-title"
        onClose={() => {
          setMode(null);
          setActionError("");
          createTriggerRef.current?.focus();
        }}
      >
        <h4 id="folder-create-title" className="mb-5 text-lg font-semibold">
          Tạo folder mới
        </h4>
        {mode === "create" ? (
          <form noValidate onSubmit={handleSubmit(save)}>
            <label
              htmlFor="folder-name"
              className="mb-2 block text-xs font-semibold"
            >
              Tên folder mới
            </label>
            <input
              id="folder-name"
              autoFocus
              className={FOLDER_INPUT_CLASS}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "folder-name-error" : undefined}
              {...register("name")}
            />
            {errors.name ? (
              <p
                id="folder-name-error"
                role="alert"
                className="mt-2 text-xs text-rose-700"
              >
                {errors.name.message}
              </p>
            ) : null}
            {actionError ? (
              <p role="alert" className="mt-2 text-xs text-rose-700">
                {actionError}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-end gap-2.5 [&_button]:min-h-9.5 [&_button]:px-3.5 [&_button]:text-xs">
              <button
                type="button"
                className={uiStyles.buttonOutline}
                onClick={() => setMode(null)}
              >
                Hủy
              </button>
              <button
                type="submit"
                className={uiStyles.buttonPrimary}
                disabled={saveMutation.isPending}
              >
                Lưu folder
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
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
