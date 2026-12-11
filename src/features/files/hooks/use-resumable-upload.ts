"use client";

import { useEffect, useState } from "react";
import { ApiError, apiClient } from "@/src/lib/http/api-client";
import {
  cancelUploadSession,
  uploadResumableFile,
} from "../api/resumable-upload.api";
import type { UploadFolder } from "../api/upload.api";

const PREFIX = "filestack:upload-session:";

function storageKey(userId: string, projectId: string): string {
  return `${PREFIX}${userId}:${projectId}`;
}

function read(key: string): string[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (id): id is string =>
            typeof id === "string" && /^[0-9a-f-]{36}$/.test(id),
        )
      : [];
  } catch {
    return [];
  }
}

function write(key: string, ids: string[]): void {
  try {
    if (ids.length) sessionStorage.setItem(key, JSON.stringify(ids));
    else sessionStorage.removeItem(key);
  } catch {
    /* Storage can be disabled by browser policy. */
  }
}

export function useResumableUpload(userId: string, projectId: string) {
  const key = storageKey(userId, projectId);
  const [resumeIds, setResumeIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setResumeIds(read(key));
    });
    const unsubscribe = apiClient.onSessionLost(() => {
      try {
        for (let index = sessionStorage.length - 1; index >= 0; index--) {
          const entry = sessionStorage.key(index);
          if (entry?.startsWith(PREFIX)) sessionStorage.removeItem(entry);
        }
      } catch {
        /* Storage can be disabled by browser policy. */
      }
      setResumeIds([]);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [key]);

  function remember(id: string) {
    const ids = read(key);
    if (!ids.includes(id)) write(key, [...ids, id]);
    setResumeIds(read(key));
  }

  function forget(id: string) {
    write(
      key,
      read(key).filter((item) => item !== id),
    );
    setResumeIds(read(key));
  }

  async function upload(
    file: File,
    folder: UploadFolder | undefined,
    signal: AbortSignal,
    onProgress: (loaded: number, total: number) => void,
    resumeId?: string,
    onSession?: (id: string) => void,
  ) {
    const result = await uploadResumableFile(
      projectId,
      file,
      folder,
      signal,
      onProgress,
      apiClient,
      resumeId,
      (id) => {
        remember(id);
        onSession?.(id);
      },
    );
    forget(result.id);
    return result;
  }

  async function cancel(id: string) {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await cancelUploadSession(projectId, id);
        forget(id);
        return;
      } catch (error) {
        if (error instanceof ApiError && [404, 410].includes(error.status)) {
          forget(id);
          return;
        }
        if (attempt === 3) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, 500 * (attempt + 1)),
        );
      }
    }
  }

  return { resumeIds, upload, cancel, forget };
}
