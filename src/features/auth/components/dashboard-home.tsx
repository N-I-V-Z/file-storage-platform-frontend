"use client";

import Link from "next/link";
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
          <h1>Chưa xác minh được phiên</h1>
          <p>Kiểm tra kết nối, thử lại hoặc đăng nhập để mở workspace.</p>
          <button
            type="button"
            className="button button-primary"
            onClick={retrySession}
          >
            Thử kết nối lại
          </button>
          <Link className="button button-outline" href="/login">
            Đăng nhập
          </Link>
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
