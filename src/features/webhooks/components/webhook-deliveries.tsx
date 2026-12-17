"use client";

import { RotateCcw } from "lucide-react";
import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { useWebhookDeliveries } from "../hooks/use-webhooks";

const statusLabels = {
  PENDING: "Chờ gửi",
  LEASED: "Đang gửi",
  DELIVERED: "Đã gửi",
  DEAD: "Thất bại vĩnh viễn",
  CANCELLED: "Đã hủy",
} as const;
const eventLabels = {
  "file.ready": "Tệp sẵn sàng",
  "upload.failed": "Upload thất bại",
} as const;

export function WebhookDeliveries({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const deliveries = useWebhookDeliveries(userId, projectId);
  return (
    <div className="mt-8 border-t border-slate-200 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-base font-bold text-slate-900">
          20 lần gửi gần nhất
        </h4>
        <button
          type="button"
          className={uiStyles.buttonOutline}
          onClick={() => void deliveries.refetch()}
          aria-label="Làm mới lịch sử webhook"
        >
          <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" /> Làm mới
        </button>
      </div>
      {deliveries.isPending && (
        <p role="status" className="mt-3 text-sm text-slate-600">
          Đang tải lịch sử...
        </p>
      )}
      {deliveries.isError && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          Không thể tải lịch sử gửi.
        </p>
      )}
      {deliveries.isSuccess && deliveries.data.length === 0 && (
        <p className="mt-3 text-sm text-slate-600">Chưa có sự kiện nào.</p>
      )}
      {deliveries.data && (
        <ul className="mt-4 grid gap-2">
          {deliveries.data.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700"
            >
              <div>
                <span className="font-semibold text-slate-900">
                  {eventLabels[item.type]}
                </span>
                <span className="ml-3 font-mono text-slate-500">{item.id}</span>
                <p className="mb-0 font-mono text-slate-500">
                  {new Date(item.occurredAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={
                    item.status === "DELIVERED"
                      ? "font-semibold text-emerald-700"
                      : item.status === "DEAD"
                        ? "font-semibold text-rose-700"
                        : "font-semibold text-slate-600"
                  }
                >
                  {statusLabels[item.status]}
                </span>
                <p className="mb-0 text-slate-500">
                  {item.attempts} lần thử
                  {item.lastHttpStatus ? ` · HTTP ${item.lastHttpStatus}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
