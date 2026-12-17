"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { apiKeyKeys } from "../api/api-keys.keys";
import { useApiKeys } from "../hooks/use-api-keys";
import type { ApiKey, IssuedApiKey } from "../schemas/api-keys.schemas";
import { ApiKeyCreateForm } from "./api-key-create-form";
import { ApiKeyRow } from "./api-key-row";
import { IssuedKeyDialog } from "./issued-key-dialog";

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
  const createTrigger = useRef<HTMLButtonElement>(null);

  function handleCreated(result: IssuedApiKey) {
    setIssued(result);
    setCreating(false);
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
          onClick={() => setCreating(true)}
        >
          Tạo API key
        </button>
      </div>

      {issued ? (
        <IssuedKeyDialog
          issued={issued}
          onClose={() => {
            setIssued(null);
            createTrigger.current?.focus();
          }}
        />
      ) : null}
      {creating ? (
        <ApiKeyCreateForm
          projectId={projectId}
          onCreated={handleCreated}
          onIssuingChange={(busy) => {
            setIssuing(busy);
            onIssuingChange?.(busy);
          }}
          onCancel={() => {
            setCreating(false);
            createTrigger.current?.focus();
          }}
        />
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
