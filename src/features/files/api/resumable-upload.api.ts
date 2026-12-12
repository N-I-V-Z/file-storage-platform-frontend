import { z } from "zod";
import { ApiClient, ApiError, apiClient } from "@/src/lib/http/api-client";
import {
  sessionSchema,
  type UploadSession,
} from "../schemas/resumable-upload.schemas";
import { validateLocalFile, type UploadFolder } from "./upload.api";

export const ONE_SHOT_LIMIT = 30 * 1024 * 1024;
const sha256Pattern = /^[0-9a-f]{64}$/;
const processingSchema = z.strictObject({
  id: z.uuid(),
  state: z.literal("processing"),
});
const root = (projectId: string) => `/projects/${projectId}/upload-sessions`;

async function digest(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted)
      return reject(new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function createUploadSession(
  projectId: string,
  file: File,
  folder: UploadFolder | undefined,
  signal: AbortSignal,
  client: ApiClient = apiClient,
): Promise<UploadSession> {
  return client.request(root(projectId), sessionSchema, {
    method: "POST",
    signal,
    body: JSON.stringify({
      originalName: file.name,
      contentType: file.type,
      sizeBytes: file.size,
      ...(folder ? { folderName: folder.name } : {}),
    }),
  });
}

export async function getUploadSession(
  projectId: string,
  id: string,
  signal: AbortSignal,
  client: ApiClient = apiClient,
): Promise<UploadSession> {
  return client.request(`${root(projectId)}/${id}`, sessionSchema, { signal });
}

export async function putUploadPart(
  projectId: string,
  id: string,
  number: number,
  chunk: Blob,
  sha256: string,
  signal: AbortSignal,
  client: ApiClient = apiClient,
): Promise<number> {
  if (!sha256Pattern.test(sha256)) throw new Error("Invalid part digest");
  const response = await client.requestRaw(
    `${root(projectId)}/${id}/parts/${number}`,
    {
      method: "PUT",
      signal,
      body: chunk,
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Content-SHA256": sha256,
      },
    },
  );
  if (response.status !== 204)
    throw new ApiError(502, "Máy chủ trả trạng thái part không hợp lệ.");
  const offset = Number(response.headers.get("Upload-Offset"));
  if (!Number.isSafeInteger(offset) || offset < 0)
    throw new ApiError(502, "Máy chủ trả offset không hợp lệ.");
  return offset;
}

export async function completeUploadSession(
  projectId: string,
  id: string,
  signal: AbortSignal,
  client: ApiClient = apiClient,
): Promise<number> {
  const response = await client.requestRaw(
    `${root(projectId)}/${id}/complete`,
    { method: "POST", body: "{}", signal },
  );
  if (response.status === 200) return 0;
  if (response.status !== 202)
    throw new ApiError(502, "Máy chủ trả trạng thái hoàn tất không hợp lệ.");
  const envelope: unknown = await response.json();
  const result = z
    .strictObject({
      success: z.literal(true),
      data: processingSchema,
      timestamp: z.iso.datetime(),
    })
    .safeParse(envelope);
  if (!result.success || result.data.data.id !== id)
    throw new ApiError(502, "Máy chủ trả phiên không hợp lệ.");
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds >= 0
    ? Math.min(seconds * 1000, 10_000)
    : 2_000;
}

export async function cancelUploadSession(
  projectId: string,
  id: string,
  client: ApiClient = apiClient,
): Promise<void> {
  await client.requestNoContent(`${root(projectId)}/${id}`, {
    method: "DELETE",
  });
}

export async function uploadResumableFile(
  projectId: string,
  file: File,
  folder: UploadFolder | undefined,
  signal: AbortSignal,
  onProgress: (loaded: number, total: number) => void,
  client: ApiClient = apiClient,
  resumeId?: string,
  onSession?: (id: string) => void,
): Promise<UploadSession> {
  const error = validateLocalFile(file);
  if (error) throw new Error(error);
  let session = resumeId
    ? await getUploadSession(projectId, resumeId, signal, client)
    : await createUploadSession(projectId, file, folder, signal, client);
  if (!resumeId) onSession?.(session.id);
  if (session.state === "failed" || session.state === "cancelled")
    throw new Error(
      `Phiên tải lên đã kết thúc: ${session.failureCode ?? session.state}`,
    );
  if (
    session.originalName !== file.name ||
    session.contentType !== file.type ||
    session.sizeBytes !== file.size
  )
    throw new Error("Tệp đã chọn không khớp với phiên tải lên.");
  if (session.state === "ready") return session;
  const partSize = session.partSizeBytes;
  if (
    partSize <= 0 ||
    partSize > 8 * 1024 * 1024 ||
    session.offsetBytes > file.size
  )
    throw new ApiError(502, "Session upload không hợp lệ.");
  // Verify every server-acknowledged part before sending any new bytes.
  for (const part of session.parts) {
    const start = part.number * partSize;
    if (
      part.sizeBytes !== Math.min(partSize, file.size - start) ||
      (await digest(file.slice(start, start + part.sizeBytes))) !== part.sha256
    )
      throw new Error("Tệp đã chọn không khớp với dữ liệu đã tải lên.");
  }
  let firstPollDelay = 0;
  if (session.state === "uploading") {
    let attempts = 0;
    while (session.offsetBytes < file.size) {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const offset = session.offsetBytes;
      const number = Math.floor(offset / partSize);
      const chunk = file.slice(offset, Math.min(offset + partSize, file.size));
      const hash = await digest(chunk);
      try {
        const acknowledged = await putUploadPart(
          projectId,
          session.id,
          number,
          chunk,
          hash,
          signal,
          client,
        );
        if (acknowledged !== offset + chunk.size)
          throw new ApiError(502, "Offset phản hồi không hợp lệ.");
        session = {
          ...session,
          offsetBytes: acknowledged,
          parts: [
            ...session.parts,
            { number, sizeBytes: chunk.size, sha256: hash },
          ],
        };
        onProgress(acknowledged, file.size);
        attempts = 0;
      } catch (cause) {
        if (signal.aborted) throw cause;
        const remote = await getUploadSession(
          projectId,
          session.id,
          signal,
          client,
        );
        if (remote.offsetBytes > offset) {
          const acknowledged = remote.parts.find(
            (part) => part.number === number,
          );
          if (
            remote.offsetBytes !== offset + chunk.size ||
            acknowledged?.sha256 !== hash
          )
            throw new Error("Server ghi nhận part khác với tệp đã chọn.");
          session = remote;
          onProgress(remote.offsetBytes, file.size);
          attempts = 0;
          continue;
        }
        if (++attempts >= 3) throw cause;
        await delay(500 * attempts, signal);
      }
    }
    try {
      firstPollDelay = await completeUploadSession(
        projectId,
        session.id,
        signal,
        client,
      );
    } catch (cause) {
      const remote = await getUploadSession(
        projectId,
        session.id,
        signal,
        client,
      );
      if (remote.state !== "processing" && remote.state !== "ready")
        throw cause;
    }
  }
  for (let poll = 0; poll < 90; poll++) {
    await delay(poll === 0 ? firstPollDelay : 2000, signal);
    session = await getUploadSession(projectId, session.id, signal, client);
    if (session.state === "ready" && session.file) return session;
    if (session.state === "failed" || session.state === "cancelled")
      throw new Error(
        `Tạo tệp thất bại: ${session.failureCode ?? session.state}`,
      );
  }
  throw new Error("Đang xử lý tệp quá lâu. Chọn lại tệp để kiểm tra tiến độ.");
}
