"use client";

import Link from "next/link";
import { useAuth } from "../hooks/use-auth";

export function PublicHeroActions() {
  const { user, pending, connectionError } = useAuth();

  return (
    <div className="mt-[39px] flex flex-wrap gap-3">
      {pending || connectionError ? (
        <>
          <Link className="button button-primary" href="/login">
            Đăng nhập
          </Link>
          <Link className="button button-outline" href="/dashboard">
            Vào workspace
          </Link>
        </>
      ) : (
        <>
          {user ? (
            <Link className="button button-primary" href="/dashboard">
              Vào dashboard <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            <Link className="button button-primary" href="/register">
              Tạo tài khoản <span aria-hidden="true">↗</span>
            </Link>
          )}
          <Link
            className="button button-outline"
            href={user ? "/docs" : "/login"}
          >
            {user ? "Xem hướng dẫn" : "Đăng nhập"}
          </Link>
        </>
      )}
    </div>
  );
}
