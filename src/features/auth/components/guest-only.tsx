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

  if (pending || user) {
    return (
      <p className="auth-checking" role="status">
        Đang kiểm tra phiên đăng nhập...
      </p>
    );
  }

  return (
    <>
      {connectionError && (
        <div className="auth-session-notice" role="alert">
          <p>
            Không thể kiểm tra phiên hiện tại. Bạn vẫn có thể đăng nhập hoặc thử
            lại.
          </p>
          <button
            type="button"
            className="button button-outline"
            onClick={retrySession}
          >
            Thử kết nối lại
          </button>
        </div>
      )}
      {children}
    </>
  );
}
