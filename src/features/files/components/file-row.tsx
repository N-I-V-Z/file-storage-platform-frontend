"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { formatBytes } from "@/src/features/projects/usage-format";
import { ApiError } from "@/src/lib/http/api-client";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { canPreview, saveDownload } from "../api/download.api";
import { moveToTrash } from "../api/trash.api";
import type { StoredFile } from "../schemas/files.schemas";
import { fileStyles } from "./file-styles";
import { FileThumbnail } from "./file-thumbnail";

export function FileRow({
  file,
  userId,
  projectId,
  shareOpen,
  onPreview,
  onShare,
  onTrashed,
}: {
  file: StoredFile;
  userId: string;
  projectId: string;
  shareOpen: boolean;
  onPreview: (file: StoredFile) => void;
  onShare: (file: StoredFile) => void;
  onTrashed: (fileId: string) => Promise<void>;
}) {
  const [confirmTrash, setConfirmTrash] = useState(false);
  const [trashError, setTrashError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const downloadController = useRef<AbortController | null>(null);
  const trashMutation = useMutation({
    mutationFn: () => moveToTrash(projectId, file.id),
  });

  useEffect(() => () => downloadController.current?.abort(), []);

  async function download() {
    const controller = new AbortController();
    downloadController.current = controller;
    setDownloadError("");
    setDownloading(true);
    try {
      await saveDownload(projectId, file, controller.signal);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setDownloadError(
          error instanceof Error ? error.message : "Không thể tải tệp.",
        );
      }
    } finally {
      if (downloadController.current === controller)
        downloadController.current = null;
      setDownloading(false);
    }
  }

  async function trash() {
    setTrashError("");
    try {
      await trashMutation.mutateAsync();
      setConfirmTrash(false);
      await onTrashed(file.id);
    } catch (error) {
      setTrashError(
        error instanceof ApiError
          ? error.message
          : "Không thể chuyển tệp vào thùng rác. Vui lòng thử lại.",
      );
    }
  }

  return (
    <li className={fileStyles.item}>
      <FileThumbnail userId={userId} projectId={projectId} file={file} />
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
            onClick={() => onPreview(file)}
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
          aria-expanded={shareOpen}
          onClick={() => onShare(file)}
        >
          Chia sẻ
        </button>
        <button
          type="button"
          className={uiStyles.textAction}
          aria-label={`Tải ${file.originalName}`}
          disabled={downloading}
          onClick={() => void download()}
        >
          Tải xuống
        </button>
        <button
          type="button"
          className={uiStyles.textAction}
          aria-label={`Chuyển ${file.originalName} vào thùng rác`}
          aria-expanded={confirmTrash}
          disabled={trashMutation.isPending}
          onClick={() => {
            setTrashError("");
            setConfirmTrash(true);
          }}
        >
          Bỏ vào thùng rác
        </button>
      </div>
      {confirmTrash ? (
        <div className={fileStyles.confirm}>
          <p>
            Chuyển {file.originalName} vào thùng rác? Tệp vẫn tính vào dung
            lượng và sẽ bị xóa vĩnh viễn sau 30 ngày.
          </p>
          <button
            type="button"
            className={uiStyles.buttonOutline}
            disabled={trashMutation.isPending}
            onClick={() => {
              setConfirmTrash(false);
              setTrashError("");
            }}
          >
            Hủy
          </button>
          <button
            type="button"
            className={uiStyles.buttonDanger}
            disabled={trashMutation.isPending}
            onClick={() => void trash()}
          >
            Chuyển vào thùng rác
          </button>
          {trashError && (
            <p role="alert" className={uiStyles.formError}>
              {trashError}
            </p>
          )}
        </div>
      ) : null}
      {downloadError && (
        <p role="alert" className={uiStyles.formError}>
          {downloadError}
        </p>
      )}
    </li>
  );
}
