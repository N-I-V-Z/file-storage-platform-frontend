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
    <main className="site-shell">
      <PublicHeader />
      <section className="hero" aria-labelledby="hero-title">
        <HeroCopy />
        <HeroVisual />
      </section>
      <section className="landing-section" aria-labelledby="landing-flow-title">
        <div className="section-heading">
          <span className="eyebrow">BẮT ĐẦU TRONG BA BƯỚC</span>
          <h2 id="landing-flow-title">Một nơi rõ ràng cho từng tệp.</h2>
          <p>
            Từ project đầu tiên đến lúc tích hợp ứng dụng, bạn luôn biết tệp
            đang ở đâu và ai được truy cập.
          </p>
        </div>
        <div className="landing-steps">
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
        className="landing-integration"
        aria-labelledby="integration-title"
      >
        <div>
          <span className="eyebrow">DÀNH CHO NHÀ PHÁT TRIỂN</span>
          <h2 id="integration-title">
            Đi từ giao diện đến API khi bạn sẵn sàng.
          </h2>
          <p>
            Tệp được giữ riêng tư; API key giới hạn theo project và quyền. Xem
            hướng dẫn để bắt đầu bằng giao diện hoặc tích hợp luồng upload.
          </p>
          <Link className="button button-primary" href="/docs">
            Đọc hướng dẫn <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <DeveloperTerminal baseUrl={apiBaseUrl} />
      </section>
      <footer className="site-footer">
        <span>FILE STORAGE PLATFORM</span>
        <span>Lưu trữ có cấu trúc. Truy cập có kiểm soát.</span>
      </footer>
    </main>
  );
}
