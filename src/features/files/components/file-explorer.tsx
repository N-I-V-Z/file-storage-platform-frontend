"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { projectKeys } from "@/src/features/projects/api/projects.keys";
import { trashKeys } from "../api/trash.keys";
import { useFiles } from "../hooks/use-files";
import { FolderNavigator } from "./folder-navigator";
import { UploadPanel } from "./upload-panel";
import { FilePreview } from "./file-preview";
import { FileRow } from "./file-row";
import { FileFilterBar } from "./file-filter-bar";
import type { StoredFile } from "../schemas/files.schemas";
import { SharePanel } from "@/src/features/share-links/components/share-panel";
import { fileStyles } from "./file-styles";
import {
  fileListParamsSchema,
  type ExplorerFilters,
  type FileListParams,
} from "../schemas/files.schemas";

export function FileExplorer({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const queryClient = useQueryClient();
  const [params, setParams] = useState<FileListParams>(() =>
    fileListParamsSchema.parse({}),
  );
  const [previewFile, setPreviewFile] = useState<StoredFile | null>(null);
  const [shareFile, setShareFile] = useState<StoredFile | null>(null);
  const filesQuery = useFiles(userId, projectId, params);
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

  async function onTrashed() {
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

      <FileFilterBar onApply={applyFilters} />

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
              <FileRow
                key={file.id}
                file={file}
                userId={userId}
                projectId={projectId}
                shareOpen={shareFile?.id === file.id}
                onPreview={setPreviewFile}
                onShare={(selected) =>
                  setShareFile((current) =>
                    current?.id === selected.id ? null : selected,
                  )
                }
                onTrashed={onTrashed}
              />
            ))}
          </ul>
        ) : null}
      </div>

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
