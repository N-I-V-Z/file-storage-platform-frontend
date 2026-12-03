export type IntegrationEndpoint = {
  method: "GET" | "POST" | "HEAD";
  path: string;
  title: string;
  scope: "projects:read" | "files:write" | "files:read";
  input: string;
  result: string;
  errors: string;
};

export const integrationEndpoints: IntegrationEndpoint[] = [
  {
    method: "GET",
    path: "/projects/:projectId/key-access",
    title: "Kiểm tra quyền project",
    scope: "projects:read",
    input: "Path projectId là UUID của project. Không có body.",
    result: "200 JSON: data gồm id, name, createdAt và updatedAt của project.",
    errors:
      "401 key thiếu hoặc không hợp lệ; 403 sai project hoặc thiếu scope; 429 quá giới hạn.",
  },
  {
    method: "POST",
    path: "/projects/:projectId/files",
    title: "Upload tệp",
    scope: "files:write",
    input:
      "multipart/form-data với đúng một phần tên file. Tùy chọn X-Folder-Id (UUID) và X-Content-SHA256 (64 ký tự hex thường). Không tự đặt Content-Type/boundary khi dùng FormData.",
    result:
      "201 JSON: data gồm id, projectId, folderId, originalName, contentType, sizeBytes, sha256, status và createdAt. Chỉ lưu fileId sau khi status là ready.",
    errors:
      "400 multipart, MIME hoặc checksum sai; 401 key thiếu; 403 sai project/scope; 413 quá giới hạn file hoặc quota; 429 quá tải; 507 thiếu dung lượng đĩa.",
  },
  {
    method: "HEAD",
    path: "/projects/:projectId/files/:fileId/download",
    title: "Kiểm tra tệp trước khi tải",
    scope: "files:read",
    input:
      "Path projectId và fileId là UUID. Tùy chọn Range: bytes=0-1023 và If-Range: <ETag>. Không có body.",
    result:
      "200/206 không có body; đọc Content-Type, Content-Disposition, Content-Length, ETag, Accept-Ranges và Content-Range nếu có.",
    errors:
      "401 key thiếu; 403 sai project/scope; 404 file không READY; 416 range không hợp lệ.",
  },
  {
    method: "GET",
    path: "/projects/:projectId/files/:fileId/download",
    title: "Tải tệp hoặc byte range",
    scope: "files:read",
    input:
      "Path projectId và fileId là UUID. Tùy chọn Range: bytes=0-1023, bytes=1024- hoặc bytes=-1024; If-Range dùng cùng ETag.",
    result:
      "200 binary toàn tệp hoặc 206 binary một phần kèm Content-Range. Không có JSON success envelope.",
    errors:
      "401 key thiếu; 403 sai project/scope; 404 file không READY; 416 range sai; 429 quá tải; 503 storage chưa sẵn sàng.",
  },
];

export function curlExample(
  endpoint: IntegrationEndpoint,
  baseUrl: string,
): string {
  const path = endpoint.path
    .replaceAll(":projectId", "${FILE_STORAGE_PROJECT_ID}")
    .replaceAll(":fileId", "${FILE_STORAGE_FILE_ID}");
  const isDownload = endpoint.path.endsWith("/download");
  const command =
    endpoint.method === "HEAD"
      ? `curl -I "${baseUrl}${path}"`
      : isDownload
        ? `curl -fL "${baseUrl}${path}"`
        : `curl -i -X ${endpoint.method} "${baseUrl}${path}"`;
  const lines = [
    command,
    '  -H "Authorization: ApiKey ${FILE_STORAGE_API_KEY}"',
  ];
  if (endpoint.method === "POST") lines.push('  -F "file=@./example.pdf"');
  if (endpoint.method === "GET" && isDownload) {
    lines.push("  --output example.pdf");
  }
  return lines.join(" \\\n");
}
