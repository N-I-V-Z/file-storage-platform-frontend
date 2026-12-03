"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { motion, useReducedMotion } from "framer-motion";
import { useProjectUsage } from "../hooks/use-project-usage";
import { useProjectUsageBreakdown } from "../hooks/use-project-usage-breakdown";
import { formatBytes, usagePercent } from "../usage-format";

export function ProjectUsagePanel({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const usageQuery = useProjectUsage(userId, projectId);
  const breakdownQuery = useProjectUsageBreakdown(userId, projectId);
  const usage = usageQuery.data;
  const reduceMotion = useReducedMotion();
  const breakdown = breakdownQuery.data;
  const quota = usage ? BigInt(usage.quotaBytes) : BigInt(0);
  const segments = breakdown
    ? [
        { label: "Tệp", value: BigInt(breakdown.readyBytes), color: "#2563eb" },
        {
          label: "Thùng rác",
          value: BigInt(breakdown.trashBytes),
          color: "#f59e0b",
        },
        {
          label: "Giữ chỗ",
          value: BigInt(breakdown.pendingBytes),
          color: "#94a3b8",
        },
      ]
    : usage
      ? [{ label: "Đã dùng", value: BigInt(usage.usedBytes), color: "#2563eb" }]
      : [];

  return (
    <section
      className="rounded-lg border border-slate-200/90 bg-white p-[clamp(18px,2.5vw,26px)] shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      aria-labelledby="usage-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
        <div>
          <span className={uiStyles.eyebrow}>BỘ NHỚ</span>
          <h3
            id="usage-heading"
            className="mt-[5px] text-[19px] tracking-[-0.035em]"
          >
            Dung lượng lưu trữ
          </h3>
        </div>
        {usage ? (
          <span className="font-mono text-sm font-bold tabular-nums">
            {formatBytes(BigInt(usage.usedBytes))} /{" "}
            {formatBytes(BigInt(usage.quotaBytes))}
          </span>
        ) : null}
      </div>
      {usageQuery.isPending ? (
        <p className="mt-[13px] text-xs text-slate-600" role="status">
          Đang tải dung lượng...
        </p>
      ) : null}
      {usageQuery.isError ? (
        <div className="mt-[13px] text-xs text-slate-600">
          <p className="mb-2" role="alert">
            Không thể tải dung lượng.
          </p>
          <button
            type="button"
            className={uiStyles.textAction}
            onClick={() => void usageQuery.refetch()}
          >
            Thử tải dung lượng
          </button>
        </div>
      ) : null}
      {usage ? (
        <>
          <div
            className="mt-[19px] flex h-[9px] overflow-hidden rounded-full bg-[#dce5f2] [&>span]:block [&>span]:h-full [&>span]:shrink-0"
            role="progressbar"
            aria-label="Dung lượng đã sử dụng"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usagePercent(
              BigInt(usage.usedBytes),
              BigInt(usage.quotaBytes),
            )}
          >
            {segments.map((segment) => (
              <motion.span
                key={segment.label}
                title={`${segment.label}: ${formatBytes(segment.value)}`}
                className="first:rounded-l-full"
                initial={false}
                animate={{ width: `${usagePercent(segment.value, quota)}%` }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.3 }}
                style={{ backgroundColor: segment.color }}
              />
            ))}
          </div>
          <div className="mt-[11px] flex flex-wrap gap-x-4 gap-y-2">
            {segments.map((segment) => (
              <span
                key={segment.label}
                className="inline-flex items-center gap-1.5 text-[11px] tabular-nums text-slate-600"
              >
                <i
                  className="size-2 rounded-full"
                  style={{ backgroundColor: segment.color }}
                />
                {segment.label}: {formatBytes(segment.value)}
              </span>
            ))}
          </div>
          <p className="mt-[13px] text-xs text-slate-600">
            Đang giữ chỗ: {formatBytes(BigInt(usage.reservedBytes))}
          </p>
        </>
      ) : null}
      <div
        className="mt-5 border-t border-slate-200 pt-[17px]"
        aria-labelledby="usage-breakdown-heading"
      >
        <h4 id="usage-breakdown-heading" className="m-0 text-[13px]">
          Chi tiết dung lượng
        </h4>
        {breakdownQuery.isPending ? (
          <p className="mt-[13px] text-xs text-slate-600" role="status">
            Đang tải chi tiết dung lượng...
          </p>
        ) : null}
        {breakdownQuery.isError ? (
          <div className="mt-[13px] text-xs text-slate-600">
            <p className="mb-2" role="alert">
              Không thể tải chi tiết dung lượng.
            </p>
            <button
              type="button"
              className={uiStyles.textAction}
              onClick={() => void breakdownQuery.refetch()}
            >
              Thử tải chi tiết
            </button>
          </div>
        ) : null}
        {breakdownQuery.data ? (
          <>
            <dl className="mt-[14px] grid gap-[9px] [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:text-xs [&_dt]:text-slate-600 [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-bold">
              <div>
                <dt>Tệp đang dùng</dt>
                <dd>{formatBytes(BigInt(breakdownQuery.data.readyBytes))}</dd>
              </div>
              <div>
                <dt>Thùng rác · vẫn tính quota</dt>
                <dd>{formatBytes(BigInt(breakdownQuery.data.trashBytes))}</dd>
              </div>
              <div>
                <dt>Upload đang giữ chỗ</dt>
                <dd>{formatBytes(BigInt(breakdownQuery.data.pendingBytes))}</dd>
              </div>
            </dl>
            {!breakdownQuery.data.matchesBalance ? (
              <p
                className="mt-[14px] rounded-[7px] border border-[#f2c6ca] bg-[#fff7f8] px-3 py-2.5 text-xs text-[#a82a42]"
                role="alert"
              >
                Số liệu dung lượng chưa khớp với metadata tệp. Quản trị viên cần
                kiểm tra; hệ thống không tự điều chỉnh quota.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
