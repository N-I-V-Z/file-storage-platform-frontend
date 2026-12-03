import { uiStyles } from "@/src/components/ui/tailwind-styles";
import type { Metadata } from "next";
import { AuthForm } from "@/src/features/auth/components/auth-form";
import { GuestOnly } from "@/src/features/auth/components/guest-only";

export const metadata: Metadata = {
  title: "Đăng ký",
  description: "Tạo tài khoản File Storage Platform để quản lý tệp và project.",
};

export default function RegisterPage() {
  return (
    <GuestOnly>
      <div className="w-[min(100%,430px)]">
        <span className={uiStyles.eyebrow}>BẮT ĐẦU VỚI FILESTACK</span>
        <h1 className="my-[17px_9px] text-[clamp(34px,3.2vw,44px)] leading-[1.15] tracking-[-0.05em]">
          Tạo tài khoản
        </h1>
        <p className="mb-[38px] text-sm leading-[1.65] text-slate-600">
          Thiết lập không gian lưu trữ đầu tiên của bạn.
        </p>
        <AuthForm mode="register" />
      </div>
    </GuestOnly>
  );
}
