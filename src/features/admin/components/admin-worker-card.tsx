"use client";

import { Activity, RefreshCw } from "lucide-react";
import { useAdminOperations } from "../hooks/use-admin-reports";

const labels = {
  up: "Đang hoạt động",
  down: "Không hoạt động",
  unknown: "Chưa xác định",
} as const;

export function AdminWorkerCard({ userId }: { userId: string }) {
  const operations = useAdminOperations(userId);
  const data = operations.data;
  return (
    <section
      className="mt-7 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      aria-labelledby="admin-worker-heading"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Activity
            size={18}
            strokeWidth={1.5}
            className="text-blue-600"
            aria-hidden="true"
          />
          <h2
            id="admin-worker-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Thumbnail worker
          </h2>
        </div>
        <button
          type="button"
          aria-label="Làm mới trạng thái worker"
          title="Làm mới trạng thái worker"
          onClick={() => void operations.refetch()}
          disabled={operations.isFetching}
          className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
        >
          <RefreshCw size={17} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      {operations.isPending ? (
        <p role="status" className="mt-4 text-sm text-slate-500">
          Đang kiểm tra worker...
        </p>
      ) : null}
      {operations.isError ? (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p role="alert">Không thể tải trạng thái worker.</p>
          <button
            type="button"
            onClick={() => void operations.refetch()}
            className="mt-2 rounded-md border border-amber-400 px-3 py-1.5 font-medium hover:bg-amber-100"
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {data && !operations.isError ? (
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-slate-500">Trạng thái</span>
            <strong
              className={
                data.thumbnailWorker === "up"
                  ? "text-emerald-700"
                  : "text-amber-700"
              }
            >
              {labels[data.thumbnailWorker]}
            </strong>
          </div>
          <div>
            <span className="block text-slate-500">Chờ quá 5 phút</span>
            <strong className="font-mono text-slate-900">
              {data.thumbnailPendingOverFiveMinutes}
            </strong>
          </div>
          <div>
            <span className="block text-slate-500">Thất bại</span>
            <strong className="font-mono text-slate-900">
              {data.thumbnailFailed}
            </strong>
          </div>
          {data.thumbnailWorker !== "up" ? (
            <p className="text-amber-800 sm:col-span-3">
              Kiểm tra container thumbnail-worker và Redis trong trang vận hành.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
