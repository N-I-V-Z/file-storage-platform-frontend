"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/src/lib/http/api-client";
import { issueApiKey } from "../api/api-keys.api";
import { apiKeyKeys } from "../api/api-keys.keys";
import { useApiKeys } from "../hooks/use-api-keys";
import {
  createApiKeyFormSchema,
  type ApiKey,
  type CreateApiKeyValues,
  type IssuedApiKey,
} from "../schemas/api-keys.schemas";
import { ApiKeyRow } from "./api-key-row";

const scopeOptions = [
  {
    value: "projects:read",
    label: "Xem project",
    description: "Đọc thông tin project bằng API key.",
  },
  {
    value: "files:read",
    label: "Đọc tệp",
    description: "Tải tệp và ảnh thu nhỏ riêng tư.",
  },
  {
    value: "files:write",
    label: "Ghi tệp",
    description: "Upload tệp vào project.",
  },
  {
    value: "files:delete",
    label: "Xóa tệp",
    description:
      "Cho phép chuyển bất kỳ tệp nào trong project vào thùng rác và xóa vĩnh viễn. Chỉ cấp cho backend tin cậy.",
  },
] as const;

export function ApiKeyPanel({
  projectId,
  onIssuingChange,
}: {
  projectId: string;
  onIssuingChange?: (busy: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const keysQuery = useApiKeys(projectId);
  const [creating, setCreating] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<IssuedApiKey | null>(null);
  const [formError, setFormError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const createTrigger = useRef<HTMLButtonElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateApiKeyValues>({
    resolver: zodResolver(createApiKeyFormSchema),
    defaultValues: { name: "", scopes: ["files:read"], expiration: "90" },
  });
  useEffect(() => {
    if (issued) copyButton.current?.focus();
  }, [issued]);

  async function submit(values: CreateApiKeyValues) {
    if (issuing) return;
    setIssuing(true);
    onIssuingChange?.(true);
    setFormError("");
    try {
      const result = await issueApiKey(projectId, values);
      setIssued(result);
      setCopyStatus("");
      setCreating(false);
      reset();
      const metadata: ApiKey = {
        id: result.id,
        projectId: result.projectId,
        name: result.name,
        scopes: result.scopes,
        expiresAt: result.expiresAt,
        revokedAt: result.revokedAt,
        lastUsedAt: result.lastUsedAt,
        createdAt: result.createdAt,
      };
      queryClient.setQueryData<ApiKey[]>(
        apiKeyKeys.list(projectId),
        (current = []) => [metadata, ...current],
      );
      void queryClient.invalidateQueries({
        queryKey: apiKeyKeys.list(projectId),
      });
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Không thể cấp API key. Vui lòng thử lại.",
      );
    } finally {
      setIssuing(false);
      onIssuingChange?.(false);
    }
  }

  async function copyToken() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.token);
      setCopyStatus("Đã sao chép API key.");
    } catch {
      setCopyStatus("Không thể sao chép. Hãy chọn và sao chép key thủ công.");
    }
  }

  function closeSecret() {
    setIssued(null);
    setCopyStatus("");
    createTrigger.current?.focus();
  }

  return (
    <section
      className="mt-[38px] border-t border-slate-200 pt-8"
      aria-labelledby="keys-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-5 max-[520px]:flex-col max-[520px]:items-start">
        <div>
          <span className={uiStyles.eyebrow}>QUYỀN TRUY CẬP</span>
          <h3
            id="keys-heading"
            className="mt-1.5 mb-1 text-[22px] tracking-[-0.04em]"
          >
            API keys
          </h3>
          <p className="m-0 text-[13px] text-slate-500">
            Key chỉ hiển thị một lần khi được tạo.
          </p>
        </div>
        <button
          ref={createTrigger}
          type="button"
          className={`${uiStyles.buttonPrimary} min-h-[42px]`}
          disabled={Boolean(issued) || issuing}
          aria-expanded={creating}
          aria-controls="create-key-form"
          onClick={() => {
            setFormError("");
            setCreating(true);
          }}
        >
          Tạo API key
        </button>
      </div>

      {issued ? (
        <div
          className="mt-[22px] grid gap-[11px] rounded-[10px] border border-[#9bb3e8] bg-blue-50 p-[23px] max-[520px]:p-[17px]"
          role="region"
          aria-label="API key vừa tạo"
        >
          <strong className="text-base">Hãy lưu API key này ngay</strong>
          <p className="m-0 text-[13px] leading-normal text-[#4f6082]">
            Bạn sẽ không thể xem lại sau khi đóng. Giữ key ở nơi an toàn.
          </p>
          <code className="block w-full select-all rounded-[7px] border border-[#c9d6f3] bg-white p-[15px] font-mono text-xs font-semibold [overflow-wrap:anywhere]">
            {issued.token}
          </code>
          <div className="flex flex-wrap gap-[9px] [&_button]:min-h-[42px]">
            <button
              ref={copyButton}
              type="button"
              className={uiStyles.buttonPrimary}
              onClick={() => void copyToken()}
            >
              Sao chép key
            </button>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              onClick={closeSecret}
            >
              Đã lưu key
            </button>
          </div>
          {copyStatus && (
            <p className="font-semibold text-blue-700" role="status">
              {copyStatus}
            </p>
          )}
        </div>
      ) : null}

      {creating ? (
        <form
          id="create-key-form"
          className="mt-[22px] grid gap-[21px] rounded-[10px] border border-slate-200 bg-slate-50 p-[22px] max-[520px]:p-[17px] [&_.field_input]:h-[46px] [&_.field_input]:w-full [&_.field_input]:rounded-lg [&_.field_input]:border [&_.field_input]:border-slate-300 [&_.field_input]:bg-white [&_.field_input]:px-[13px] [&_.field_select]:h-[46px] [&_.field_select]:w-full [&_.field_select]:cursor-pointer [&_.field_select]:rounded-lg [&_.field_select]:border [&_.field_select]:border-slate-300 [&_.field_select]:bg-white [&_.field_select]:px-[13px]"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <div className={uiStyles.field}>
            <label htmlFor="key-name">Tên API key</label>
            <input
              id="key-name"
              autoFocus
              placeholder="Ví dụ: Ứng dụng web"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "key-name-error" : undefined}
              {...register("name")}
            />
            {errors.name && (
              <p
                className={uiStyles.fieldError}
                id="key-name-error"
                role="alert"
              >
                {errors.name.message}
              </p>
            )}
          </div>
          <fieldset
            className="m-0 grid min-w-0 gap-2 border-0 p-0"
            aria-describedby={errors.scopes ? "key-scopes-error" : undefined}
          >
            <legend className="mb-[9px] text-[13px] font-bold">
              Quyền truy cập
            </legend>
            {scopeOptions.map((scope) => (
              <label
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-[13px] py-[11px] has-checked:border-blue-600 has-checked:bg-blue-50"
                key={scope.value}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-[17px] accent-blue-600"
                  value={scope.value}
                  {...register("scopes")}
                />
                <span className="grid gap-[3px]">
                  <strong className="text-[13px]">{scope.label}</strong>
                  <small className="text-xs leading-[1.4] text-slate-500">
                    {scope.description}
                  </small>
                </span>
              </label>
            ))}
            {errors.scopes && (
              <p
                className={uiStyles.fieldError}
                id="key-scopes-error"
                role="alert"
              >
                {errors.scopes.message}
              </p>
            )}
          </fieldset>
          <div className={uiStyles.field}>
            <label htmlFor="key-expiration">Thời hạn</label>
            <select id="key-expiration" {...register("expiration")}>
              <option value="30">30 ngày</option>
              <option value="90">90 ngày</option>
              <option value="365">365 ngày</option>
              <option value="never">Không hết hạn</option>
            </select>
          </div>
          {formError && (
            <p className={uiStyles.formError} role="alert">
              {formError}
            </p>
          )}
          <div className={uiStyles.formActions}>
            <button
              type="button"
              className={uiStyles.buttonOutline}
              disabled={issuing}
              onClick={() => {
                setCreating(false);
                reset();
                setFormError("");
                createTrigger.current?.focus();
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              className={uiStyles.buttonPrimary}
              disabled={issuing}
              aria-busy={issuing}
            >
              {issuing ? "Đang cấp..." : "Cấp key"}
            </button>
          </div>
        </form>
      ) : null}

      {keysQuery.isPending ? (
        <p
          className="mt-6 rounded-[9px] border border-dashed border-[#cbd7e8] bg-slate-50 p-[22px] text-[13px] text-slate-500"
          role="status"
        >
          Đang tải API key...
        </p>
      ) : null}
      {keysQuery.isError && !keysQuery.data ? (
        <div className="mt-6 rounded-[9px] border border-dashed border-[#cbd7e8] bg-slate-50 p-[22px] text-[13px] text-slate-500">
          <p role="alert" className="mb-2">
            Không thể tải API key.
          </p>
          <button
            type="button"
            className={uiStyles.textAction}
            onClick={() => void keysQuery.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : null}
      {keysQuery.isSuccess && keysQuery.data.length === 0 ? (
        <p className="mt-6 rounded-[9px] border border-dashed border-[#cbd7e8] bg-slate-50 p-[22px] text-[13px] text-slate-500">
          Chưa có API key nào
        </p>
      ) : null}
      {keysQuery.data && keysQuery.data.length > 0 ? (
        <ul className="mt-[23px] grid list-none gap-2.5 p-0">
          {keysQuery.data.map((key) => (
            <ApiKeyRow key={key.id} keyValue={key} projectId={projectId} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
