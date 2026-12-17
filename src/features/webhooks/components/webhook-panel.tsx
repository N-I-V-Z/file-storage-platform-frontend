"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Webhook } from "lucide-react";
import { useState } from "react";
import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { ApiError } from "@/src/lib/http/api-client";
import { configureWebhook, revokeWebhook } from "../api/webhooks.api";
import { webhookKeys } from "../api/webhooks.keys";
import { useWebhook } from "../hooks/use-webhooks";
import { WebhookDeliveries } from "./webhook-deliveries";
import {
  type CreateWebhookValues,
  type IssuedWebhook,
} from "../schemas/webhooks.schemas";
import { WebhookConfigForm } from "./webhook-config-form";
import { IssuedWebhookDialog } from "./issued-webhook-dialog";
import { RevokeWebhookDialog } from "./revoke-webhook-dialog";

const eventLabels = {
  "file.ready": "Tệp sẵn sàng",
  "upload.failed": "Upload thất bại",
} as const;

export function WebhookPanel({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const queryClient = useQueryClient();
  const endpoint = useWebhook(userId, projectId);
  const [issued, setIssued] = useState<IssuedWebhook | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [error, setError] = useState("");
  const configure = useMutation({
    mutationFn: (values: CreateWebhookValues) =>
      configureWebhook(projectId, values),
    onSuccess: async (result) => {
      setIssued(result);
      setEditing(false);
      await queryClient.invalidateQueries({
        queryKey: webhookKeys.endpoint(userId, projectId),
      });
      await queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(userId, projectId),
      });
    },
  });
  const revoke = useMutation({
    mutationFn: () => revokeWebhook(projectId),
    onSuccess: async () => {
      setConfirmRevoke(false);
      setIssued(null);
      await queryClient.invalidateQueries({
        queryKey: webhookKeys.endpoint(userId, projectId),
      });
      await queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(userId, projectId),
      });
    },
  });

  async function submit(values: CreateWebhookValues) {
    setError("");
    try {
      await configure.mutateAsync(values);
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 400
          ? "URL phải là HTTPS công khai với hostname hợp lệ. Kiểm tra lại và thử lần nữa."
          : "Không thể lưu webhook. Vui lòng thử lại.",
      );
    }
  }

  async function remove() {
    setError("");
    try {
      await revoke.mutateAsync();
    } catch {
      setError("Không thể thu hồi webhook. Vui lòng thử lại.");
    }
  }

  return (
    <section aria-labelledby="webhook-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className={uiStyles.eyebrow}>TÍCH HỢP SERVER</span>
          <h3
            id="webhook-heading"
            className="mt-2 flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900"
          >
            <Webhook size={22} strokeWidth={1.5} aria-hidden="true" /> Webhook
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Nhận thông báo khi tệp sẵn sàng hoặc phiên upload thất bại. Ứng dụng
            của bạn vẫn nên kiểm tra trạng thái bằng API khi cần đối soát.
          </p>
        </div>
      </div>

      {endpoint.isPending && (
        <p role="status" className="mt-6 text-sm text-slate-600">
          Đang tải cấu hình webhook...
        </p>
      )}
      {endpoint.isError && (
        <div
          className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          role="alert"
        >
          Không thể tải cấu hình webhook.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void endpoint.refetch()}
          >
            Thử lại
          </button>
        </div>
      )}

      {endpoint.isSuccess && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
          {endpoint.data ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="m-0 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Endpoint đang hoạt động
                  </p>
                  <p className="mt-2 break-all font-mono text-sm text-slate-900">
                    {endpoint.data.url}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {endpoint.data.events
                      .map((event) => eventLabels[event])
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={uiStyles.buttonOutline}
                    disabled={Boolean(issued)}
                    onClick={() => {
                      setEditing(true);
                    }}
                  >
                    Cấu hình lại
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                    disabled={Boolean(issued)}
                    onClick={() => setConfirmRevoke(true)}
                  >
                    <Trash2 size={15} aria-hidden="true" /> Thu hồi
                  </button>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-600">
                Cấu hình lại sẽ cấp secret mới và hủy các lần gửi cũ đang chờ.
              </p>
            </>
          ) : (
            <>
              <p className="m-0 text-sm font-semibold text-slate-900">
                Chưa cấu hình webhook
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Thêm URL HTTPS của server nhận sự kiện để bắt đầu.
              </p>
              <button
                type="button"
                className={`${uiStyles.buttonPrimary} mt-4`}
                onClick={() => setEditing(true)}
              >
                Thêm endpoint
              </button>
            </>
          )}
        </div>
      )}

      {editing && !issued && (
        <WebhookConfigForm
          initial={
            endpoint.data
              ? { url: endpoint.data.url, events: endpoint.data.events }
              : { url: "", events: ["file.ready", "upload.failed"] }
          }
          busy={configure.isPending}
          onSubmit={submit}
          onCancel={() => setEditing(false)}
        />
      )}

      {issued && (
        <IssuedWebhookDialog issued={issued} onClose={() => setIssued(null)} />
      )}
      {confirmRevoke && (
        <RevokeWebhookDialog
          busy={revoke.isPending}
          error={error}
          onConfirm={() => void remove()}
          onCancel={() => setConfirmRevoke(false)}
        />
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <WebhookDeliveries userId={userId} projectId={projectId} />
    </section>
  );
}
