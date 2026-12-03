"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Link from "next/link";
import { useAuth } from "../hooks/use-auth";

export function PublicHeroActions() {
  const { user, pending, connectionError } = useAuth();

  return (
    <div className="mt-[39px] flex flex-wrap gap-3">
      {pending || connectionError ? (
        <>
          <Link className={uiStyles.buttonPrimary} href="/login">
            Đăng nhập
          </Link>
          <Link className={uiStyles.buttonOutline} href="/dashboard">
            Vào workspace
          </Link>
        </>
      ) : (
        <>
          {user ? (
            <Link className={uiStyles.buttonPrimary} href="/dashboard">
              Vào dashboard <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            <Link className={uiStyles.buttonPrimary} href="/register">
              Tạo tài khoản <span aria-hidden="true">↗</span>
            </Link>
          )}
          <Link
            className={uiStyles.buttonOutline}
            href={user ? "/docs" : "/login"}
          >
            {user ? "Xem hướng dẫn" : "Đăng nhập"}
          </Link>
        </>
      )}
    </div>
  );
}
