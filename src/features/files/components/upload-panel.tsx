"use client";

import { uiStyles } from "@/src/components/ui/tailwind-styles";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { projectKeys } from "@/src/features/projects/api/projects.keys";
import { ApiError, apiClient } from "@/src/lib/http/api-client";
import {
  uploadFile,
  validateLocalFile,
  type UploadFolder,
} from "../api/upload.api";
import { useFolders } from "../hooks/use-folders";
import { ONE_SHOT_LIMIT } from "../api/resumable-upload.api";
import { useResumableUpload } from "../hooks/use-resumable-upload";

type UploadTask = {
  id: number;
  file: File;
  progress: number;
  state: "queued" | "uploading" | "ready" | "failed" | "cancelled";
  message?: string;
  sessionId?: string;
};
type PendingUpload = Pick<UploadTask, "id" | "file"> & {
  folder?: UploadFolder;
  resumeId?: string;
};
const MAX_ACTIVE_UPLOADS = 2;

function errorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError")
    return "Đã hủy tải lên.";
  if (error instanceof ApiError) {
    const message =
      error.status === 413
        ? "Tệp hoặc project vượt hạn mức dung lượng."
        : error.status === 507
          ? "Ổ đĩa không đủ dung lượng."
          : error.status === 429
            ? "Hệ thống đang bận. Vui lòng thử lại."
            : error.message;
    const details = [error.code, error.requestId].filter(Boolean).join(" · ");
    return details ? `${message} (${details})` : message;
  }
  return error instanceof Error
    ? error.message
    : "Tải lên thất bại. Vui lòng thử lại.";
}

export function UploadPanel({
  userId,
  projectId,
  folderId,
}: {
  userId: string;
  projectId: string;
  folderId?: string;
}) {
  const queryClient = useQueryClient();
  const foldersQuery = useFolders(userId, projectId);
  const resumable = useResumableUpload(userId, projectId);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [dragging, setDragging] = useState(false);
  const nextId = useRef(0);
  const controllers = useRef(new Map<number, AbortController>());
  const queue = useRef<PendingUpload[]>([]);
  const activeCount = useRef(0);
  const usageRefreshTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const active = controllers.current;
    return () => {
      mounted.current = false;
      queue.current = [];
      active.forEach((controller) => controller.abort());
      active.clear();
      if (usageRefreshTimer.current) clearInterval(usageRefreshTimer.current);
      usageRefreshTimer.current = null;
    };
  }, []);
  useEffect(
    () =>
      apiClient.onSessionLost(() => {
        queue.current = [];
        controllers.current.forEach((controller) => controller.abort());
      }),
    [],
  );

  function update(id: number, patch: Partial<UploadTask>) {
    if (!mounted.current) return;
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, ...patch } : task)),
    );
  }

  function refreshUsage() {
    void queryClient.invalidateQueries({
      queryKey: projectKeys.usage(userId, projectId),
    });
  }

  function startUsageRefresh() {
    if (usageRefreshTimer.current) return;
    refreshUsage();
    usageRefreshTimer.current = setInterval(refreshUsage, 2_000);
  }

  function pump() {
    while (
      mounted.current &&
      activeCount.current < MAX_ACTIVE_UPLOADS &&
      queue.current.length
    ) {
      const next = queue.current.shift();
      if (!next) break;
      activeCount.current += 1;
      void run(next);
    }
  }

  async function run({ id, file, folder, resumeId }: PendingUpload) {
    const controller = new AbortController();
    controllers.current.set(id, controller);
    update(id, { state: "uploading", progress: 0, message: undefined });
    startUsageRefresh();
    try {
      const onProgress = (loaded: number, total: number) => {
        update(id, {
          progress: Math.min(100, Math.round((loaded * 100) / total)),
        });
      };
      if (file.size <= ONE_SHOT_LIMIT) {
        await uploadFile(
          projectId,
          file,
          folder,
          controller.signal,
          onProgress,
        );
      } else {
        await resumable.upload(
          file,
          folder,
          controller.signal,
          onProgress,
          resumeId,
          (sessionId) => update(id, { sessionId }),
        );
      }
      update(id, { state: "ready", progress: 100 });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["files", "list", userId, projectId],
        }),
        queryClient.invalidateQueries({
          queryKey: projectKeys.usage(userId, projectId),
        }),
      ]);
    } catch (error) {
      update(id, {
        state: controller.signal.aborted ? "cancelled" : "failed",
        message: errorMessage(error),
      });
    } finally {
      controllers.current.delete(id);
      activeCount.current -= 1;
      refreshUsage();
      pump();
      if (activeCount.current === 0 && usageRefreshTimer.current) {
        clearInterval(usageRefreshTimer.current);
        usageRefreshTimer.current = null;
      }
    }
  }

  function enqueue(id: number, file: File, resumeId?: string) {
    const validation = validateLocalFile(file);
    if (validation) {
      update(id, { state: "failed", message: validation });
      return;
    }
    const folder =
      folderId && folderId !== "root"
        ? foldersQuery.data?.find((item) => item.id === folderId)
        : undefined;
    if (folderId && folderId !== "root" && !folder) {
      update(id, {
        state: "failed",
        message: "Không tìm thấy folder đã chọn. Hãy tải lại danh sách folder.",
      });
      return;
    }
    update(id, { state: "queued", progress: 0, message: undefined });
    queue.current.push({
      id,
      file,
      folder: folder ? { id: folder.id, name: folder.name } : undefined,
      resumeId,
    });
    pump();
  }

  function cancel(id: number) {
    const task = tasks.find((item) => item.id === id);
    const controller = controllers.current.get(id);
    if (controller) {
      controller.abort();
      if (task?.sessionId)
        void resumable.cancel(task.sessionId).catch(() =>
          update(id, {
            message: "Không thể hủy session trên máy chủ. Hãy thử lại.",
          }),
        );
      return;
    }
    queue.current = queue.current.filter((task) => task.id !== id);
    if (task?.sessionId)
      void resumable.cancel(task.sessionId).catch(() =>
        update(id, {
          message: "Không thể hủy session trên máy chủ. Hãy thử lại.",
        }),
      );
    update(id, { state: "cancelled", message: "Đã hủy tải lên." });
  }

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files);
    if (!incoming.length) return;
    const added = incoming.map((file) => ({
      id: ++nextId.current,
      file,
      progress: 0,
      state: "queued" as const,
    }));
    setTasks((current) => [...added, ...current]);
    added.forEach((task) => enqueue(task.id, task.file));
  }

  return (
    <div className="mt-5">
      <label htmlFor="upload-files" className="mb-2 block text-xs font-bold">
        Tải tệp vào{" "}
        {folderId && folderId !== "root"
          ? "folder đang chọn"
          : "project (chưa phân loại)"}
      </label>
      <div
        className="rounded-[9px] border border-dashed border-slate-300 bg-slate-50 p-[22px] transition-[transform,border-color,box-shadow] duration-200 data-[dragging=true]:scale-[1.01] data-[dragging=true]:border-blue-600 data-[dragging=true]:bg-[#eef3ff] data-[dragging=true]:shadow-[0_0_0_4px_rgba(37,99,235,0.12)] motion-reduce:transition-none motion-reduce:data-[dragging=true]:scale-100"
        data-dragging={dragging}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <p className="mb-2.5 text-xs text-slate-600">
          Kéo thả tệp vào đây hoặc chọn nhiều tệp. PNG, JPEG, WebP, PDF, MP4,
          ZIP; tối đa 512 MiB/tệp.
        </p>
        <input
          id="upload-files"
          className="max-w-full text-xs"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,application/pdf,video/mp4,application/zip"
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {tasks.length ? (
        <ul
          className="mt-3 grid list-none gap-2 p-0"
          aria-label="Tiến độ tải lên"
        >
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex flex-wrap items-center gap-2 rounded-[7px] border border-slate-200 px-3 py-[9px] text-xs"
            >
              <strong className="[overflow-wrap:anywhere]">
                {task.file.name}
              </strong>
              <span className="ml-auto text-slate-600">
                {task.state === "queued"
                  ? "Đang chờ"
                  : task.state === "uploading"
                    ? `${task.progress}%`
                    : task.state === "ready"
                      ? "Đã tải lên"
                      : task.message}
              </span>
              {task.state === "uploading" || task.state === "queued" ? (
                <button
                  type="button"
                  className={uiStyles.textAction}
                  onClick={() => cancel(task.id)}
                >
                  Hủy {task.file.name}
                </button>
              ) : null}
              {task.state === "failed" || task.state === "cancelled" ? (
                <button
                  type="button"
                  className={uiStyles.textAction}
                  onClick={() => enqueue(task.id, task.file)}
                >
                  Thử lại {task.file.name}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {resumable.resumeIds.filter(
        (id) => !tasks.some((task) => task.sessionId === id),
      ).length ? (
        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            Có phiên tải lên chưa hoàn tất
          </p>
          <p className="mt-1">
            Chọn lại đúng tệp để kiểm tra và tiếp tục phần đã gửi.
          </p>
          {resumable.resumeIds
            .filter((id) => !tasks.some((task) => task.sessionId === id))
            .map((id) => (
              <div key={id} className="mt-2 flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-md border border-blue-300 bg-white px-3 py-1.5 font-medium text-blue-700 hover:bg-blue-100 focus-within:ring-2 focus-within:ring-blue-500">
                  Chọn tệp để tiếp tục
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf,video/mp4,application/zip"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const taskId = ++nextId.current;
                      setTasks((current) => [
                        {
                          id: taskId,
                          file,
                          progress: 0,
                          state: "queued",
                          sessionId: id,
                        },
                        ...current,
                      ]);
                      enqueue(taskId, file, id);
                      event.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={uiStyles.textAction}
                  onClick={() => void resumable.cancel(id)}
                >
                  Hủy phiên
                </button>
              </div>
            ))}
        </div>
      ) : null}
    </div>
  );
}
