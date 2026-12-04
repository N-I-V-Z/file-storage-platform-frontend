import { apiClient, ApiError } from "@/src/lib/http/api-client";

export class ThumbnailPendingError extends Error {
  constructor() {
    super("Thumbnail is still processing");
  }
}

export async function fetchThumbnail(
  projectId: string,
  fileId: string,
  signal: AbortSignal,
): Promise<Blob> {
  const response = await apiClient.requestBinary(
    `/projects/${projectId}/files/${fileId}/thumbnail`,
    { signal },
  );
  if (response.status === 202) throw new ThumbnailPendingError();
  if (
    response.status !== 200 ||
    response.headers.get("Content-Type")?.split(";")[0].trim() !== "image/webp"
  ) {
    throw new ApiError(502, "Máy chủ trả thumbnail không hợp lệ.");
  }
  return response.blob();
}
