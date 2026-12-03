"use client";

import Link from "next/link";
import { useAuth } from "../hooks/use-auth";

export function PublicStartLink({ label }: { label: string }) {
  const { user, pending, connectionError } = useAuth();
  if (pending || connectionError)
    return <span className="block h-[46px] w-[290px]" aria-hidden="true" />;
  return (
    <Link
      className="button button-primary"
      href={user ? "/dashboard" : "/register"}
    >
      {label} <span aria-hidden="true">↗</span>
    </Link>
  );
}
