"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useAuth } from "../hooks/use-auth";
import {
  loginSchema,
  registerSchema,
  type LoginValues,
  type RegisterValues,
} from "../schemas/auth.schemas";
import { apiClient, ApiError } from "@/src/lib/http/api-client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, pending } = useAuth();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const schema = mode === "login" ? loginSchema : registerSchema;
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues | RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const password = useWatch({ control, name: "password" }) ?? "";
  const strength =
    password.length === 0
      ? 0
      : [
          password.length >= 12,
          /[a-z]/.test(password) && /[A-Z]/.test(password),
          /\d/.test(password),
          /[^A-Za-z0-9]/.test(password),
        ].filter(Boolean).length;

  async function onSubmit(values: LoginValues | RegisterValues) {
    setServerError("");
    try {
      if (mode === "register") await apiClient.register(values);
      await login(values);
      router.replace("/dashboard");
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Không thể kết nối máy chủ. Vui lòng thử lại.",
      );
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-[21px]"
    >
      <div className={uiStyles.field}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className={uiStyles.fieldError} role="alert">
            {errors.email.message}
          </p>
        )}
      </div>
      <div className={uiStyles.field}>
        <div className={uiStyles.fieldHeading}>
          <label htmlFor="password">Mật khẩu</label>
          {mode === "register" && <span>Ít nhất 12 ký tự</span>}
        </div>
        <div className="relative">
          <input
            className="!pr-12"
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            placeholder="••••••••••••"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...register("password")}
          />
          <button
            type="button"
            className="absolute top-1/2 right-[7px] grid size-[34px] -translate-y-1/2 place-items-center rounded-md text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600"
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((value) => !value)}
          >
            {showPassword ? (
              <EyeOff size={18} strokeWidth={1.5} />
            ) : (
              <Eye size={18} strokeWidth={1.5} />
            )}
          </button>
        </div>
        {mode === "register" && (
          <div
            className="mt-[9px]"
            aria-label={`Độ mạnh mật khẩu: ${strength} trên 4`}
          >
            <div className="grid grid-cols-4 gap-[5px]">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-1 rounded-[9px] ${strength >= level ? "bg-blue-600" : "bg-slate-200"}`}
                />
              ))}
            </div>
            <small className="mt-[7px] block text-[11px] text-slate-600">
              {password
                ? strength >= 3
                  ? "Mật khẩu khá mạnh"
                  : "Thêm chữ hoa, số hoặc ký tự đặc biệt"
                : "Dùng ít nhất 12 ký tự"}
            </small>
          </div>
        )}
        {errors.password && (
          <p id="password-error" className={uiStyles.fieldError} role="alert">
            {errors.password.message}
          </p>
        )}
      </div>
      {serverError && (
        <p className={uiStyles.formError} role="alert">
          {serverError}
        </p>
      )}
      <button
        type="submit"
        className={`${uiStyles.buttonPrimary} mt-[7px] w-full`}
        disabled={pending || isSubmitting}
        aria-busy={pending || isSubmitting}
      >
        {pending
          ? "Đang kiểm tra phiên..."
          : isSubmitting
            ? "Đang xử lý..."
            : mode === "login"
              ? "Đăng nhập"
              : "Tạo tài khoản"}
      </button>
      <p className="mt-1.5 text-center text-[13px] text-slate-600">
        {mode === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
        <Link
          className="font-bold text-blue-600 hover:underline"
          href={mode === "login" ? "/register" : "/login"}
        >
          {mode === "login" ? "Đăng ký" : "Đăng nhập"}
        </Link>
      </p>
    </form>
  );
}
