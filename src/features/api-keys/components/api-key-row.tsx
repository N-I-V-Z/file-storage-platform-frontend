"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { ApiError } from "@/src/lib/http/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { revokeApiKey } from "../api/api-keys.api";
import { apiKeyKeys } from "../api/api-keys.keys";
import type { ApiKey } from "../schemas/api-keys.schemas";

function keyStatus(key: ApiKey): string {
  if (key.revokedAt) return "Đã thu hồi";
  if (key.expiresAt && Date.parse(key.expiresAt) <= Date.now())
    return "Hết hạn";
  return "Đang hoạt động";
}

function displayDate(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "Không có";
}

export function ApiKeyRow({
  keyValue: key,
  projectId,
}: {
  keyValue: ApiKey;
  projectId: string;
}) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [revokeError, setRevokeError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const copyTimer = useRef<number | null>(null);
  const revokeTrigger = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);
  const successNotice = useRef<HTMLParagraphElement>(null);
  const status = keyStatus(key);
  const revokeMutation = useMutation({
    mutationFn: () => revokeApiKey(projectId, key.id),
  });

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (successMessage) successNotice.current?.focus();
  }, [successMessage]);

  useEffect(() => {
    if (wasConfirming.current && !confirming) revokeTrigger.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  async function copyKeyId() {
    try {
      await navigator.clipboard.writeText(key.id);
      setCopied(true);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => {
        setCopied(false);
        copyTimer.current = null;
      }, 2000);
    } catch {
      setCopied(false);
    }
  }

  async function confirmRevoke() {
    setRevokeError("");
    setSuccessMessage("");
    try {
      await revokeMutation.mutateAsync();
      setConfirming(false);
      setSuccessMessage(`Đã thu hồi ${key.name}.`);
      queryClient.setQueryData<ApiKey[]>(
        apiKeyKeys.list(projectId),
        (current = []) =>
          current.map((item) =>
            item.id === key.id
              ? { ...item, revokedAt: new Date().toISOString() }
              : item,
          ),
      );
      void queryClient.invalidateQueries({
        queryKey: apiKeyKeys.list(projectId),
      });
    } catch (error) {
      setRevokeError(
        error instanceof ApiError
          ? error.message
          : "Không thể thu hồi API key. Vui lòng thử lại.",
      );
    }
  }

  return (
    <li className="min-w-0 rounded-lg border border-slate-200 bg-white p-5 hover:border-slate-300">
      <div className="flex items-start justify-between gap-[14px] max-[520px]:flex-col">
        <div>
          <h4 className="mr-2.5 inline text-[15px] [overflow-wrap:anywhere]">
            {key.name}
          </h4>
          <div className="my-[5px] inline-flex items-center gap-[7px] text-slate-500">
            <code className="text-[11px]">fsp_{key.id.slice(0, 8)}…••••</code>
            <button
              type="button"
              className="grid size-[26px] place-items-center rounded-md border border-slate-200 bg-white text-blue-600 hover:bg-blue-50"
              onClick={() => void copyKeyId()}
              aria-label={`Sao chép ID khóa ${key.name}`}
              title="Chỉ sao chép ID; secret không thể xem lại"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <span
            className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold ${status === "Đã thu hồi" ? "bg-slate-100 text-slate-500" : status === "Hết hạn" ? "bg-orange-50 text-amber-700" : "bg-[#eaf7f2] text-[#187459]"}`}
          >
            {status}
          </span>
        </div>
        {status === "Đang hoạt động" && !confirming ? (
          <button
            ref={revokeTrigger}
            id={`revoke-${key.id}`}
            type="button"
            className={`${uiStyles.textAction} whitespace-nowrap text-red-700`}
            onClick={() => {
              setConfirming(true);
              setRevokeError("");
            }}
          >
            Thu hồi {key.name}
          </button>
        ) : null}
      </div>
      <div className="mt-[14px] flex flex-wrap gap-1.5">
        {key.scopes.map((scope) => (
          <span
            key={scope}
            className="rounded-[5px] bg-[#eef3fb] px-[7px] py-[5px] font-mono text-[10px] font-semibold text-[#495c78]"
          >
            {scope}
          </span>
        ))}
      </div>
      <dl className="mt-[17px] flex flex-wrap gap-x-[25px] gap-y-[13px] border-t border-slate-100 pt-[14px] [&>div]:grid [&>div]:gap-1 [&_dt]:text-[10px] [&_dt]:text-slate-500 [&_dd]:m-0 [&_dd]:text-xs [&_dd]:font-semibold">
        <div>
          <dt>Tạo ngày</dt>
          <dd>{displayDate(key.createdAt)}</dd>
        </div>
        <div>
          <dt>Hết hạn</dt>
          <dd>{displayDate(key.expiresAt)}</dd>
        </div>
        <div>
          <dt>Dùng gần nhất</dt>
          <dd>{displayDate(key.lastUsedAt)}</dd>
        </div>
      </dl>
      {confirming ? (
        <div className="mt-4 grid gap-[11px] rounded-lg border border-[#f0c9d0] bg-[#fff7f8] p-[15px]">
          <p className="m-0 text-[13px] leading-normal text-[#7e2435]">
            Thu hồi key {key.name}? Ứng dụng dùng key này sẽ mất quyền truy cập
            ngay. Không thể hoàn tác.
          </p>
          {revokeError && (
            <p className={`${uiStyles.formError} m-0`} role="alert">
              {revokeError}
            </p>
          )}
          <div className={uiStyles.formActions}>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={revokeMutation.isPending}
              onClick={() => {
                setConfirming(false);
                setRevokeError("");
              }}
            >
              Hủy thu hồi
            </button>
            <button
              type="button"
              className={uiStyles.buttonDanger}
              disabled={revokeMutation.isPending}
              aria-busy={revokeMutation.isPending}
              onClick={() => void confirmRevoke()}
            >
              {revokeMutation.isPending
                ? "Đang thu hồi..."
                : "Xác nhận thu hồi"}
            </button>
          </div>
        </div>
      ) : null}
      {successMessage && (
        <p
          ref={successNotice}
          tabIndex={-1}
          className="mt-[18px] rounded-lg border border-[#a9d5c5] bg-[#effaf5] px-[15px] py-3 text-[13px] text-[#17644d]"
          role="status"
        >
          {successMessage}
        </p>
      )}
    </li>
  );
}
