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
    <div className="project-metrics" aria-label="Tổng quan project">
      {metrics.map(({ label, value, icon: Icon, pending }) => (
        <div key={label} className="project-metric">
          <span>
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" /> {label}
          </span>
          <strong aria-busy={pending}>{value}</strong>
        </div>
      ))}
    </div>
  );
}
