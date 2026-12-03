import { uiStyles } from "@/src/components/ui/tailwind-styles";
import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen grid-cols-1 min-[851px]:grid-cols-[minmax(340px,43%)_1fr]">
      <div className="relative flex min-h-[210px] flex-col justify-between overflow-hidden bg-[#0b1120] px-8 py-[25px] text-white after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent_95%,#ffffff0d_95%),linear-gradient(transparent_95%,#ffffff0d_95%)] after:bg-[length:52px_52px] after:[mask-image:linear-gradient(to_top,#000,transparent_75%)] after:content-[''] before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(rgba(148,163,184,0.065)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.065)_1px,transparent_1px)] before:bg-[length:46px_46px] before:[mask-image:linear-gradient(to_bottom,black,transparent_90%)] before:content-[''] min-[851px]:p-[54px_clamp(32px,5vw,90px)]">
        <Link className={uiStyles.brand} href="/">
          <span
            className={`${uiStyles.brandSymbol} !bg-[#f2f6ff] !text-[#162a49]`}
          >
            F
          </span>
          <span>
            file<span className="text-[#9eb7ff]">stack</span>
          </span>
        </Link>
        <div className="relative z-10 hidden max-w-[410px] min-[851px]:block">
          <span className="mb-[27px] inline-flex items-center gap-[7px] rounded-full border border-emerald-300/30 bg-emerald-500/10 px-2.5 py-[7px] font-mono text-[11px] font-semibold text-green-200">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-green-400 shadow-[0_0_10px_#4ade80]"
            />{" "}
            All Systems Operational
          </span>
          <span className={`${uiStyles.eyebrow} !text-[#94b6ff]`}>
            MỘT WORKSPACE, MỌI PROJECT
          </span>
          <h2 className="my-[19px] text-[clamp(40px,3.5vw,58px)] leading-[1.12] tracking-[-0.055em]">
            Mọi tệp tin, một nơi để bắt đầu.
          </h2>
          <p className="text-[15px] leading-[1.75] text-[#b7c5dc]">
            Một không gian lưu trữ có cấu trúc, được thiết kế để bạn kiểm soát
            từng quyền truy cập.
          </p>
        </div>
        <div className="flex justify-between font-mono text-[10px] font-semibold tracking-[0.08em] text-[#95a9c9]">
          FILE STORAGE PLATFORM <span>© 2026</span>
        </div>
      </div>
      <div className="flex min-h-[calc(100vh-210px)] items-center justify-center bg-white px-8 py-[60px] min-[851px]:min-h-0">
        {children}
      </div>
    </main>
  );
}
