import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import { PublicHeader } from "@/src/features/auth/components/public-header";
import { docsTopics } from "../reference";

export function DocsShell({
  children,
  current,
}: {
  children: ReactNode;
  current?: string;
}) {
  return (
    <main className="site-shell docs-site">
      <PublicHeader />
      <div className="reference-layout">
        <aside className="reference-sidebar" aria-label="Điều hướng tài liệu">
          <div className="reference-sidebar-title">
            <BookOpen size={17} strokeWidth={1.5} /> Tài liệu
          </div>
          <nav aria-label="Các chủ đề">
            <Link
              className={!current ? "current" : ""}
              href="/docs"
              aria-current={!current ? "page" : undefined}
            >
              Bắt đầu
            </Link>
            <span className="reference-nav-label">API REFERENCE</span>
            {docsTopics.map((topic) => (
              <Link
                key={topic.slug}
                href={`/docs/${topic.slug}`}
                className={current === topic.slug ? "current" : ""}
                aria-current={current === topic.slug ? "page" : undefined}
              >
                {topic.title}
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </aside>
        <div className="reference-main">{children}</div>
      </div>
    </main>
  );
}
