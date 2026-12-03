"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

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
      <main className={uiStyles.dashboardError}>
        <div className={uiStyles.dashboardErrorCard}>
          <h1>Chưa xác minh được phiên</h1>
          <p>Kiểm tra kết nối, thử lại hoặc đăng nhập để mở workspace.</p>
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
        Đang kiểm tra phiên đăng nhập...
      </main>
    );

  return (
    <main className="min-h-screen">
      <div className="w-full">
        <ProjectWorkspace key={user.id} userId={user.id} />
      </div>
    </main>
  );
}
