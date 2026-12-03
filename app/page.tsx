import { uiStyles } from "@/src/components/ui/tailwind-styles";
import Link from "next/link";
import type { Metadata } from "next";
import { PublicHeader } from "@/src/features/auth/components/public-header";
import {
  DeveloperTerminal,
  HeroCopy,
  HeroVisual,
  SpotlightCard,
} from "@/src/features/landing/components/landing-effects";
import { readEnvironment } from "@/src/lib/env";

const homeTitle = "Lưu trữ tệp và kiểm soát truy cập | File Storage Platform";
const homeDescription =
  "Tổ chức tệp theo project, quản lý API key và theo dõi dung lượng trong một workspace lưu trữ dành cho nhà phát triển.";

export const metadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: "/" },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    url: "/",
    siteName: "File Storage Platform",
    locale: "vi_VN",
    type: "website",
    images: [
      {
        url: "/og",
        width: 1200,
        height: 630,
        alt: "File Storage Platform — Tệp của bạn. Quyền của bạn.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: homeDescription,
    images: ["/og"],
  },
};

export default function Home() {
  const apiBaseUrl = readEnvironment(process.env).publicApiBaseUrl;
  return (
    <main className={uiStyles.siteShell}>
      <PublicHeader />
      <section
        className="mx-auto grid w-[min(calc(100%-64px),1220px)] flex-1 grid-cols-1 items-center gap-[35px] py-[45px_88px] min-[851px]:grid-cols-[1.04fr_0.96fr] min-[851px]:gap-[clamp(32px,5vw,72px)] min-[851px]:py-[64px_88px]"
        aria-labelledby="hero-title"
      >
        <HeroCopy />
        <HeroVisual />
      </section>
      <section
        className="mx-auto w-[min(calc(100%-36px),1220px)] border-t border-slate-200 py-[48px_60px] min-[621px]:w-[min(calc(100%-64px),1220px)] min-[621px]:py-[76px_88px]"
        aria-labelledby="landing-flow-title"
      >
        <div className="max-w-[650px]">
          <span className={uiStyles.eyebrow}>BẮT ĐẦU TRONG BA BƯỚC</span>
          <h2
            id="landing-flow-title"
            className="my-[15px] text-[clamp(30px,3.4vw,46px)] leading-[1.15] tracking-[-0.055em]"
          >
            Một nơi rõ ràng cho từng tệp.
          </h2>
          <p className="leading-[1.7] text-slate-600">
            Từ project đầu tiên đến lúc tích hợp ứng dụng, bạn luôn biết tệp
            đang ở đâu và ai được truy cập.
          </p>
        </div>
        <div className="mt-[38px] grid gap-4 min-[851px]:grid-cols-3 [&_h3]:mt-[22px] [&_h3]:mb-[11px] [&_h3]:text-[21px] [&_h3]:tracking-[-0.04em] min-[851px]:[&_h3]:mt-[35px] [&_p]:m-0 [&_p]:text-sm [&_p]:leading-[1.65] [&_p]:text-slate-600 [&_span]:font-mono [&_span]:text-[11px] [&_span]:font-semibold [&_span]:tracking-[0.07em] [&_span]:text-blue-600">
          <SpotlightCard>
            <span>01 / PROJECT</span>
            <h3>Tạo không gian riêng</h3>
            <p>
              Nhóm tệp theo project và theo dõi dung lượng sử dụng trong cùng
              một workspace.
            </p>
          </SpotlightCard>
          <SpotlightCard>
            <span>02 / FILES</span>
            <h3>Tải lên và sắp xếp</h3>
            <p>
              Đưa tệp vào thư mục, tìm kiếm, xem trước và khôi phục từ thùng rác
              khi cần.
            </p>
          </SpotlightCard>
          <SpotlightCard>
            <span>03 / ACCESS</span>
            <h3>Cấp quyền có chủ đích</h3>
            <p>
              Tạo API key theo phạm vi truy cập để ứng dụng tải lên hoặc đọc tệp
              của project.
            </p>
          </SpotlightCard>
        </div>
      </section>
      <section
        className="mx-auto grid w-[min(calc(100%-36px),1220px)] grid-cols-1 items-center gap-[clamp(30px,6vw,90px)] border-t border-slate-200 py-[60px_75px] min-[621px]:w-[min(calc(100%-64px),1220px)] min-[621px]:py-[80px_110px] min-[851px]:grid-cols-2"
        aria-labelledby="integration-title"
      >
        <div className="max-w-[520px]">
          <span className={uiStyles.eyebrow}>DÀNH CHO NHÀ PHÁT TRIỂN</span>
          <h2
            id="integration-title"
            className="my-[15px] text-[clamp(30px,3.4vw,46px)] leading-[1.15] tracking-[-0.055em]"
          >
            Đi từ giao diện đến API khi bạn sẵn sàng.
          </h2>
          <p className="leading-[1.7] text-slate-600">
            Tệp được giữ riêng tư; API key giới hạn theo project và quyền. Xem
            hướng dẫn để bắt đầu bằng giao diện hoặc tích hợp luồng upload.
          </p>
          <Link className={`${uiStyles.buttonPrimary} mt-5`} href="/docs">
            Đọc hướng dẫn <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <DeveloperTerminal baseUrl={apiBaseUrl} />
      </section>
      <footer className="mx-auto flex w-[min(calc(100%-64px),1220px)] justify-between gap-5 border-t border-slate-200 py-6 font-mono text-[10px] font-semibold tracking-[0.06em] text-slate-600 max-[520px]:flex-col">
        <span>FILE STORAGE PLATFORM</span>
        <span>Lưu trữ có cấu trúc. Truy cập có kiểm soát.</span>
      </footer>
    </main>
  );
}
