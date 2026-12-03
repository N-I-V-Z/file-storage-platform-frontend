"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../hooks/use-auth";
import { ProjectWorkspace } from "@/src/features/projects/components/project-workspace";

export function DashboardHome() {
  const router = useRouter();
  const { user, pending, connectionError, retrySession } = useAuth();

  useEffect(() => {
    if (!pending && !user && !connectionError) router.replace("/login");
  }, [pending, user, connectionError, router]);

  if (connectionError && !user)
    return (
      <main className="dashboard-error">
        <div className="dashboard-error-card">
          <h1>Đang kết nối máy chủ</h1>
          <p>
            Máy chủ có thể đang khởi động. Phiên đăng nhập của bạn chưa bị xóa.
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={retrySession}
          >
            Thử kết nối lại
          </button>
        </div>
      </main>
    );

  if (pending || !user)
    return (
      <main className="dashboard-loading" role="status">
        Đang kiểm tra phiên đăng nhập...
      </main>
    );

  return (
    <main className="dashboard-shell app-frame">
      <div className="dashboard-content app-frame-content">
        <ProjectWorkspace key={user.id} userId={user.id} />
      </div>
    </main>
  );
}
