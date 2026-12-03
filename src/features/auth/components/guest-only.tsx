"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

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
      <p className="p-6 text-slate-600" role="status">
        Đang kiểm tra phiên đăng nhập...
      </p>
    );
  }

  return (
    <>
      {connectionError && (
        <div
          className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-[14px] text-[13px] text-slate-600 min-[601px]:flex-row min-[601px]:items-center"
          role="alert"
        >
          <p className="m-0">
            Không thể kiểm tra phiên hiện tại. Bạn vẫn có thể đăng nhập hoặc thử
            lại.
          </p>
          <button
            type="button"
            className={uiStyles.buttonOutline}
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
