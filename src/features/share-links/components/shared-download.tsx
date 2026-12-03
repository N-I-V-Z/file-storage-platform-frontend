"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatBytes } from "@/src/features/projects/usage-format";
import {
  inspectSharedFile,
  saveSharedFile,
  type SharedFile,
} from "../api/shared-download.api";

export function SharedDownload() {
  const [token, setToken] = useState("");
  const [file, setFile] = useState<SharedFile | null>(null);
  const [status, setStatus] = useState("Đang kiểm tra link...");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const secret = window.location.hash.slice(1);
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      if (!secret) {
        setStatus("Link chia sẻ không hợp lệ.");
        return;
      }
      setToken(secret);
      void inspectSharedFile(secret, controller.signal)
        .then((result) => {
          setFile(result);
          setStatus("");
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setStatus(
              "Link đã hết hạn, bị thu hồi hoặc tệp không còn khả dụng.",
            );
        });
    });
    return () => controller.abort();
  }, []);

  async function download() {
    if (!file || !token) return;
    setBusy(true);
    setStatus("");
    try {
      await saveSharedFile(token, file);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setStatus(
          error instanceof Error ? error.message : "Không thể tải tệp.",
        );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid flex-1 place-items-center bg-slate-50 px-5 py-12">
      <div className="w-[min(100%,540px)] rounded-[14px] border border-slate-200 bg-white p-[clamp(24px,5vw,40px)] shadow-[0_18px_55px_rgba(24,48,83,0.08)] [&_p]:text-slate-600">
        <span className={uiStyles.eyebrow}>FILE STORAGE PLATFORM / SHARE</span>
        <h1 className="my-3 text-[clamp(25px,4vw,36px)]">
          Tệp được chia sẻ với bạn
        </h1>
        <p>Link này chỉ cho phép tải tệp trong thời hạn người gửi đã chọn.</p>
        {file ? (
          <div className="my-6 grid gap-1 rounded-[9px] border border-slate-200 p-4 [overflow-wrap:anywhere]">
            <strong>{file.name}</strong>
            <span className="text-xs text-slate-600">
              {formatBytes(BigInt(file.size))} · {file.contentType}
            </span>
          </div>
        ) : null}
        {status ? (
          <p role="status" className="mt-[18px]">
            {status}
          </p>
        ) : null}
        {file ? (
          <button
            type="button"
            className={`${uiStyles.buttonPrimary} mr-2 mt-2`}
            disabled={busy}
            onClick={() => void download()}
          >
            {busy ? "Đang tải..." : "Tải tệp xuống"}
          </button>
        ) : null}
        <Link className={`${uiStyles.buttonOutline} mr-2 mt-2`} href="/">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
