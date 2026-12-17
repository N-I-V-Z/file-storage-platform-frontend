import { uiStyles } from "@/src/components/ui/tailwind-styles";
import type { ReactNode } from "react";
import { BookOpen } from "lucide-react";
import { PublicHeader } from "@/src/features/auth/components/public-header";

export function DocsShell({ children }: { children: ReactNode }) {
  return (
    <main className={`${uiStyles.siteShell} docs-site`}>
      <PublicHeader />
      <div className="mx-auto grid w-[calc(100%-32px)] max-w-[1440px] gap-7 min-[851px]:w-[calc(100%-48px)] min-[851px]:grid-cols-[246px_minmax(0,1fr)] min-[851px]:gap-[clamp(28px,4vw,76px)]">
        <aside
          className="self-start py-2.5 min-[851px]:sticky min-[851px]:top-0 min-[851px]:max-h-screen min-[851px]:overflow-y-auto min-[851px]:py-[34px] min-[851px]:pb-12"
          aria-label="Điều hướng tài liệu"
        >
          <div className="hidden items-center gap-[9px] px-3 pb-[18px] font-semibold min-[851px]:flex">
            <BookOpen size={17} strokeWidth={1.5} /> Tài liệu
          </div>
          <nav
            className="flex gap-[3px] overflow-x-auto pb-[7px] min-[851px]:grid min-[851px]:overflow-visible min-[851px]:pb-0"
            aria-label="Các phần hướng dẫn"
          >
            {[
              ["#bat-dau", "Bắt đầu"],
              ["#upload-file-lon", "Upload file lớn"],
              ["#endpoint", "Endpoint API key"],
              ["#webhook", "Webhook"],
              ["#phan-hoi", "Phản hồi và lỗi"],
              ["#ai-skill", "Tải AI skill"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="flex min-h-[38px] shrink-0 items-center rounded-lg px-3 py-[7px] text-[13px] font-semibold whitespace-nowrap text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
              >
                {label}
              </a>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 max-w-[920px] pt-[18px] pb-[100px] min-[851px]:pt-[42px]">
          {children}
        </div>
      </div>
    </main>
  );
}
