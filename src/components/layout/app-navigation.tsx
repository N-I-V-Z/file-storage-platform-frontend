"use client";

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
        className="mobile-menu-trigger"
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
          className="app-sidebar-backdrop"
          aria-label="Đóng menu"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="app-sidebar"
        className={`app-sidebar${open ? " is-open" : ""}`}
        aria-label="Điều hướng workspace"
      >
        <Link
          className="brand app-sidebar-brand"
          href="/"
          onClick={() => setOpen(false)}
        >
          <span className="brand-symbol">F</span>
          <span>
            file<span className="brand-muted">stack</span>
          </span>
        </Link>
        {children}
        <nav className="app-sidebar-nav" aria-label="Điều hướng ứng dụng">
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            aria-current={current === "workspace" ? "page" : undefined}
          >
            <Files size={17} strokeWidth={1.5} /> Workspace
          </Link>
          <Link href="/docs" onClick={() => setOpen(false)}>
            <BookOpen size={17} strokeWidth={1.5} /> Hướng dẫn API
          </Link>
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              aria-current={current === "admin" ? "page" : undefined}
            >
              <Shield size={17} strokeWidth={1.5} /> Quản trị hệ thống
            </Link>
          )}
        </nav>
        <div className="app-sidebar-profile">
          <div className="app-profile-avatar">
            <UserRound size={17} strokeWidth={1.5} />
          </div>
          <div className="app-profile-details">
            <span>Tài khoản</span>
            <strong title={user?.email}>{user?.email}</strong>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <LogOut size={17} strokeWidth={1.5} />
          </button>
        </div>
        {error && (
          <p className="form-error" role="alert">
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
    <header className="app-topbar">
      <div className="app-breadcrumb">
        <span>{section}</span>
        {project && (
          <>
            <ChevronRight size={15} aria-hidden="true" />
            <strong>{project}</strong>
          </>
        )}
      </div>
      <Link href="/docs">
        <BookOpen size={16} strokeWidth={1.5} /> API Docs
      </Link>
    </header>
  );
}
