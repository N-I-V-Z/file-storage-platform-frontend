"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Link from "next/link";
import { useAuth } from "../hooks/use-auth";

export function PublicStartLink({ label }: { label: string }) {
  const { user, pending, connectionError } = useAuth();
  if (pending || connectionError)
    return <span className="block h-[46px] w-[290px]" aria-hidden="true" />;
  return (
    <Link
      className={uiStyles.buttonPrimary}
      href={user ? "/dashboard" : "/register"}
    >
      {label} <span aria-hidden="true">↗</span>
    </Link>
  );
}
