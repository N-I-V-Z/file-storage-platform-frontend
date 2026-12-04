"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StorageIcon } from "@/src/components/ui/storage-icon";
import { fetchThumbnail, ThumbnailPendingError } from "../api/thumbnail.api";
import type { StoredFile } from "../schemas/files.schemas";

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function FileThumbnail({
  userId,
  projectId,
  file,
}: {
  userId: string;
  projectId: string;
  file: StoredFile;
}) {
  const container = useRef<HTMLSpanElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(false);
  const isImage = IMAGE_TYPES.has(file.contentType);
  useEffect(() => {
    if (!isImage) return;
    const element = container.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [isImage]);
  const thumbnail = useQuery({
    queryKey: ["files", "thumbnail", userId, projectId, file.id, file.sha256],
    queryFn: ({ signal }) => fetchThumbnail(projectId, file.id, signal),
    enabled: isImage && visible,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 60_000,
    retry: (attempt, error) =>
      error instanceof ThumbnailPendingError && attempt < 5,
    retryDelay: 2_000,
  });
  useEffect(() => {
    if (!thumbnail.data || !image.current) return;
    const url = URL.createObjectURL(thumbnail.data);
    const element = image.current;
    element.src = url;
    return () => {
      element.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [thumbnail.data]);

  return (
    <span
      ref={container}
      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-500"
      aria-hidden="true"
    >
      {thumbnail.data ? (
        // The backend already serves a 320px WebP; a local blob URL needs no image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={image}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <StorageIcon kind="file" />
      )}
    </span>
  );
}
