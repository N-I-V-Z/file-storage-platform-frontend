"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";
import { useEffect, useRef, useState } from "react";
import type { IssuedApiKey } from "../schemas/api-keys.schemas";

export function IssuedKeyDialog({
  issued,
  onClose,
}: {
  issued: IssuedApiKey;
  onClose: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState("");
  const copyButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    copyButton.current?.focus();
  }, []);

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(issued.token);
      setCopyStatus("Đã sao chép API key.");
    } catch {
      setCopyStatus("Không thể sao chép. Hãy chọn và sao chép key thủ công.");
    }
  }

  return (
    <div
      className="mt-[22px] grid gap-[11px] rounded-[10px] border border-[#9bb3e8] bg-blue-50 p-[23px] max-[520px]:p-[17px]"
      role="region"
      aria-label="API key vừa tạo"
    >
      <strong className="text-base">Hãy lưu API key này ngay</strong>
      <p className="m-0 text-[13px] leading-normal text-[#4f6082]">
        Bạn sẽ không thể xem lại sau khi đóng. Giữ key ở nơi an toàn.
      </p>
      <code className="block w-full select-all rounded-[7px] border border-[#c9d6f3] bg-white p-[15px] font-mono text-xs font-semibold [overflow-wrap:anywhere]">
        {issued.token}
      </code>
      <div className="flex flex-wrap gap-[9px] [&_button]:min-h-[42px]">
        <button
          ref={copyButton}
          type="button"
          className={uiStyles.buttonPrimary}
          onClick={() => void copyToken()}
        >
          Sao chép key
        </button>
        <button
          type="button"
          className={uiStyles.buttonOutline}
          onClick={onClose}
        >
          Đã lưu key
        </button>
      </div>
      {copyStatus && (
        <p className="font-semibold text-blue-700" role="status">
          {copyStatus}
        </p>
      )}
    </div>
  );
}
