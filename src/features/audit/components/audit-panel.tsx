"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useState } from "react";
import { RefreshIcon } from "@/src/components/ui/refresh-icon";
import { useAuditEvents } from "../hooks/use-audit-events";
import type { AuditEvent } from "../schemas/audit.schemas";

const paginationClass =
  "mt-[15px] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 [&>div]:flex [&>div]:gap-5";

const actionLabels: Record<AuditEvent["action"], string> = {
  PROJECT_CREATED: "Tạo project",
  PROJECT_RENAMED: "Đổi tên project",
  PROJECT_DELETED: "Xóa project",
  API_KEY_ISSUED: "Cấp API key",
  API_KEY_REVOKED: "Thu hồi API key",
  FILE_UPLOADED: "Tải tệp lên",
  FILE_TRASHED: "Chuyển tệp vào thùng rác",
  FILE_RESTORED: "Khôi phục tệp",
  FILE_PURGE_REQUESTED: "Yêu cầu xóa vĩnh viễn",
  FILE_PURGED: "Đã xóa vĩnh viễn",
  SHARE_LINK_CREATED: "Tạo link chia sẻ",
  SHARE_LINK_REVOKED: "Thu hồi link chia sẻ",
};

function actorLabel(event: AuditEvent): string {
  if (event.actorType === "SYSTEM") return "Hệ thống";
  const kind = event.actorType === "API_KEY" ? "API key" : "Tài khoản";
  return event.actorId ? `${kind} ${event.actorId.slice(0, 8)}` : kind;
}

export function AuditPanel({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const [page, setPage] = useState(1);
  const audit = useAuditEvents(userId, projectId, page);
  const pageSize = audit.data?.pageSize ?? 10;
  const totalPages = Math.max(
    1,
    Math.ceil((audit.data?.total ?? 0) / pageSize),
  );

  return (
    <section
      className="mt-[38px] border-t border-slate-200 pt-8"
      aria-labelledby="audit-heading"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className={uiStyles.eyebrow}>DẤU VẾT</span>
          <h3
            id="audit-heading"
            className="mt-1.5 text-[22px] tracking-[-0.04em]"
          >
            Lịch sử hoạt động
          </h3>
        </div>
        <button
          type="button"
          className={uiStyles.iconAction}
          aria-label="Làm mới lịch sử hoạt động"
          title="Làm mới lịch sử hoạt động"
          onClick={() => void audit.refetch()}
          disabled={audit.isFetching}
        >
          <RefreshIcon />
        </button>
      </div>
      <p className="mt-[9px] mb-[18px] text-[13px] leading-normal text-slate-500">
        Thay đổi project, API key và tệp được ghi theo thời gian.
      </p>
      {audit.isPending ? (
        <p
          className="my-4 text-[13px] leading-normal text-slate-500"
          role="status"
        >
          Đang tải lịch sử...
        </p>
      ) : null}
      {audit.isError ? (
        <div className="my-4 text-[13px] leading-normal text-slate-500">
          <p role="alert" className="mb-2">
            Không thể tải lịch sử hoạt động.
          </p>
          <button
            type="button"
            className={uiStyles.textAction}
            onClick={() => void audit.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {audit.data?.total === 0 ? (
        <p className="my-4 text-[13px] leading-normal text-slate-500">
          Chưa có hoạt động nào.
        </p>
      ) : null}
      {audit.data && audit.data.items.length > 0 ? (
        <>
          <ol className="m-0 list-none p-0">
            {audit.data.items.map((event) => (
              <li
                key={event.id}
                className="relative grid grid-cols-[15px_minmax(0,1fr)_auto] gap-3 border-b border-slate-100 py-3 last:border-0 max-[600px]:grid-cols-[15px_minmax(0,1fr)] before:absolute before:top-7 before:bottom-[-13px] before:left-[5px] before:w-px before:bg-blue-200 last:before:hidden"
              >
                <span
                  className={`mt-1 size-[11px] rounded-full border-2 border-white bg-blue-600 shadow-[0_0_0_1px_#93c5fd] ${/DELETED|PURGED|REVOKED/.test(event.action) ? "bg-rose-500 shadow-[0_0_0_1px_#fda4af]" : ""}`}
                  data-action={event.action}
                  aria-hidden="true"
                />
                <div className="grid gap-1">
                  <strong className="text-[13px]">
                    {actionLabels[event.action]}
                  </strong>
                  <span className="text-xs text-slate-500">
                    {actorLabel(event)} ·{" "}
                    {event.resourceId
                      ? `ID ${event.resourceId.slice(0, 8)}`
                      : "Project"}
                  </span>
                </div>
                <time
                  className="whitespace-nowrap font-mono text-[11px] text-slate-500 max-[600px]:col-start-2"
                  dateTime={event.occurredAt}
                >
                  {new Intl.DateTimeFormat("vi-VN", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(event.occurredAt))}
                </time>
              </li>
            ))}
          </ol>
          <div className={paginationClass}>
            <span>
              Trang {page}/{totalPages} · {audit.data.total} hoạt động
            </span>
            <div>
              <button
                type="button"
                className={uiStyles.textAction}
                disabled={page === 1 || audit.isFetching}
                onClick={() => setPage((current) => current - 1)}
              >
                Trước
              </button>
              <button
                type="button"
                className={uiStyles.textAction}
                disabled={page >= totalPages || audit.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
