"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { ApiError } from "@/src/lib/http/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { createFolder } from "../api/folders.api";
import { folderKeys } from "../api/folders.keys";
import {
  folderFormSchema,
  type FolderFormValues,
} from "../schemas/folders.schemas";
import { FOLDER_INPUT_CLASS } from "./folder-row";

export const FOLDER_DIALOG_CLASS =
  "m-auto max-h-[calc(100dvh-32px)] w-[min(420px,calc(100%-32px))] max-w-none overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/40";

export function FolderCreateDialog({
  projectId,
  userId,
  onClose,
}: {
  projectId: string;
  userId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [actionError, setActionError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FolderFormValues>({
    resolver: zodResolver(folderFormSchema),
    defaultValues: { name: "" },
  });
  const createMutation = useMutation({
    mutationFn: (values: FolderFormValues) => createFolder(projectId, values),
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function save(values: FolderFormValues) {
    setActionError("");
    try {
      await createMutation.mutateAsync(values);
      await queryClient.invalidateQueries({
        queryKey: folderKeys.list(userId, projectId),
      });
      onClose();
    } catch (error) {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Không thể lưu folder. Vui lòng thử lại.",
      );
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={FOLDER_DIALOG_CLASS}
      aria-labelledby="folder-create-title"
      onClose={onClose}
    >
      <h4 id="folder-create-title" className="mb-5 text-lg font-semibold">
        Tạo folder mới
      </h4>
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
        {errors.name && (
          <p
            id="folder-name-error"
            role="alert"
            className="mt-2 text-xs text-rose-700"
          >
            {errors.name.message}
          </p>
        )}
        {actionError && (
          <p role="alert" className="mt-2 text-xs text-rose-700">
            {actionError}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2.5 [&_button]:min-h-9.5 [&_button]:px-3.5 [&_button]:text-xs">
          <button
            type="button"
            className={uiStyles.buttonOutline}
            onClick={onClose}
          >
            Hủy
          </button>
          <button
            type="submit"
            className={uiStyles.buttonPrimary}
            disabled={createMutation.isPending}
          >
            Lưu folder
          </button>
        </div>
      </form>
    </dialog>
  );
}
