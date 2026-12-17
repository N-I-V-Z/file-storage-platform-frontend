"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { uiStyles } from "@/src/components/ui/tailwind-styles";
import type { IssuedWebhook } from "../schemas/webhooks.schemas";

export function IssuedWebhookDialog({
  issued,
  onClose,
}: {
  issued: IssuedWebhook;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(issued.secret);
      setCopied(true);
    } catch {
      setError("Không thể sao chép. Hãy chọn và sao chép secret thủ công.");
    }
  }
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Secret webhook mới"
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h4 className="text-xl font-bold text-slate-900">Lưu secret webhook</h4>
        <p className="mt-2 text-sm text-slate-600">
          Secret chỉ hiển thị lần này. Lưu trong biến môi trường an toàn của
          server nhận webhook.
        </p>
        <label htmlFor="issued-webhook-secret" className="sr-only">
          Secret webhook
        </label>
        <input
          id="issued-webhook-secret"
          readOnly
          value={issued.secret}
          onFocus={(event) => event.target.select()}
          className="mt-4 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900"
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={uiStyles.buttonOutline}
            onClick={() => void copy()}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
            {copied ? "Đã sao chép" : "Sao chép"}
          </button>
          <button
            type="button"
            className={uiStyles.buttonPrimary}
            onClick={onClose}
          >
            Tôi đã lưu secret
          </button>
        </div>
      </div>
    </div>
  );
}
