"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { RefreshIcon } from "@/src/components/ui/refresh-icon";
import {
  Boxes,
  FileCheck2,
  Gauge,
  HardDrive,
  Hourglass,
  Users,
} from "lucide-react";
import { AppSidebar, AppTopbar } from "@/src/components/layout/app-navigation";
import {
  formatBytes,
  usagePercent,
} from "@/src/features/projects/usage-format";
import {
  useAdminAuditEvents,
  useAdminOverview,
  useAdminProjects,
} from "../hooks/use-admin-reports";
import type { AuditEvent } from "@/src/features/audit/schemas/audit.schemas";
import { AdminWorkerCard } from "./admin-worker-card";

const sectionClass =
  "mt-7 rounded-[10px] border border-slate-200 bg-white p-[clamp(22px,3vw,32px)]";
const headingClass =
  "mb-5 flex items-end justify-between gap-4 max-[520px]:items-start [&_h2]:mt-[7px] [&_h2]:text-[clamp(21px,2.5vw,28px)] [&_h2]:tracking-[-0.04em]";
const messageClass =
  "m-0 rounded-[9px] border border-dashed border-slate-200 p-5 text-[13px] text-slate-500";
const tableWrapClass =
  "max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white";
const tableClass =
  "w-full min-w-[760px] border-collapse text-left text-[13px] [&_th]:border-b [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-[13px] [&_th]:text-[11px] [&_th]:font-bold [&_th]:tracking-[0.05em] [&_th]:text-slate-500 [&_th]:uppercase [&_td]:border-b [&_td]:border-slate-200 [&_td]:px-4 [&_td]:py-[13px] [&_td]:align-top [&_td]:[overflow-wrap:anywhere] [&_tr:last-child_td]:border-0 [&_tbody_tr:hover]:bg-slate-50 [&_time]:whitespace-nowrap [&_small]:mt-1 [&_small]:block [&_small]:font-mono [&_small]:text-slate-500";
const paginationClass =
  "mt-[15px] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 [&>div]:flex [&>div]:gap-5";

const actionLabels: Record<AuditEvent["action"], string> = {
  PROJECT_CREATED: "Tạo project",
  PROJECT_RENAMED: "Đổi tên project",
  PROJECT_DELETED: "Xóa project",
  API_KEY_ISSUED: "Cấp API key",
  API_KEY_REVOKED: "Thu hồi API key",
  FILE_UPLOADED: "Tải tệp lên",
  FILE_TRASHED: "Chuyển vào thùng rác",
  FILE_RESTORED: "Khôi phục tệp",
  FILE_PURGE_REQUESTED: "Yêu cầu xóa vĩnh viễn",
  FILE_PURGED: "Đã xóa vĩnh viễn",
  SHARE_LINK_CREATED: "Tạo link chia sẻ",
  SHARE_LINK_REVOKED: "Thu hồi link chia sẻ",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function reportError(retry: () => void) {
  return (
    <div className={messageClass}>
      <p role="alert" className="mb-2">
        Không thể tải báo cáo lúc này.
      </p>
      <button type="button" className={uiStyles.textAction} onClick={retry}>
        Thử lại
      </button>
    </div>
  );
}

function Pagination({
  page,
  total,
  pageSize,
  pending,
  onPage,
}: {
  page: number;
  total: number;
  pageSize: number;
  pending: boolean;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className={paginationClass}>
      <span>
        Trang {page}/{pages} · {total} mục
      </span>
      <div>
        <button
          type="button"
          className={uiStyles.textAction}
          disabled={page <= 1 || pending}
          onClick={() => onPage(page - 1)}
        >
          Trước
        </button>
        <button
          type="button"
          className={uiStyles.textAction}
          disabled={page >= pages || pending}
          onClick={() => onPage(page + 1)}
        >
          Sau
        </button>
      </div>
    </div>
  );
}

function AdminReports({ userId }: { userId: string }) {
  const [projectPage, setProjectPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const overview = useAdminOverview(userId, true);
  const projects = useAdminProjects(userId, projectPage, true);
  const audit = useAdminAuditEvents(userId, auditPage, true);

  return (
    <>
      <AdminWorkerCard userId={userId} />
      <section
        className={sectionClass}
        aria-labelledby="admin-overview-heading"
      >
        <div className={headingClass}>
          <div>
            <span className={uiStyles.eyebrow}>BÁO CÁO / TỔNG QUAN</span>
            <h2 id="admin-overview-heading">Toàn hệ thống</h2>
          </div>
          <button
            type="button"
            className={uiStyles.iconAction}
            aria-label="Làm mới tổng quan"
            title="Làm mới tổng quan"
            onClick={() => void overview.refetch()}
            disabled={overview.isFetching}
          >
            <RefreshIcon />
          </button>
        </div>
        {overview.isPending ? (
          <p role="status" className={messageClass}>
            Đang tải tổng quan...
          </p>
        ) : null}
        {overview.isError ? reportError(() => void overview.refetch()) : null}
        {overview.data && !overview.isError ? (
          <div className="grid grid-cols-3 gap-3 max-[850px]:grid-cols-2 max-[520px]:grid-cols-1 [&>div]:grid [&>div]:min-w-0 [&>div]:gap-2.5 [&>div]:rounded-[10px] [&>div]:border [&>div]:border-slate-200 [&>div]:bg-white [&>div]:p-5 [&>div]:shadow-[0_1px_3px_rgba(15,23,42,0.04)] [&>div>span]:flex [&>div>span]:items-center [&>div>span]:gap-2 [&>div>span]:text-xs [&>div>span]:text-slate-500 [&>div>span>svg]:text-blue-600 [&>div>strong]:text-[clamp(20px,2.5vw,28px)] [&>div>strong]:tracking-[-0.04em] [&>div>strong]:tabular-nums [&>div>strong]:[overflow-wrap:anywhere]">
            <div>
              <span>
                <Users size={17} strokeWidth={1.5} /> Tài khoản
              </span>
              <strong>{overview.data.userCount.toLocaleString("vi-VN")}</strong>
            </div>
            <div>
              <span>
                <Boxes size={17} strokeWidth={1.5} /> Project
              </span>
              <strong>
                {overview.data.projectCount.toLocaleString("vi-VN")}
              </strong>
            </div>
            <div>
              <span>
                <FileCheck2 size={17} strokeWidth={1.5} /> Tệp sẵn sàng
              </span>
              <strong>{overview.data.fileCount.toLocaleString("vi-VN")}</strong>
            </div>
            <div>
              <span>
                <HardDrive size={17} strokeWidth={1.5} /> Đã sử dụng
              </span>
              <strong>{formatBytes(BigInt(overview.data.usedBytes))}</strong>
            </div>
            <div>
              <span>
                <Hourglass size={17} strokeWidth={1.5} /> Đang giữ chỗ
              </span>
              <strong>
                {formatBytes(BigInt(overview.data.reservedBytes))}
              </strong>
            </div>
            <div>
              <span>
                <Gauge size={17} strokeWidth={1.5} /> Hạn mức cộng dồn
              </span>
              <strong>{formatBytes(BigInt(overview.data.quotaBytes))}</strong>
            </div>
          </div>
        ) : null}
      </section>

      <section
        className={sectionClass}
        aria-labelledby="admin-projects-heading"
      >
        <div className={headingClass}>
          <div>
            <span className={uiStyles.eyebrow}>BÁO CÁO / PROJECT</span>
            <h2 id="admin-projects-heading">Danh sách project</h2>
          </div>
          <button
            type="button"
            className={uiStyles.iconAction}
            aria-label="Làm mới projects"
            title="Làm mới projects"
            onClick={() => void projects.refetch()}
            disabled={projects.isFetching}
          >
            <RefreshIcon />
          </button>
        </div>
        {projects.isPending ? (
          <p role="status" className={messageClass}>
            Đang tải project...
          </p>
        ) : null}
        {projects.isError ? reportError(() => void projects.refetch()) : null}
        {projects.data && !projects.isError ? (
          projects.data.total === 0 ? (
            <p className={messageClass}>Chưa có project nào.</p>
          ) : (
            <>
              <div className={tableWrapClass}>
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th scope="col">Project</th>
                      <th scope="col">Chủ sở hữu</th>
                      <th scope="col">Đã dùng</th>
                      <th scope="col">Hạn mức</th>
                      <th scope="col">Tạo lúc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.data.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.id}</small>
                        </td>
                        <td className="font-mono">{item.ownerId}</td>
                        <td>
                          <span>{formatBytes(BigInt(item.usedBytes))}</span>
                          <div
                            className="mt-1.5 h-[5px] w-[105px] overflow-hidden rounded-full bg-slate-200 [&>span]:block [&>span]:h-full [&>span]:rounded-full [&>span]:bg-blue-600"
                            role="progressbar"
                            aria-label={`Dung lượng đã dùng của ${item.name}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={usagePercent(
                              BigInt(item.usedBytes),
                              BigInt(item.quotaBytes),
                            )}
                          >
                            <span
                              style={{
                                width: `${usagePercent(BigInt(item.usedBytes), BigInt(item.quotaBytes))}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td>{formatBytes(BigInt(item.quotaBytes))}</td>
                        <td>
                          <time dateTime={item.createdAt}>
                            {dateLabel(item.createdAt)}
                          </time>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={projectPage}
                total={projects.data.total}
                pageSize={projects.data.pageSize}
                pending={projects.isFetching}
                onPage={setProjectPage}
              />
            </>
          )
        ) : null}
      </section>

      <section className={sectionClass} aria-labelledby="admin-audit-heading">
        <div className={headingClass}>
          <div>
            <span className={uiStyles.eyebrow}>BÁO CÁO / NHẬT KÝ</span>
            <h2 id="admin-audit-heading">Hoạt động gần đây</h2>
          </div>
          <button
            type="button"
            className={uiStyles.iconAction}
            aria-label="Làm mới hoạt động"
            title="Làm mới hoạt động"
            onClick={() => void audit.refetch()}
            disabled={audit.isFetching}
          >
            <RefreshIcon />
          </button>
        </div>
        {audit.isPending ? (
          <p role="status" className={messageClass}>
            Đang tải nhật ký...
          </p>
        ) : null}
        {audit.isError ? reportError(() => void audit.refetch()) : null}
        {audit.data && !audit.isError ? (
          audit.data.total === 0 ? (
            <p className={messageClass}>Chưa có hoạt động nào.</p>
          ) : (
            <>
              <div className={tableWrapClass}>
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th scope="col">Thời điểm</th>
                      <th scope="col">Hoạt động</th>
                      <th scope="col">Project</th>
                      <th scope="col">Thực hiện bởi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.data.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <time dateTime={item.occurredAt}>
                            {dateLabel(item.occurredAt)}
                          </time>
                        </td>
                        <td>{actionLabels[item.action]}</td>
                        <td className="font-mono">{item.projectId}</td>
                        <td className="font-mono">
                          {item.actorType}
                          {item.actorId ? ` · ${item.actorId.slice(0, 8)}` : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={auditPage}
                total={audit.data.total}
                pageSize={audit.data.pageSize}
                pending={audit.isFetching}
                onPage={setAuditPage}
              />
            </>
          )
        ) : null}
      </section>
    </>
  );
}

export function AdminDashboard() {
  const router = useRouter();
  const { user, pending, connectionError, retrySession } = useAuth();

  useEffect(() => {
    if (!pending && !user && !connectionError) router.replace("/login");
  }, [pending, user, connectionError, router]);

  if (connectionError && !user)
    return (
      <main className={uiStyles.dashboardError}>
        <div className={uiStyles.dashboardErrorCard}>
          <h1>Chưa xác minh được phiên</h1>
          <p>Kiểm tra kết nối, thử lại hoặc đăng nhập.</p>
          <button
            type="button"
            className={uiStyles.buttonPrimary}
            onClick={retrySession}
          >
            Thử kết nối lại
          </button>
          <Link className={uiStyles.buttonOutline} href="/login">
            Đăng nhập
          </Link>
        </div>
      </main>
    );

  if (pending || !user)
    return (
      <main className={uiStyles.dashboardLoading} role="status">
        Đang kiểm tra quyền truy cập...
      </main>
    );
  if (user.role !== "ADMIN")
    return (
      <main className={uiStyles.dashboardError}>
        <div className={uiStyles.dashboardErrorCard}>
          <h1>Không có quyền truy cập</h1>
          <p>Tài khoản này không có quyền xem báo cáo quản trị.</p>
          <Link className={uiStyles.buttonPrimary} href="/dashboard">
            Về workspace
          </Link>
        </div>
      </main>
    );

  return (
    <main className="grid min-h-screen grid-cols-[240px_minmax(0,1fr)] max-[850px]:grid-cols-1">
      <AppSidebar current="admin" />
      <div className="min-w-0 px-[clamp(20px,3.5vw,56px)] pb-20">
        <AppTopbar section="Quản trị hệ thống" />
        <span className={`${uiStyles.eyebrow} mt-8 block`}>
          QUẢN TRỊ / BÁO CÁO
        </span>
        <h1 className="mt-[18px] mb-2.5 text-[clamp(34px,3.8vw,52px)] tracking-[-0.065em]">
          Tổng quan hệ thống.
        </h1>
        <p className="leading-[1.6] text-slate-600">
          Báo cáo chỉ đọc về dung lượng, project và hoạt động.
        </p>
        <AdminReports userId={user.id} />
      </div>
    </main>
  );
}
