import { uiStyles } from "@/src/components/ui/tailwind-styles";
import type { Metadata } from "next";
import { AuthForm } from "@/src/features/auth/components/auth-form";
import { GuestOnly } from "@/src/features/auth/components/guest-only";

export const metadata: Metadata = {
  title: "Đăng nhập",
  description: "Đăng nhập vào không gian lưu trữ File Storage Platform.",
};

export default function LoginPage() {
  return (
    <GuestOnly>
      <div className="w-[min(100%,430px)]">
        <span className={uiStyles.eyebrow}>CHÀO MỪNG TRỞ LẠI</span>
        <h1 className="my-[17px_9px] text-[clamp(34px,3.2vw,44px)] leading-[1.15] tracking-[-0.05em]">
          Đăng nhập
        </h1>
        <p className="mb-[38px] text-sm leading-[1.65] text-slate-600">
          Truy cập không gian lưu trữ của bạn.
        </p>
        <AuthForm mode="login" />
      </div>
    </GuestOnly>
  );
}
