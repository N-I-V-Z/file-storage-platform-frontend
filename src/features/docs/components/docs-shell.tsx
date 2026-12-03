import type { ReactNode } from "react";
import { BookOpen } from "lucide-react";
import { PublicHeader } from "@/src/features/auth/components/public-header";

export function DocsShell({ children }: { children: ReactNode }) {
  return (
    <main className="site-shell docs-site">
      <PublicHeader />
      <div className="reference-layout">
        <aside className="reference-sidebar" aria-label="Điều hướng tài liệu">
          <div className="reference-sidebar-title">
            <BookOpen size={17} strokeWidth={1.5} /> Tài liệu
          </div>
          <nav aria-label="Các phần hướng dẫn">
            <a href="#bat-dau">Bắt đầu</a>
            <a href="#endpoint">Endpoint API key</a>
            <a href="#phan-hoi">Phản hồi và lỗi</a>
            <a href="#ai-skill">Tải AI skill</a>
          </nav>
        </aside>
        <div className="reference-main">{children}</div>
      </div>
    </main>
  );
}
