"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/src/lib/http/api-client";
import type { StoredFile } from "@/src/features/files/schemas/files.schemas";
import { createShareLink, revokeShareLink } from "../api/share-links.api";
import { shareLinkKeys } from "../api/share-links.keys";
import { useShareLinks } from "../hooks/use-share-links";
import type { ShareExpirationHours } from "../schemas/share-links.schemas";

export function SharePanel({
  userId,
  projectId,
  file,
  onClose,
}: {
  userId: string;
  projectId: string;
  file: StoredFile;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const links = useShareLinks(userId, projectId, file.id);
  const [hours, setHours] = useState<ShareExpirationHours>(24);
  const [issuedUrl, setIssuedUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  async function create() {
    setBusy(true);
    setError("");
    setIssuedUrl("");
    try {
      const issued = await createShareLink(projectId, file.id, hours);
      setIssuedUrl(`${window.location.origin}/share#${issued.token}`);
      await queryClient.invalidateQueries({
        queryKey: shareLinkKeys.file(userId, projectId, file.id),
      });
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 404
          ? "Chỉ có thể chia sẻ tệp đã quét và sẵn sàng."
          : "Không thể tạo link chia sẻ. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function revoke(linkId: string) {
    setBusy(true);
    setError("");
    try {
      await revokeShareLink(projectId, file.id, linkId);
      setIssuedUrl("");
      await queryClient.invalidateQueries({
        queryKey: shareLinkKeys.file(userId, projectId, file.id),
      });
    } catch {
      setError("Không thể thu hồi link. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(issuedUrl);
      setNotice("Đã sao chép link.");
    } catch {
      setError(
        "Không thể sao chép tự động. Hãy chọn và sao chép link bên dưới.",
      );
    }
  }

  return (
    <section
      className="mt-4 rounded-[10px] border border-slate-200 bg-white p-5 shadow-[0_8px_30px_rgba(24,48,83,0.06)]"
      aria-label={`Chia sẻ ${file.originalName}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className={uiStyles.eyebrow}>TRUY CẬP CÓ THỜI HẠN</span>
          <h4 className="mt-[5px] text-[17px] [overflow-wrap:anywhere]">
            Chia sẻ {file.originalName}
          </h4>
        </div>
        <button
          className={uiStyles.buttonOutline}
          type="button"
          onClick={onClose}
        >
          Đóng
        </button>
      </div>
      <p className="text-[13px] text-slate-600">
        Người có link có thể tải tệp mà không cần đăng nhập. Link tự hết hạn;
        bạn cũng có thể thu hồi bất cứ lúc nào.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="share-expiry" className="text-xs font-bold">
          Thời hạn
        </label>
        <select
          id="share-expiry"
          className="min-h-10 rounded-[7px] border border-slate-200 bg-white px-2.5 py-2 text-slate-900"
          value={hours}
          onChange={(event) =>
            setHours(Number(event.target.value) as ShareExpirationHours)
          }
        >
          <option value={1}>1 giờ</option>
          <option value={24}>24 giờ</option>
          <option value={168}>7 ngày</option>
        </select>
        <button
          className={uiStyles.buttonPrimary}
          type="button"
          disabled={busy}
          onClick={() => void create()}
        >
          Tạo link
        </button>
      </div>
      {issuedUrl ? (
        <div className="mt-4 grid gap-[7px]">
          <label htmlFor="share-issued-url" className="text-xs font-bold">
            Link mới (chỉ hiển thị lần này)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="share-issued-url"
              className="min-h-10 min-w-0 flex-[1_1_260px] rounded-[7px] border border-slate-200 bg-white px-2.5 py-2 text-slate-900"
              readOnly
              value={issuedUrl}
              onFocus={(event) => event.target.select()}
            />
            <button
              className={uiStyles.buttonOutline}
              type="button"
              onClick={() => void copy()}
            >
              Sao chép
            </button>
          </div>
        </div>
      ) : null}
      {notice ? (
        <p role="status" className="text-[13px] text-slate-600">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className={uiStyles.formError}>
          {error}
        </p>
      ) : null}
      <h5 className="mt-5 mb-2.5 text-[13px]">Link đã tạo</h5>
      {links.isPending ? (
        <p role="status" className="text-[13px] text-slate-600">
          Đang tải link...
        </p>
      ) : null}
      {links.isError ? (
        <p role="alert" className="text-[13px] text-slate-600">
          Không thể tải danh sách link.
        </p>
      ) : null}
      {links.data?.length === 0 ? (
        <p className="text-[13px] text-slate-600">Chưa có link nào.</p>
      ) : null}
      {links.data?.length ? (
        <ul className="m-0 list-none p-0">
          {links.data.map((link) => {
            const active =
              !link.revokedAt && new Date(link.expiresAt).getTime() > now;
            return (
              <li
                key={link.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-2.5 text-xs"
              >
                <span>
                  {active
                    ? "Đang hoạt động"
                    : link.revokedAt
                      ? "Đã thu hồi"
                      : "Đã hết hạn"}{" "}
                  · Hết hạn {new Date(link.expiresAt).toLocaleString("vi-VN")}
                </span>
                {active ? (
                  <button
                    className={uiStyles.buttonOutline}
                    type="button"
                    disabled={busy}
                    onClick={() => void revoke(link.id)}
                  >
                    Thu hồi
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
