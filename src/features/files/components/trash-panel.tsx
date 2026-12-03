"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatBytes } from "@/src/features/projects/usage-format";
import { projectKeys } from "@/src/features/projects/api/projects.keys";
import { ApiError } from "@/src/lib/http/api-client";
import { StorageIcon } from "@/src/components/ui/storage-icon";
import { listTrash, purgeTrash, restoreTrash } from "../api/trash.api";
import { trashKeys } from "../api/trash.keys";
import { fileStyles } from "./file-styles";

export function TrashPanel({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const params = { page, pageSize: 20, search: "", sort: "newest" as const };
  const trashQuery = useQuery({
    queryKey: trashKeys.list(userId, projectId, params),
    queryFn: () => listTrash(projectId, params),
  });
  const restoreMutation = useMutation({
    mutationFn: (fileId: string) => restoreTrash(projectId, fileId),
  });
  const purgeMutation = useMutation({
    mutationFn: (fileId: string) => purgeTrash(projectId, fileId),
  });
  const busy = restoreMutation.isPending || purgeMutation.isPending;

  async function refresh() {
    setConfirmId(null);
    const total = trashQuery.data?.total ?? 0;
    if (page > 1 && total <= (page - 1) * params.pageSize + 1)
      setPage(page - 1);
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trashKeys.project(userId, projectId),
      }),
      queryClient.invalidateQueries({
        queryKey: ["files", "list", userId, projectId],
      }),
      queryClient.invalidateQueries({
        queryKey: projectKeys.usage(userId, projectId),
      }),
    ]);
  }

  async function action(fileId: string, kind: "restore" | "purge") {
    setActionError("");
    try {
      if (kind === "restore") await restoreMutation.mutateAsync(fileId);
      else await purgeMutation.mutateAsync(fileId);
      await refresh();
    } catch (error) {
      if (
        kind === "purge" &&
        error instanceof ApiError &&
        error.status === 503
      ) {
        await refresh();
        setActionError(
          "Đã nhận yêu cầu xóa. Hệ thống sẽ tự thử lại; dung lượng được cập nhật sau khi xóa xong.",
        );
        return;
      }
      if (
        kind === "restore" &&
        error instanceof ApiError &&
        error.status === 409
      ) {
        setActionError("Tệp đã quá hạn khôi phục. Bạn có thể xóa vĩnh viễn.");
      } else {
        setActionError(
          error instanceof ApiError
            ? error.message
            : kind === "purge"
              ? "Không thể xóa vĩnh viễn. Vui lòng thử lại."
              : "Không thể khôi phục tệp. Vui lòng thử lại.",
        );
      }
    }
  }

  return (
    <section
      className="mt-8 border-t border-slate-200 pt-8"
      aria-labelledby="trash-heading"
    >
      <div className={fileStyles.heading}>
        <div>
          <span className={uiStyles.eyebrow}>LƯU GIỮ 30 NGÀY</span>
          <h3 id="trash-heading" className={fileStyles.title}>
            Thùng rác
          </h3>
        </div>
        {trashQuery.data ? (
          <span className={fileStyles.count}>{trashQuery.data.total} tệp</span>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-slate-600">
        Tệp trong thùng rác vẫn tính vào dung lượng project cho đến khi bị xóa
        vĩnh viễn.
      </p>
      <div className={fileStyles.results} aria-busy={trashQuery.isPending}>
        {trashQuery.isPending ? (
          <p className={fileStyles.message} role="status">
            Đang tải thùng rác...
          </p>
        ) : null}
        {trashQuery.isError ? (
          <div className={fileStyles.message}>
            <p role="alert">Không thể tải thùng rác.</p>
            <button
              type="button"
              className={uiStyles.textAction}
              onClick={() => void trashQuery.refetch()}
            >
              Thử lại
            </button>
          </div>
        ) : null}
        {trashQuery.data?.items.length === 0 ? (
          <p className={fileStyles.message}>Thùng rác trống</p>
        ) : null}
        {trashQuery.data?.items.length ? (
          <ul className={fileStyles.list}>
            {trashQuery.data.items.map((file) => (
              <li key={file.id} className={fileStyles.item}>
                <span className={fileStyles.icon} aria-hidden="true">
                  <StorageIcon kind="file" />
                </span>
                <div className={fileStyles.name}>
                  <strong>{file.originalName}</strong>
                  <span>
                    {file.contentType} · Xóa sau{" "}
                    {new Intl.DateTimeFormat("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    }).format(new Date(file.purgeAfter))}
                  </span>
                </div>
                <span className={fileStyles.size}>
                  {formatBytes(BigInt(file.sizeBytes))}
                </span>
                <div className={fileStyles.actions}>
                  <button
                    type="button"
                    className={uiStyles.textAction}
                    aria-label={`Khôi phục ${file.originalName}`}
                    disabled={busy}
                    onClick={() => void action(file.id, "restore")}
                  >
                    Khôi phục
                  </button>
                  <button
                    type="button"
                    className={uiStyles.textAction}
                    disabled={busy}
                    aria-label={`Xóa vĩnh viễn ${file.originalName}`}
                    aria-expanded={confirmId === file.id}
                    onClick={() => {
                      setActionError("");
                      setConfirmId(file.id);
                    }}
                  >
                    Xóa vĩnh viễn
                  </button>
                </div>
                {confirmId === file.id ? (
                  <div className={fileStyles.confirm}>
                    <p>
                      Xóa vĩnh viễn {file.originalName}? Bạn sẽ không thể khôi
                      phục tệp này.
                    </p>
                    <button
                      type="button"
                      className={uiStyles.buttonOutline}
                      disabled={busy}
                      onClick={() => {
                        setConfirmId(null);
                        setActionError("");
                      }}
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      className={uiStyles.buttonDanger}
                      disabled={busy}
                      onClick={() => void action(file.id, "purge")}
                    >
                      Xóa vĩnh viễn
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {actionError ? (
        <p role="alert" className={uiStyles.formError}>
          {actionError}
        </p>
      ) : null}
      {trashQuery.data && trashQuery.data.total > params.pageSize ? (
        <div
          className={fileStyles.pagination}
          aria-label="Phân trang thùng rác"
        >
          <span>
            Trang {page} / {Math.ceil(trashQuery.data.total / params.pageSize)}
          </span>
          <div>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Trang trước
            </button>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={page * params.pageSize >= trashQuery.data.total}
              onClick={() => setPage(page + 1)}
            >
              Trang sau
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
