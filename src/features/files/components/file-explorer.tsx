"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiError } from "@/src/lib/http/api-client";
import { formatBytes } from "@/src/features/projects/usage-format";
import { projectKeys } from "@/src/features/projects/api/projects.keys";
import { moveToTrash } from "../api/trash.api";
import { trashKeys } from "../api/trash.keys";
import { useFiles } from "../hooks/use-files";
import { FolderNavigator } from "./folder-navigator";
import { UploadPanel } from "./upload-panel";
import { FilePreview } from "./file-preview";
import { FileThumbnail } from "./file-thumbnail";
import { canPreview, saveDownload } from "../api/download.api";
import type { StoredFile } from "../schemas/files.schemas";
import { SharePanel } from "@/src/features/share-links/components/share-panel";
import { fileStyles } from "./file-styles";
import {
  explorerFiltersSchema,
  fileListParamsSchema,
  type ExplorerFilters,
  type FileListParams,
} from "../schemas/files.schemas";

const CONTENT_TYPES = [
  ["all", "Tất cả loại"],
  ["image/png", "PNG"],
  ["image/jpeg", "JPEG"],
  ["image/webp", "WebP"],
  ["application/pdf", "PDF"],
  ["video/mp4", "MP4"],
  ["application/zip", "ZIP"],
] as const;

const SORT_OPTIONS = [
  ["newest", "Mới nhất"],
  ["oldest", "Cũ nhất"],
  ["name-asc", "Tên A–Z"],
  ["name-desc", "Tên Z–A"],
  ["size-asc", "Nhỏ nhất"],
  ["size-desc", "Lớn nhất"],
] as const;

export function FileExplorer({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const queryClient = useQueryClient();
  const [confirmTrashId, setConfirmTrashId] = useState<string | null>(null);
  const [trashError, setTrashError] = useState("");
  const [params, setParams] = useState<FileListParams>(() =>
    fileListParamsSchema.parse({}),
  );
  const [previewFile, setPreviewFile] = useState<StoredFile | null>(null);
  const [shareFile, setShareFile] = useState<StoredFile | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const filesQuery = useFiles(userId, projectId, params);
  const trashMutation = useMutation({
    mutationFn: (fileId: string) => moveToTrash(projectId, fileId),
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ExplorerFilters>({
    resolver: zodResolver(explorerFiltersSchema),
    defaultValues: { search: "", contentType: "all", sort: "newest" },
  });
  const page = filesQuery.data;
  const totalPages = page
    ? Math.max(1, Math.ceil(page.total / params.pageSize))
    : 1;

  function applyFilters(values: ExplorerFilters) {
    setPreviewFile(null);
    setShareFile(null);
    setParams((current) => ({
      ...current,
      page: 1,
      search: values.search.trim(),
      contentType:
        values.contentType === "all" ? undefined : values.contentType,
      sort: values.sort,
    }));
  }

  async function download(file: StoredFile) {
    const controller = new AbortController();
    setDownloadError("");
    setDownloadingId(file.id);
    try {
      await saveDownload(projectId, file, controller.signal);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setDownloadError(
          error instanceof Error ? error.message : "Không thể tải tệp.",
        );
      }
    } finally {
      setDownloadingId(null);
    }
  }

  async function trash(fileId: string) {
    setTrashError("");
    try {
      await trashMutation.mutateAsync(fileId);
      setConfirmTrashId(null);
      setPreviewFile(null);
      setShareFile(null);
      if (
        params.page > 1 &&
        page &&
        page.total <= (params.page - 1) * params.pageSize + 1
      ) {
        setParams((current) => ({ ...current, page: current.page - 1 }));
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["files", "list", userId, projectId],
        }),
        queryClient.invalidateQueries({
          queryKey: trashKeys.project(userId, projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectKeys.usage(userId, projectId),
        }),
      ]);
    } catch (error) {
      setTrashError(
        error instanceof ApiError
          ? error.message
          : "Không thể chuyển tệp vào thùng rác. Vui lòng thử lại.",
      );
    }
  }

  return (
    <section className={fileStyles.section} aria-labelledby="files-heading">
      <div className={fileStyles.heading}>
        <div>
          <span className={uiStyles.eyebrow}>THƯ VIỆN PROJECT</span>
          <h3 id="files-heading" className={fileStyles.title}>
            Tệp của bạn
          </h3>
        </div>
        {page ? (
          <span className={fileStyles.count}>{page.total} tệp</span>
        ) : null}
      </div>

      <FolderNavigator
        userId={userId}
        projectId={projectId}
        selectedId={params.folderId}
        onSelect={(folderId) => {
          setPreviewFile(null);
          setShareFile(null);
          setParams((current) => ({ ...current, folderId, page: 1 }));
        }}
      />

      <UploadPanel
        userId={userId}
        projectId={projectId}
        folderId={params.folderId}
      />

      <form
        className="mt-[22px] grid grid-cols-1 items-end gap-2.5 rounded-[9px] border border-slate-200 bg-slate-50 p-4 min-[521px]:grid-cols-2 min-[981px]:grid-cols-[minmax(180px,1fr)_minmax(130px,170px)_minmax(130px,170px)_auto] max-[620px]:p-[14px]"
        noValidate
        onSubmit={handleSubmit(applyFilters)}
      >
        <div className="grid min-w-0 gap-[7px]">
          <label htmlFor="file-search" className="text-xs font-bold">
            Tìm tệp
          </label>
          <input
            id="file-search"
            className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900 aria-invalid:border-red-600"
            type="search"
            placeholder="Tên tệp"
            aria-invalid={Boolean(errors.search)}
            aria-describedby={errors.search ? "file-search-error" : undefined}
            {...register("search")}
          />
          {errors.search ? (
            <p
              id="file-search-error"
              role="alert"
              className={uiStyles.fieldError}
            >
              {errors.search.message}
            </p>
          ) : null}
        </div>
        <div className="grid min-w-0 gap-[7px]">
          <label htmlFor="file-type" className="text-xs font-bold">
            Loại tệp
          </label>
          <select
            id="file-type"
            className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900"
            {...register("contentType")}
          >
            {CONTENT_TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid min-w-0 gap-[7px]">
          <label htmlFor="file-sort" className="text-xs font-bold">
            Sắp xếp
          </label>
          <select
            id="file-sort"
            className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900"
            {...register("sort")}
          >
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className={`${uiStyles.buttonOutline} !min-h-[42px] !px-[14px]`}
        >
          Áp dụng
        </button>
      </form>

      <div className={fileStyles.results} aria-busy={filesQuery.isPending}>
        {filesQuery.isPending ? (
          <p className={fileStyles.message} role="status">
            Đang tải tệp...
          </p>
        ) : null}
        {filesQuery.isError ? (
          <div className={fileStyles.message}>
            <p role="alert">Không thể tải tệp.</p>
            <button
              type="button"
              className={uiStyles.textAction}
              onClick={() => void filesQuery.refetch()}
            >
              Thử tải tệp
            </button>
          </div>
        ) : null}
        {page && page.items.length === 0 ? (
          params.search || params.contentType ? (
            <p className={fileStyles.message}>Không tìm thấy tệp phù hợp.</p>
          ) : (
            <div className="grid justify-items-center px-5 py-[42px] text-center [&_svg]:h-24 [&_svg]:w-[120px] [&_h4]:mt-2 [&_h4]:mb-0.5 [&_h4]:text-[17px] [&_p]:mb-[17px] [&_p]:max-w-[310px] [&_p]:text-[13px] [&_p]:leading-[1.6] [&_p]:text-slate-600">
              <svg viewBox="0 0 120 96" fill="none" aria-hidden="true">
                <rect
                  x="18"
                  y="24"
                  width="85"
                  height="56"
                  rx="9"
                  fill="#DBEAFE"
                />
                <path
                  d="M18 35V25c0-5 4-9 9-9h24l9 9h34c5 0 9 4 9 9v10"
                  fill="#BFDBFE"
                />
                <path
                  d="M17 40c0-5 4-9 9-9h71c6 0 10 5 9 10l-9 38c-1 5-5 8-10 8H29c-5 0-9-3-10-8l-7-30c-1-5 1-9 5-9Z"
                  fill="#EFF6FF"
                  stroke="#93C5FD"
                  strokeWidth="2"
                />
                <path
                  d="M46 58h30"
                  stroke="#60A5FA"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              <h4>Chưa có tệp nào</h4>
              <p>
                Kéo thả tệp vào vùng tải lên hoặc chọn tệp đầu tiên từ máy của
                bạn.
              </p>
              <button
                type="button"
                className={uiStyles.buttonPrimary}
                onClick={() => document.getElementById("upload-files")?.click()}
              >
                Tải tệp lên
              </button>
            </div>
          )
        ) : null}
        {page && page.items.length > 0 ? (
          <ul className={fileStyles.list}>
            {page.items.map((file) => (
              <li key={file.id} className={fileStyles.item}>
                <FileThumbnail
                  userId={userId}
                  projectId={projectId}
                  file={file}
                />
                <div className={fileStyles.name}>
                  <strong>{file.originalName}</strong>
                  <span>{file.contentType}</span>
                </div>
                <span className={fileStyles.size}>
                  {formatBytes(BigInt(file.sizeBytes))}
                </span>
                <div className={fileStyles.actions}>
                  {canPreview(file) ? (
                    <button
                      type="button"
                      className={uiStyles.textAction}
                      aria-label={`Xem ${file.originalName}`}
                      onClick={() => setPreviewFile(file)}
                    >
                      Xem
                    </button>
                  ) : null}
                  {file.contentType === "video/mp4" && !canPreview(file) ? (
                    <span className="text-[11px] text-slate-600">
                      Xem trước tối đa 64 MiB
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className={uiStyles.textAction}
                    aria-label={`Chia sẻ ${file.originalName}`}
                    aria-expanded={shareFile?.id === file.id}
                    onClick={() =>
                      setShareFile((current) =>
                        current?.id === file.id ? null : file,
                      )
                    }
                  >
                    Chia sẻ
                  </button>
                  <button
                    type="button"
                    className={uiStyles.textAction}
                    aria-label={`Tải ${file.originalName}`}
                    disabled={downloadingId === file.id}
                    onClick={() => void download(file)}
                  >
                    Tải xuống
                  </button>
                  <button
                    type="button"
                    className={uiStyles.textAction}
                    aria-label={`Chuyển ${file.originalName} vào thùng rác`}
                    aria-expanded={confirmTrashId === file.id}
                    disabled={trashMutation.isPending}
                    onClick={() => {
                      setTrashError("");
                      setConfirmTrashId(file.id);
                    }}
                  >
                    Bỏ vào thùng rác
                  </button>
                </div>
                {confirmTrashId === file.id ? (
                  <div className={fileStyles.confirm}>
                    <p>
                      Chuyển {file.originalName} vào thùng rác? Tệp vẫn tính vào
                      dung lượng và sẽ bị xóa vĩnh viễn sau 30 ngày.
                    </p>
                    <button
                      type="button"
                      className={uiStyles.buttonOutline}
                      disabled={trashMutation.isPending}
                      onClick={() => {
                        setConfirmTrashId(null);
                        setTrashError("");
                      }}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      className={uiStyles.buttonDanger}
                      disabled={trashMutation.isPending}
                      onClick={() => void trash(file.id)}
                    >
                      Chuyển vào thùng rác
                    </button>
                    {trashError ? (
                      <p role="alert" className={uiStyles.formError}>
                        {trashError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {downloadError ? (
        <p role="alert" className={uiStyles.formError}>
          {downloadError}
        </p>
      ) : null}
      {previewFile ? (
        <FilePreview
          key={previewFile.id}
          projectId={projectId}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      ) : null}
      {shareFile ? (
        <SharePanel
          key={shareFile.id}
          userId={userId}
          projectId={projectId}
          file={shareFile}
          onClose={() => setShareFile(null)}
        />
      ) : null}

      {page && page.total > params.pageSize ? (
        <div className={fileStyles.pagination} aria-label="Phân trang tệp">
          <span>
            Trang {params.page} / {totalPages}
          </span>
          <div>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={params.page <= 1}
              onClick={() =>
                setParams((current) => ({ ...current, page: current.page - 1 }))
              }
            >
              Trang trước
            </button>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={params.page >= totalPages}
              onClick={() =>
                setParams((current) => ({ ...current, page: current.page + 1 }))
              }
            >
              Trang sau
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
