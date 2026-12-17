"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  explorerFiltersSchema,
  type ExplorerFilters,
} from "../schemas/files.schemas";

const CONTENT_TYPES = [
  ["all", "Tất cả loại"],
  ["image/png", "PNG"],
  ["image/jpeg", "JPEG"],
  ["image/webp", "WebP"],
  ["application/pdf", "PDF"],
  ["video/mp4", "MP4"],
  ["application/zip", "ZIP"],
] as const;
const SORT_OPTIONS = [
  ["newest", "Mới nhất"],
  ["oldest", "Cũ nhất"],
  ["name-asc", "Tên A–Z"],
  ["name-desc", "Tên Z–A"],
  ["size-asc", "Nhỏ nhất"],
  ["size-desc", "Lớn nhất"],
] as const;

export function FileFilterBar({
  onApply,
}: {
  onApply: (values: ExplorerFilters) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ExplorerFilters>({
    resolver: zodResolver(explorerFiltersSchema),
    defaultValues: { search: "", contentType: "all", sort: "newest" },
  });
  return (
    <form
      className="mt-[22px] grid grid-cols-1 items-end gap-2.5 rounded-[9px] border border-slate-200 bg-slate-50 p-4 min-[521px]:grid-cols-2 min-[981px]:grid-cols-[minmax(180px,1fr)_minmax(130px,170px)_minmax(130px,170px)_auto] max-[620px]:p-[14px]"
      noValidate
      onSubmit={handleSubmit(onApply)}
    >
      <div className="grid min-w-0 gap-[7px]">
        <label htmlFor="file-search" className="text-xs font-bold">
          Tìm tệp
        </label>
        <input
          id="file-search"
          className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900 aria-invalid:border-red-600"
          type="search"
          placeholder="Tên tệp"
          aria-invalid={Boolean(errors.search)}
          aria-describedby={errors.search ? "file-search-error" : undefined}
          {...register("search")}
        />
        {errors.search && (
          <p
            id="file-search-error"
            role="alert"
            className={uiStyles.fieldError}
          >
            {errors.search.message}
          </p>
        )}
      </div>
      <div className="grid min-w-0 gap-[7px]">
        <label htmlFor="file-type" className="text-xs font-bold">
          Loại tệp
        </label>
        <select
          id="file-type"
          className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900"
          {...register("contentType")}
        >
          {CONTENT_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid min-w-0 gap-[7px]">
        <label htmlFor="file-sort" className="text-xs font-bold">
          Sắp xếp
        </label>
        <select
          id="file-sort"
          className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-[11px] text-[13px] text-slate-900"
          {...register("sort")}
        >
          {SORT_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className={`${uiStyles.buttonOutline} !min-h-[42px] !px-[14px]`}
      >
        Áp dụng
      </button>
    </form>
  );
}
