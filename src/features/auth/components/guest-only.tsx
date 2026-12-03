"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "../hooks/use-auth";

export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, pending, connectionError, retrySession } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!pending && user) router.replace("/dashboard");
  }, [pending, user, router]);

  if (connectionError && !user)
    return (
      <div className="auth-checking" role="alert">
        <p>Máy chủ đang khởi động hoặc kết nối tạm thời gián đoạn.</p>
        <button
          type="button"
          className="button button-outline"
          onClick={retrySession}
        >
          Thử kết nối lại
        </button>
      </div>
    );

  if (pending || user) {
    return (
      <p className="auth-checking" role="status">
        Đang kiểm tra phiên đăng nhập...
      </p>
    );
  }

  return children;
}
