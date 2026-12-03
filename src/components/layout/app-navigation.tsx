"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  ChevronRight,
  Files,
  LogOut,
  Menu,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/src/features/auth/hooks/use-auth";

export function AppSidebar({
  children,
  current,
}: {
  children?: ReactNode;
  current: "workspace" | "admin";
}) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      await logout();
      router.replace("/login");
    } catch {
      setError("Không thể đăng xuất lúc này. Vui lòng thử lại.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="fixed top-2 left-3 z-40 hidden size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.08)] max-[850px]:grid"
        aria-expanded={open}
        aria-controls="app-sidebar"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-[29] hidden size-full bg-slate-900/40 max-[850px]:block"
          aria-label="Đóng menu"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="app-sidebar"
        className={`sticky top-0 z-[15] flex h-screen min-w-0 flex-col self-start border-r border-slate-200 bg-white px-[14px] pt-6 pb-4 max-[850px]:fixed max-[850px]:left-0 max-[850px]:z-30 max-[850px]:hidden max-[850px]:h-dvh max-[850px]:w-[min(280px,86vw)] max-[850px]:overflow-y-auto max-[850px]:px-4 max-[850px]:pt-[68px] max-[850px]:pb-4 max-[850px]:shadow-[12px_0_35px_rgba(15,23,42,0.14)] ${open ? "max-[850px]:flex" : ""}`}
        aria-label="Điều hướng workspace"
      >
        <Link
          className={`${uiStyles.brand} px-2 pb-[25px] text-xl max-[850px]:pb-2.5`}
          href="/"
          onClick={() => setOpen(false)}
        >
          <span className={uiStyles.brandSymbol}>F</span>
          <span>
            file<span className={uiStyles.brandMuted}>stack</span>
          </span>
        </Link>
        {children}
        <nav
          className="mt-[34px] grid gap-1 max-[850px]:mt-[13px] max-[850px]:flex max-[850px]:overflow-x-auto"
          aria-label="Điều hướng ứng dụng"
        >
          <Link
            href="/dashboard"
            className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-[11px] text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700 motion-reduce:transition-none max-[850px]:shrink-0"
            onClick={() => setOpen(false)}
            aria-current={current === "workspace" ? "page" : undefined}
          >
            <Files size={17} strokeWidth={1.5} /> Workspace
          </Link>
          <Link
            className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-[11px] text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 motion-reduce:transition-none max-[850px]:shrink-0"
            href="/docs"
            onClick={() => setOpen(false)}
          >
            <BookOpen size={17} strokeWidth={1.5} /> Hướng dẫn API
          </Link>
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="flex min-h-[42px] items-center gap-2.5 rounded-lg px-[11px] text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700 motion-reduce:transition-none max-[850px]:shrink-0"
              onClick={() => setOpen(false)}
              aria-current={current === "admin" ? "page" : undefined}
            >
              <Shield size={17} strokeWidth={1.5} /> Quản trị hệ thống
            </Link>
          )}
        </nav>
        <div className="mt-auto flex min-w-0 items-center gap-2 rounded-[10px] border border-slate-200 bg-slate-50 px-[7px] py-2.5 max-[850px]:mt-3">
          <div className="grid size-[30px] shrink-0 place-items-center rounded-[7px] bg-blue-100 text-blue-700">
            <UserRound size={17} strokeWidth={1.5} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] text-slate-600">Tài khoản</span>
            <strong className="block truncate text-[11px]" title={user?.email}>
              {user?.email}
            </strong>
          </div>
          <button
            type="button"
            className="grid size-8 shrink-0 place-items-center rounded-md text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <LogOut size={17} strokeWidth={1.5} />
          </button>
        </div>
        {error && (
          <p className={uiStyles.formError} role="alert">
            {error}
          </p>
        )}
      </aside>
    </>
  );
}

export function AppTopbar({
  section,
  project,
}: {
  section: string;
  project?: string;
}) {
  return (
    <header className="sticky top-0 z-10 mx-[calc(-1*clamp(20px,3.5vw,56px))] mb-[35px] flex min-h-14 items-center justify-between border-b border-slate-200 bg-white/80 px-[clamp(20px,3.5vw,56px)] backdrop-blur-md max-[620px]:mb-[25px] max-[850px]:pl-16">
      <div className="inline-flex items-center gap-[7px] text-xs text-slate-600">
        <span>{section}</span>
        {project && (
          <>
            <ChevronRight size={15} aria-hidden="true" />
            <strong className="font-bold text-slate-900">{project}</strong>
          </>
        )}
      </div>
      <Link
        className="inline-flex items-center gap-[7px] text-xs text-slate-600 transition-colors hover:text-blue-600 max-[620px]:text-[0px] max-[620px]:[&_svg]:size-[18px]"
        href="/docs"
      >
        <BookOpen size={16} strokeWidth={1.5} /> API Docs
      </Link>
    </header>
  );
}
