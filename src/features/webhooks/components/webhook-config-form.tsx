"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { uiStyles } from "@/src/components/ui/tailwind-styles";
import {
  createWebhookSchema,
  type CreateWebhookValues,
} from "../schemas/webhooks.schemas";

const eventLabels = {
  "file.ready": "Tệp sẵn sàng",
  "upload.failed": "Upload thất bại",
} as const;

export function WebhookConfigForm({
  initial,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: CreateWebhookValues;
  busy: boolean;
  onSubmit: (values: CreateWebhookValues) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<CreateWebhookValues>({
    resolver: zodResolver(createWebhookSchema),
    defaultValues: initial,
  });
  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="mt-5 grid gap-4 rounded-xl border border-blue-200 bg-blue-50/50 p-5"
    >
      <label
        className="grid gap-1.5 text-sm font-semibold text-slate-800"
        htmlFor="webhook-url"
      >
        URL HTTPS
        <input
          id="webhook-url"
          type="url"
          autoComplete="url"
          placeholder="https://example.com/webhooks/file-storage"
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 font-normal text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          {...form.register("url")}
        />
      </label>
      {form.formState.errors.url && (
        <p role="alert" className="m-0 text-xs text-rose-700">
          {form.formState.errors.url.message}
        </p>
      )}
      <fieldset className="grid gap-2 text-sm">
        <legend className="mb-2 font-semibold text-slate-800">Sự kiện</legend>
        {(["file.ready", "upload.failed"] as const).map((event) => (
          <label key={event} className="flex items-center gap-2 text-slate-700">
            <input
              type="checkbox"
              value={event}
              className="size-4 accent-blue-600"
              {...form.register("events")}
            />{" "}
            {eventLabels[event]}
          </label>
        ))}
      </fieldset>
      {form.formState.errors.events && (
        <p role="alert" className="m-0 text-xs text-rose-700">
          {form.formState.errors.events.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className={uiStyles.buttonPrimary}
          disabled={busy}
        >
          Lưu và cấp secret
        </button>
        <button
          type="button"
          className={uiStyles.buttonOutline}
          onClick={onCancel}
        >
          Hủy
        </button>
      </div>
    </form>
  );
}
