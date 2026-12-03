"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="my-[18px] overflow-hidden rounded-[11px] border border-[#253145] bg-[#0b1120] text-blue-100">
      <div className="flex min-h-[42px] items-center justify-between border-b border-[#253145] px-[14px] text-xs text-[#a8b8d0]">
        <span>{label}</span>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs text-blue-200 transition-colors hover:text-white"
          onClick={() => void copy()}
          aria-label={`Sao chép ${label}`}
        >
          {copied ? (
            <Check size={15} strokeWidth={1.5} />
          ) : (
            <Copy size={15} strokeWidth={1.5} />
          )}
          {copied ? "Đã sao chép" : "Sao chép"}
        </button>
      </div>
      <pre className="m-0 overflow-auto p-[18px] font-mono text-xs leading-[1.7]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
