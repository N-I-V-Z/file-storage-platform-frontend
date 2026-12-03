"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { fetchPreview } from "../api/download.api";
import type { StoredFile } from "../schemas/files.schemas";

export function FilePreview({
  projectId,
  file,
  onClose,
}: {
  projectId: string;
  file: StoredFile;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | null = null;
    void fetchPreview(projectId, file, controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted)
          setError(
            failure instanceof Error
              ? failure.message
              : "Không thể xem trước tệp.",
          );
      });
    closeButton.current?.focus();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, file]);

  return (
    <section
      className="mt-4 rounded-[9px] border border-slate-200 bg-white p-4"
      aria-label={`Xem trước ${file.originalName}`}
    >
      <div className="mb-[14px] flex flex-wrap justify-between gap-2.5 text-[13px]">
        <strong>{file.originalName}</strong>
        <button
          ref={closeButton}
          type="button"
          className={uiStyles.textAction}
          onClick={onClose}
        >
          Đóng xem trước
        </button>
      </div>
      {!url && !error ? <p role="status">Đang tải bản xem trước...</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {url && file.contentType.startsWith("image/") ? (
        <Image
          unoptimized
          src={url}
          className="block max-h-[70vh] w-full object-contain"
          alt={file.originalName}
          width={960}
          height={640}
        />
      ) : null}
      {url && file.contentType === "application/pdf" ? (
        <iframe
          className="block min-h-[480px] max-h-[70vh] w-full border-0 object-contain"
          src={url}
          title={`Xem trước ${file.originalName}`}
        />
      ) : null}
      {url && file.contentType === "video/mp4" ? (
        <video
          className="block max-h-[70vh] w-full object-contain"
          src={url}
          controls
          preload="metadata"
          aria-label={`Video ${file.originalName}`}
        />
      ) : null}
    </section>
  );
}
