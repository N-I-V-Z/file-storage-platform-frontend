"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Folder as FolderIcon, Pencil, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/src/lib/http/api-client";
import { renameFolder } from "../api/folders.api";
import { folderKeys } from "../api/folders.keys";
import {
  folderFormSchema,
  type Folder,
  type FolderFormValues,
} from "../schemas/folders.schemas";

export const FOLDER_SELECT_CLASS =
  "group/select relative flex min-h-9.5 w-full min-w-0 items-center gap-2.5 rounded-lg border-l-2 border-transparent px-2.5 text-left text-[13px] text-slate-900 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-[current=page]:border-blue-600 aria-[current=page]:bg-blue-50 aria-[current=page]:font-semibold aria-[current=page]:text-blue-600";
export const FOLDER_ICON_CLASS =
  "shrink-0 text-slate-500 group-aria-[current=page]/select:text-blue-600";
export const FOLDER_ACTION_CLASS =
  "inline-flex size-8.5 items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
export const FOLDER_INPUT_CLASS =
  "min-h-9.5 w-full rounded-md border border-slate-300 px-2.5 text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-200";

export function FolderRow({
  folder,
  projectId,
  userId,
  selectedId,
  onSelect,
  onDeleteRequest,
}: {
  folder: Folder;
  projectId: string;
  userId: string;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onDeleteRequest: (folder: Folder, trigger: HTMLButtonElement) => void;
}) {
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [actionError, setActionError] = useState("");
  const renameTrigger = useRef<HTMLButtonElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FolderFormValues>({
    resolver: zodResolver(folderFormSchema),
    defaultValues: { name: folder.name },
  });
  const renameMutation = useMutation({
    mutationFn: (values: FolderFormValues) =>
      renameFolder(projectId, folder.id, values),
  });

  function closeRename() {
    setRenaming(false);
    setActionError("");
    renameTrigger.current?.focus();
  }

  async function save(values: FolderFormValues) {
    setActionError("");
    try {
      await renameMutation.mutateAsync(values);
      setRenaming(false);
      void queryClient.invalidateQueries({
        queryKey: folderKeys.list(userId, projectId),
      });
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Không thể lưu folder. Vui lòng thử lại.",
      );
    }
  }

  return (
    <div className="group/folder flex min-w-0 items-center gap-1">
      {renaming ? (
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
              errors.name ? `folder-name-error-${folder.id}` : undefined
            }
            onKeyDown={(event) => {
              if (event.key === "Escape") closeRename();
            }}
            {...register("name")}
          />
          <button
            type="submit"
            className={FOLDER_ACTION_CLASS}
            aria-label="Lưu folder"
            title="Lưu folder"
            disabled={renameMutation.isPending}
          >
            <Check size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={FOLDER_ACTION_CLASS}
            aria-label="Hủy đổi tên"
            title="Hủy đổi tên"
            onClick={closeRename}
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          {errors.name && (
            <p
              id={`folder-name-error-${folder.id}`}
              role="alert"
              className="col-span-full mt-0.5 text-xs text-rose-700"
            >
              {errors.name.message}
            </p>
          )}
          {actionError && (
            <p
              role="alert"
              className="col-span-full mt-0.5 text-xs text-rose-700"
            >
              {actionError}
            </p>
          )}
        </form>
      ) : (
        <>
          <button
            type="button"
            className={`${FOLDER_SELECT_CLASS} flex-1`}
            aria-current={selectedId === folder.id ? "page" : undefined}
            onClick={() => onSelect(folder.id)}
          >
            <FolderIcon
              size={17}
              strokeWidth={1.5}
              aria-hidden="true"
              className={FOLDER_ICON_CLASS}
            />
            <span className="truncate">{folder.name}</span>
          </button>
          <div className="pointer-events-none flex shrink-0 gap-0.5 opacity-0 transition-opacity duration-150 group-hover/folder:pointer-events-auto group-hover/folder:opacity-100 group-focus-within/folder:pointer-events-auto group-focus-within/folder:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100">
            <button
              ref={renameTrigger}
              type="button"
              className={FOLDER_ACTION_CLASS}
              aria-label={`Đổi tên ${folder.name}`}
              title={`Đổi tên ${folder.name}`}
              onClick={() => {
                reset({ name: folder.name });
                setActionError("");
                setRenaming(true);
              }}
            >
              <Pencil size={15} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={FOLDER_ACTION_CLASS}
              aria-label={`Xóa ${folder.name}`}
              title={`Xóa ${folder.name}`}
              onClick={(event) => onDeleteRequest(folder, event.currentTarget)}
            >
              <Trash2 size={15} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
