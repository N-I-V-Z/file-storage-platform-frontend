export type IntegrationEndpoint = {
  method: "GET" | "POST" | "PUT" | "HEAD" | "DELETE";
  path: string;
  title: string;
  scope: "projects:read" | "files:write" | "files:read" | "files:delete";
  input: string;
  result: string;
  errors: string;
  options?: { name: string; required: string; description: string }[];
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
    options: [
      {
        name: "projectId (path)",
        required: "Có",
        description: "UUID của project sở hữu API key.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope projects:read.",
      },
    ],
  },
  {
    method: "POST",
    path: "/projects/:projectId/files",
    title: "Upload tệp",
    scope: "files:write",
    input:
      "multipart/form-data với đúng một phần tên file. Có thể thêm X-Folder-Name để chọn folder đã tồn tại và X-Content-SHA256 để kiểm tra toàn vẹn. Không tự đặt Content-Type/boundary khi dùng FormData.",
    result:
      "201 JSON: data gồm id, projectId, folderId, originalName, contentType, sizeBytes, sha256, status và createdAt. Chỉ lưu fileId sau khi status là ready.",
    errors:
      "400 multipart, MIME, tên folder hoặc checksum sai; 401 key thiếu; 403 sai project/scope; 404 folder không tồn tại; 413 quá giới hạn file hoặc quota; 422 phát hiện malware; 429 quá tải; 503 scanner lỗi; 507 thiếu dung lượng đĩa.",
    options: [
      {
        name: "projectId (path)",
        required: "Có",
        description: "UUID của project sở hữu API key.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:write.",
      },
      {
        name: "file (multipart)",
        required: "Có",
        description:
          "Chính xác một tệp; PNG, JPEG, WebP, PDF, MP4 hoặc ZIP. Trên InstaBox Free, hãy giới hạn tệp ở 30 MiB; toàn bộ multipart request phải dưới 32 MiB.",
      },
      {
        name: "X-Folder-Name (header)",
        required: "Không",
        description:
          "Tên folder đã tồn tại trong project; không phân biệt hoa thường. Bỏ trống header để tệp chưa phân loại. Mã hóa tên Unicode bằng encodeURIComponent trước khi đặt header. Không tự tạo folder; tên không tồn tại trả 404.",
      },
      {
        name: "X-Content-SHA256 (header)",
        required: "Không",
        description:
          "64 ký tự hex thường; backend so sánh với SHA-256 thực tế của nội dung tệp và trả 400 nếu khác.",
      },
    ],
  },
  {
    method: "POST",
    path: "/projects/:projectId/upload-sessions",
    title: "Tạo phiên upload file lớn",
    scope: "files:write",
    input:
      "application/json: originalName, contentType, sizeBytes và folderName tùy chọn. Chỉ nhận file 1–512 MiB; folderName phải là folder đã tồn tại.",
    result:
      "201 JSON: data có id (sessionId), fileId, state=uploading, offsetBytes=0, partSizeBytes=4194304, expiresAt, originalName, contentType, sizeBytes và parts=[]. Lưu sessionId để tiếp tục sau mất kết nối.",
    errors:
      "400 input/MIME/tên sai; 401/403 key hoặc scope; 404 folder không tồn tại; 413 vượt quota hoặc 512 MiB; 429 quá nhiều session; 507 thiếu dung lượng.",
    options: [
      {
        name: "Authorization (header)",
        required: "Có",
        description:
          "ApiKey <key> có scope files:write; chỉ key tạo session hoặc chủ project được truy cập lại.",
      },
      {
        name: "originalName (JSON)",
        required: "Có",
        description:
          "Tên file 1–255 byte UTF-8, không có dấu phân cách đường dẫn hay ký tự điều khiển.",
      },
      {
        name: "contentType (JSON)",
        required: "Có",
        description:
          "image/png, image/jpeg, image/webp, application/pdf, video/mp4 hoặc application/zip.",
      },
      {
        name: "sizeBytes (JSON)",
        required: "Có",
        description:
          "Số nguyên 1–536870912; server giữ quota ngay khi tạo session.",
      },
      {
        name: "folderName (JSON)",
        required: "Không",
        description:
          "Tên folder đã tồn tại trong project; bỏ qua để file chưa phân loại.",
      },
    ],
  },
  {
    method: "GET",
    path: "/projects/:projectId/upload-sessions/:sessionId",
    title: "Đọc offset và trạng thái phiên",
    scope: "files:write",
    input:
      "projectId và sessionId là UUID; không có body. Gọi sau lỗi mạng trước khi gửi lại part, và sau khi complete trả 202.",
    result:
      "200 JSON: data gồm state, offsetBytes, parts[{number,sizeBytes,sha256}], failureCode nếu failed và file metadata nếu ready. Ví dụ mã lỗi: SCAN_SIZE_LIMIT_EXCEEDED, SCAN_TIMEOUT, SCANNER_UNAVAILABLE, STORAGE_UNAVAILABLE hoặc FINALIZER_FAILED. Dùng sessionId để đối chiếu log worker; READY mới được lưu fileId.",
    errors:
      "401/403 key không hợp lệ; 404 session không tồn tại hoặc key khác tạo; 410 session upload hết hạn.",
    options: [
      {
        name: "sessionId (path)",
        required: "Có",
        description: "ID từ POST upload-sessions.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "Cùng key files:write đã tạo phiên.",
      },
    ],
  },
  {
    method: "PUT",
    path: "/projects/:projectId/upload-sessions/:sessionId/parts/:number",
    title: "Gửi một phần file",
    scope: "files:write",
    input:
      "Body raw application/octet-stream, không phải multipart. Gửi part theo thứ tự number bắt đầu từ 0; part thường đúng 4 MiB, part cuối ngắn hơn.",
    result:
      "204 không có body; header Upload-Offset là byte kế tiếp. Nếu mất phản hồi, GET session để so sánh offset và SHA-256 part đã xác nhận trước khi thử lại.",
    errors:
      "400 sai Content-Length/checksum; 401/403 key; 404 session; 409 sai thứ tự hoặc part khác nội dung; 413 part quá lớn; 429 quá tải; 507 thiếu đĩa.",
    options: [
      {
        name: "sessionId, number (path)",
        required: "Có",
        description:
          "Session UUID và chỉ số part 0–127; gửi tuần tự, tối đa một PUT đang chạy cho mỗi session.",
      },
      {
        name: "Content-Type (header)",
        required: "Có",
        description: "application/octet-stream.",
      },
      {
        name: "Content-Length (header)",
        required: "Có",
        description:
          "Đúng số byte của part; không dùng Transfer-Encoding: chunked cho request này.",
      },
      {
        name: "X-Content-SHA256 (header)",
        required: "Có",
        description: "SHA-256 của riêng part, 64 ký tự hex thường.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "Cùng key files:write đã tạo phiên.",
      },
    ],
  },
  {
    method: "POST",
    path: "/projects/:projectId/upload-sessions/:sessionId/complete",
    title: "Hoàn tất và quét file",
    scope: "files:write",
    input:
      'application/json với {} hoặc {sha256: "<64 hex>"} cho toàn file; chỉ gọi khi offsetBytes bằng sizeBytes.',
    result:
      "202 JSON: data={id,state:processing}, Retry-After: 2; poll GET session đến ready/failed. Gọi lại khi processing là an toàn; đã ready trả 200 metadata file.",
    errors:
      "400 checksum không hợp lệ; 401/403 key; 404 session; 409 thiếu part hoặc sai trạng thái; 503 finalizer tạm thời không sẵn sàng.",
    options: [
      {
        name: "sessionId (path)",
        required: "Có",
        description: "Session UUID đã nhận đủ part.",
      },
      {
        name: "sha256 (JSON)",
        required: "Không",
        description:
          "SHA-256 toàn file 64 hex thường, được đối chiếu trong worker.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "Cùng key files:write đã tạo phiên.",
      },
    ],
  },
  {
    method: "DELETE",
    path: "/projects/:projectId/upload-sessions/:sessionId",
    title: "Hủy phiên chưa hoàn tất",
    scope: "files:write",
    input:
      "Không có body. Dùng khi người dùng bỏ upload khi state còn uploading; session đã processing/ready không hủy được.",
    result:
      "204 không có body; hủy lặp lại vẫn 204. File tạm và quota được dọn; session giữ trạng thái canceled để đối chiếu.",
    errors:
      "401/403 key; 404 session; 409 session đang có PUT, đã processing hoặc ready.",
    options: [
      {
        name: "sessionId (path)",
        required: "Có",
        description: "Session UUID cần hủy.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "Cùng key files:write đã tạo phiên.",
      },
    ],
  },
  {
    method: "DELETE",
    path: "/projects/:projectId/files/:fileId",
    title: "Chuyển tệp vào thùng rác",
    scope: "files:delete",
    input:
      "Path projectId/fileId là UUID. Không có body. Key được phép xóa mọi tệp trong project được cấp quyền.",
    result:
      "204 không có body. Tệp không còn tải được, nhưng vẫn tính vào quota cho đến khi xóa vĩnh viễn.",
    errors:
      "401 key thiếu hoặc đã thu hồi; 403 sai project hoặc thiếu scope; 404 tệp không tồn tại hoặc đã vào thùng rác; 429 quá giới hạn.",
    options: [
      {
        name: "projectId, fileId (path)",
        required: "Có",
        description: "UUID project và ID tệp cần dọn.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:delete.",
      },
    ],
  },
  {
    method: "DELETE",
    path: "/projects/:projectId/trash/:fileId",
    title: "Xóa vĩnh viễn và thu hồi quota",
    scope: "files:delete",
    input:
      "Path projectId/fileId là UUID. Chỉ dùng sau bước chuyển vào thùng rác. Không có body.",
    result:
      "204 không có body sau khi xóa object và metadata, dung lượng của tệp được hoàn lại vào quota.",
    errors:
      "401 key thiếu hoặc đã thu hồi; 403 sai project hoặc thiếu scope; 404 tệp không ở thùng rác; 429 quá giới hạn; 503 lưu trữ tạm thời không sẵn sàng.",
    options: [
      {
        name: "projectId, fileId (path)",
        required: "Có",
        description: "Cùng UUID đã dùng ở bước chuyển vào thùng rác.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:delete.",
      },
    ],
  },
  {
    method: "HEAD",
    path: "/projects/:projectId/files/:fileId/download",
    title: "Kiểm tra tệp trước khi tải",
    scope: "files:read",
    input:
      "Path projectId và fileId là UUID. Tùy chọn Range, If-Range và If-None-Match. Không có body.",
    result:
      "200/206 không có body; 304 khi If-None-Match khớp. Đọc Content-Type, Content-Disposition, Content-Length, ETag, Accept-Ranges và Content-Range nếu có.",
    errors:
      "401 key thiếu; 403 sai project/scope; 404 file không READY; 416 range không hợp lệ.",
    options: [
      {
        name: "projectId, fileId (path)",
        required: "Có",
        description: "UUID của project và ID tệp đã lưu sau upload.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:read.",
      },
      {
        name: "Range (header)",
        required: "Không",
        description:
          "Một khoảng byte: bytes=0-1023, bytes=1024- hoặc bytes=-1024. Range hợp lệ trả 206.",
      },
      {
        name: "If-Range (header)",
        required: "Không",
        description:
          "ETag từ HEAD/GET, dùng cùng Range; nếu không khớp, server trả toàn tệp (200).",
      },
      {
        name: "If-None-Match (header)",
        required: "Không",
        description:
          "ETag đã lưu của tệp. Nếu khớp, trả 304 trước khi xét Range; chỉ hữu ích khi client tự lưu bản cũ vì response dùng no-store.",
      },
    ],
  },
  {
    method: "GET",
    path: "/projects/:projectId/files/:fileId/download",
    title: "Tải tệp hoặc byte range",
    scope: "files:read",
    input:
      "Path projectId và fileId là UUID. Tùy chọn Range: bytes=0-1023, bytes=1024- hoặc bytes=-1024; If-Range và If-None-Match dùng cùng ETag.",
    result:
      "200 binary toàn tệp, 206 binary một phần kèm Content-Range, hoặc 304 không có body khi If-None-Match khớp. Không có JSON success envelope.",
    errors:
      "401 key thiếu; 403 sai project/scope; 404 file không READY; 416 range sai; 429 quá tải; 503 storage chưa sẵn sàng.",
    options: [
      {
        name: "projectId, fileId (path)",
        required: "Có",
        description: "UUID của project và ID tệp đã lưu sau upload.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:read.",
      },
      {
        name: "Range (header)",
        required: "Không",
        description:
          "Một khoảng byte: bytes=0-1023, bytes=1024- hoặc bytes=-1024. Range hợp lệ trả 206 và Content-Range.",
      },
      {
        name: "If-Range (header)",
        required: "Không",
        description:
          "ETag từ HEAD/GET, dùng cùng Range; nếu không khớp, server trả toàn tệp (200).",
      },
      {
        name: "If-None-Match (header)",
        required: "Không",
        description:
          "ETag đã lưu của tệp. 304 không trả nội dung; client tự dùng bản đã lưu. Header này được xét trước Range. no-store vẫn áp dụng.",
      },
    ],
  },
  {
    method: "GET",
    path: "/projects/:projectId/files/:fileId/thumbnail",
    title: "Lấy ảnh thu nhỏ riêng tư",
    scope: "files:read",
    input:
      "Path projectId/fileId là UUID; Authorization: ApiKey <key> có scope files:read. Tùy chọn If-None-Match khi đã lưu ảnh trước đó.",
    result:
      "200 image/webp tối đa 320 px; 202 không có body, Retry-After: 2 khi worker chưa xong; 304 không có body khi ETag khớp. Nếu tác vụ chờ quá 5 phút, API trả 503 với mã THUMBNAIL_PROCESSING_DELAYED và Retry-After: 30; có thể thử lại sau đó.",
    errors:
      "401 thiếu key; 403 sai project/scope; 404 file không READY hoặc chưa quét sạch; 415 không phải PNG/JPEG/WebP; 422 tác vụ tạo ảnh thất bại vĩnh viễn; 429 quá tải; 503 xử lý quá hạn hoặc storage chưa sẵn sàng.",
    options: [
      {
        name: "projectId, fileId (path)",
        required: "Có",
        description: "UUID của project và file ảnh đã lưu sau upload.",
      },
      {
        name: "Authorization (header)",
        required: "Có",
        description: "ApiKey <key> với scope files:read.",
      },
      {
        name: "If-None-Match (header)",
        required: "Không",
        description: "ETag thumbnail đã lưu để nhận 304 khi ảnh không đổi.",
      },
    ],
  },
];

export function curlExample(
  endpoint: IntegrationEndpoint,
  baseUrl: string,
): string {
  const path = endpoint.path
    .replaceAll(":projectId", "${FILE_STORAGE_PROJECT_ID}")
    .replaceAll(":fileId", "${FILE_STORAGE_FILE_ID}")
    .replaceAll(":sessionId", "${FILE_STORAGE_SESSION_ID}")
    .replaceAll(":number", "${FILE_STORAGE_PART_NUMBER}");
  const isDownload = endpoint.path.endsWith("/download");
  const isThumbnail = endpoint.path.endsWith("/thumbnail");
  const command =
    endpoint.method === "HEAD"
      ? `curl -I "${baseUrl}${path}"`
      : isThumbnail
        ? `curl -fL -D - "${baseUrl}${path}"`
        : isDownload
          ? `curl -fL "${baseUrl}${path}"`
          : `curl -i -X ${endpoint.method} "${baseUrl}${path}"`;
  const lines = [
    command,
    '  -H "Authorization: ApiKey ${FILE_STORAGE_API_KEY}"',
  ];
  if (endpoint.path === "/projects/:projectId/files")
    lines.push('  -F "file=@./example.pdf"');
  if (endpoint.path.endsWith("/upload-sessions"))
    lines.push(
      '  -H "Content-Type: application/json"',
      '  --data "{\\"originalName\\":\\"example.pdf\\",\\"contentType\\":\\"application/pdf\\",\\"sizeBytes\\":52428800}"',
    );
  if (endpoint.path.endsWith("/complete"))
    lines.push('  -H "Content-Type: application/json"', '  --data "{}"');
  if (endpoint.method === "PUT")
    lines.push(
      '  -H "Content-Type: application/octet-stream"',
      '  -H "X-Content-SHA256: ${FILE_STORAGE_PART_SHA256}"',
      "  --data-binary @./part.bin",
    );
  if (endpoint.method === "GET" && (isDownload || isThumbnail)) {
    lines.push(
      isThumbnail ? "  --output thumbnail.webp" : "  --output example.pdf",
    );
  }
  return lines.join(" \\\n");
}
