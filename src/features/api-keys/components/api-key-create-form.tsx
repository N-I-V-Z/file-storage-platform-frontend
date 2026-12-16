"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { ApiError } from "@/src/lib/http/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { issueApiKey } from "../api/api-keys.api";
import {
  createApiKeyFormSchema,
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

export function ApiKeyCreateForm({
  projectId,
  onCreated,
  onCancel,
  onIssuingChange,
}: {
  projectId: string;
  onCreated: (key: IssuedApiKey) => void;
  onCancel: () => void;
  onIssuingChange: (busy: boolean) => void;
}) {
  const [issuing, setIssuing] = useState(false);
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateApiKeyValues>({
    resolver: zodResolver(createApiKeyFormSchema),
    defaultValues: { name: "", scopes: ["files:read"], expiration: "90" },
  });

  async function submit(values: CreateApiKeyValues) {
    if (issuing) return;
    setIssuing(true);
    onIssuingChange(true);
    setFormError("");
    try {
      onCreated(await issueApiKey(projectId, values));
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Không thể cấp API key. Vui lòng thử lại.",
      );
    } finally {
      setIssuing(false);
      onIssuingChange(false);
    }
  }

  return (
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
          <p className={uiStyles.fieldError} id="key-name-error" role="alert">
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
          <p className={uiStyles.fieldError} id="key-scopes-error" role="alert">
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
          onClick={onCancel}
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
  );
}
