"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Link from "next/link";
import { useAuth } from "../hooks/use-auth";

export function PublicHeader() {
  const { user, pending, connectionError } = useAuth();

  return (
    <header className={uiStyles.siteHeader}>
      <Link
        className={uiStyles.brand}
        href="/"
        aria-label="File Storage Platform, trang chủ"
      >
        <span className={uiStyles.brandSymbol}>F</span>
        <span>
          file<span className={uiStyles.brandMuted}>stack</span>
        </span>
      </Link>
      <nav aria-label="Điều hướng chính" className={uiStyles.headerActions}>
        <Link className={uiStyles.textLink} href="/docs">
          Hướng dẫn
        </Link>
        {user ? (
          <Link className={uiStyles.buttonSmall} href="/dashboard">
            Vào dashboard
          </Link>
        ) : pending || connectionError ? (
          <>
            <Link className={uiStyles.textLink} href="/login">
              Đăng nhập
            </Link>
            <Link className={uiStyles.buttonSmall} href="/dashboard">
              Vào workspace
            </Link>
          </>
        ) : (
          <>
            <Link
              className={`${uiStyles.textLink} guest-login-link max-[620px]:hidden`}
              href="/login"
            >
              Đăng nhập
            </Link>
            <Link className={uiStyles.buttonSmall} href="/register">
              Bắt đầu
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
