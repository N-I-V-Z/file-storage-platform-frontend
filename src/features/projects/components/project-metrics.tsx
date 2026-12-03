"use client";

import { Files, HardDrive, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useApiKeys } from "@/src/features/api-keys/hooks/use-api-keys";
import { useFiles } from "@/src/features/files/hooks/use-files";
import { fileListParamsSchema } from "@/src/features/files/schemas/files.schemas";
import { useProjectUsage } from "../hooks/use-project-usage";
import { formatBytes } from "../usage-format";

const countParams = fileListParamsSchema.parse({ pageSize: 1 });

export function ProjectMetrics({
  userId,
  projectId,
}: {
  userId: string;
  projectId: string;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);
  const files = useFiles(userId, projectId, countParams);
  const usage = useProjectUsage(userId, projectId);
  const keys = useApiKeys(projectId);
  const activeKeys =
    now === null
      ? undefined
      : keys.data?.filter(
          (key) =>
            !key.revokedAt &&
            (!key.expiresAt || Date.parse(key.expiresAt) > now),
        ).length;
  const metrics = [
    {
      label: "Số tệp",
      value: files.data ? String(files.data.total) : "—",
      icon: Files,
      pending: files.isPending,
    },
    {
      label: "Dung lượng đã dùng",
      value: usage.data ? formatBytes(BigInt(usage.data.usedBytes)) : "—",
      icon: HardDrive,
      pending: usage.isPending,
    },
    {
      label: "API Keys hoạt động",
      value: activeKeys === undefined ? "—" : String(activeKeys),
      icon: KeyRound,
      pending: keys.isPending,
    },
  ];

  return (
    <div
      className="mt-[26px] mb-[7px] grid gap-3 min-[621px]:grid-cols-3"
      aria-label="Tổng quan project"
    >
      {metrics.map(({ label, value, icon: Icon, pending }) => (
        <div
          key={label}
          className="grid min-w-0 gap-[11px] rounded-[10px] border border-slate-200 bg-white px-[18px] py-[17px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] max-[620px]:grid-cols-[1fr_auto] max-[620px]:items-center max-[620px]:gap-2.5"
        >
          <span className="flex items-center gap-2 text-xs text-slate-600 [&_svg]:text-blue-600">
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" /> {label}
          </span>
          <strong
            className="text-[clamp(18px,2vw,25px)] font-bold tabular-nums max-[620px]:text-[19px]"
            aria-busy={pending}
          >
            {value}
          </strong>
        </div>
      ))}
    </div>
  );
}
