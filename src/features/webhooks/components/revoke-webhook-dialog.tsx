"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

export function RevokeWebhookDialog({
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  busy: boolean;
  error: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="revoke-webhook-title"
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h4
          id="revoke-webhook-title"
          className="text-lg font-bold text-slate-900"
        >
          Thu hồi webhook?
        </h4>
        <p className="mt-2 text-sm text-slate-600">
          Các sự kiện đang chờ sẽ bị hủy. Ứng dụng nhận sẽ không nhận sự kiện
          mới.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className={uiStyles.buttonOutline}
            onClick={onCancel}
          >
            Giữ lại
          </button>
          <button
            type="button"
            className="min-h-10 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800"
            disabled={busy}
            onClick={onConfirm}
          >
            Thu hồi
          </button>
        </div>
      </div>
    </div>
  );
}
