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
    <div className="reference-code">
      <div className="reference-code-head">
        <span>{label}</span>
        <button
          type="button"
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
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
