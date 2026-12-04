"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Check, Copy } from "lucide-react";
import { ApiError } from "@/src/lib/http/api-client";
import { issueApiKey, revokeApiKey } from "../api/api-keys.api";
import { apiKeyKeys } from "../api/api-keys.keys";
import { useApiKeys } from "../hooks/use-api-keys";
import {
  createApiKeyFormSchema,
  type ApiKey,
  type CreateApiKeyValues,
  type IssuedApiKey,
} from "../schemas/api-keys.schemas";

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
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const createTrigger = useRef<HTMLButtonElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const successNotice = useRef<HTMLParagraphElement>(null);
  const returnFocusId = useRef<string | null>(null);

  async function copyKeyId(keyId: string) {
    try {
      await navigator.clipboard.writeText(keyId);
      setCopiedKeyId(keyId);
      window.setTimeout(() => setCopiedKeyId(null), 2000);
    } catch {
      setCopiedKeyId(null);
    }
  }
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateApiKeyValues>({
    resolver: zodResolver(createApiKeyFormSchema),
    defaultValues: { name: "", scopes: ["files:read"], expiration: "90" },
  });
  const revokeMutation = useMutation({
    mutationFn: (keyId: string) => revokeApiKey(projectId, keyId),
  });

  useEffect(() => {
    if (issued) copyButton.current?.focus();
  }, [issued]);
  useEffect(() => {
    if (successMessage) successNotice.current?.focus();
  }, [successMessage]);
  useEffect(() => {
    if (!confirmId && returnFocusId.current) {
      document.getElementById(`revoke-${returnFocusId.current}`)?.focus();
      returnFocusId.current = null;
    }
  }, [confirmId]);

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

  async function confirmRevoke(key: ApiKey) {
    setRevokeError("");
    setSuccessMessage("");
    try {
      await revokeMutation.mutateAsync(key.id);
      setConfirmId(null);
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
            <li
              key={key.id}
              className="min-w-0 rounded-lg border border-slate-200 bg-white p-5 hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-[14px] max-[520px]:flex-col">
                <div>
                  <h4 className="mr-2.5 inline text-[15px] [overflow-wrap:anywhere]">
                    {key.name}
                  </h4>
                  <div className="my-[5px] inline-flex items-center gap-[7px] text-slate-500">
                    <code className="text-[11px]">
                      fsp_{key.id.slice(0, 8)}…••••
                    </code>
                    <button
                      type="button"
                      className="grid size-[26px] place-items-center rounded-md border border-slate-200 bg-white text-blue-600 hover:bg-blue-50"
                      onClick={() => void copyKeyId(key.id)}
                      aria-label={`Sao chép ID khóa ${key.name}`}
                      title="Chỉ sao chép ID; secret không thể xem lại"
                    >
                      {copiedKeyId === key.id ? (
                        <Check size={14} />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-bold ${keyStatus(key) === "Đã thu hồi" ? "bg-slate-100 text-slate-500" : keyStatus(key) === "Hết hạn" ? "bg-orange-50 text-amber-700" : "bg-[#eaf7f2] text-[#187459]"}`}
                  >
                    {keyStatus(key)}
                  </span>
                </div>
                {keyStatus(key) === "Đang hoạt động" && confirmId !== key.id ? (
                  <button
                    id={`revoke-${key.id}`}
                    type="button"
                    className={`${uiStyles.textAction} whitespace-nowrap text-red-700`}
                    onClick={() => {
                      setConfirmId(key.id);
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
              {confirmId === key.id ? (
                <div className="mt-4 grid gap-[11px] rounded-lg border border-[#f0c9d0] bg-[#fff7f8] p-[15px]">
                  <p className="m-0 text-[13px] leading-normal text-[#7e2435]">
                    Thu hồi key {key.name}? Ứng dụng dùng key này sẽ mất quyền
                    truy cập ngay. Không thể hoàn tác.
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
                        returnFocusId.current = key.id;
                        setConfirmId(null);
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
                      onClick={() => void confirmRevoke(key)}
                    >
                      {revokeMutation.isPending
                        ? "Đang thu hồi..."
                        : "Xác nhận thu hồi"}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
