export type Endpoint = {
  method: "GET" | "POST" | "PATCH" | "DELETE" | "HEAD";
  path: string;
  title: string;
  auth: string;
  input: string;
  result: string;
  errors: string;
  body?: string;
  headers?: string[];
};

export type DocsTopic = {
  slug: string;
  title: string;
  summary: string;
  note?: string;
  endpoints: Endpoint[];
};

const owner = "Bearer access token của chủ project";

export const docsTopics: DocsTopic[] = [
  {
    slug: "authentication",
    title: "Xác thực",
    summary:
      "Tạo tài khoản, lấy access token và duy trì phiên bằng refresh cookie.",
    note: "Access token hết hạn sau 15 phút. Cookie fsp_refresh là HttpOnly, có hạn 30 ngày, SameSite=Lax và Secure trên production. Browser cần credentials: 'include'; giữ access token trong bộ nhớ, không ghi localStorage.",
    endpoints: [
      {
        method: "POST",
        path: "/auth/register",
        title: "Đăng ký",
        auth: "Công khai",
        input: "JSON: email hợp lệ và password ít nhất 12 ký tự.",
        body: '{"email":"user@example.com","password":"example-password-123"}',
        result: '201 · data: {"id":"<user-uuid>","email":"user@example.com"}',
        errors: "400 dữ liệu sai; 409 email đã tồn tại; 429 quá nhiều yêu cầu.",
      },
      {
        method: "POST",
        path: "/auth/login",
        title: "Đăng nhập",
        auth: "Công khai",
        input: "JSON: email và password. Lưu cookie fsp_refresh từ Set-Cookie.",
        body: '{"email":"user@example.com","password":"example-password-123"}',
        result:
          '200 · data: {"accessToken":"<jwt>","user":{"id":"<user-uuid>","email":"user@example.com"}}; Set-Cookie: fsp_refresh=...',
        errors: "401 sai thông tin đăng nhập; 429 quá nhiều yêu cầu.",
      },
      {
        method: "POST",
        path: "/auth/refresh",
        title: "Làm mới phiên",
        auth: "Cookie fsp_refresh",
        input:
          "Gửi cookie đã nhận lúc đăng nhập; browser dùng credentials: 'include'. Không gửi refresh token trong JSON.",
        headers: ["Cookie: fsp_refresh=<cookie>"],
        result:
          '200 · data: {"accessToken":"<new-jwt>"}; Set-Cookie chứa refresh cookie đã xoay vòng.',
        errors: "401 cookie không hợp lệ/hết hạn; 403 Origin không được phép.",
      },
      {
        method: "GET",
        path: "/auth/me",
        title: "Tài khoản hiện tại",
        auth: owner,
        input: "Không có body.",
        result:
          '200 · data: {"id":"<user-uuid>","email":"user@example.com","role":"USER"}',
        errors: "401 thiếu hoặc hết hạn access token.",
      },
      {
        method: "POST",
        path: "/auth/logout",
        title: "Đăng xuất",
        auth: owner,
        input: "Không có body; gửi cookie phiên nếu đang dùng browser.",
        result: "204 No Content; cookie bị xóa và phiên bị thu hồi.",
        errors: "401 access token không hợp lệ.",
      },
    ],
  },
  {
    slug: "projects",
    title: "Project",
    summary: "Tạo và quản lý không gian lưu trữ riêng cho từng ứng dụng.",
    note: "Mọi endpoint ở đây yêu cầu Bearer token của chủ project. Tên project được trim và dài 1–120 ký tự. Project của người khác trả 404.",
    endpoints: [
      {
        method: "POST",
        path: "/projects",
        title: "Tạo project",
        auth: owner,
        input: "JSON: name, 1–120 ký tự.",
        body: '{"name":"Chat App"}',
        result:
          "201 · data: {id, name, createdAt, updatedAt}. Xem quota qua endpoint /usage.",
        errors: "400 tên không hợp lệ; 401 chưa đăng nhập.",
      },
      {
        method: "GET",
        path: "/projects",
        title: "Liệt kê project",
        auth: owner,
        input: "Không có query hoặc body.",
        result: "200 · data: mảng project thuộc người dùng hiện tại.",
        errors: "401 chưa đăng nhập.",
      },
      {
        method: "GET",
        path: "/projects/:projectId",
        title: "Chi tiết project",
        auth: owner,
        input: ":projectId là UUID; không có body.",
        result: "200 · data: {id, name, createdAt, updatedAt}.",
        errors: "400 UUID sai; 404 project không tồn tại/không thuộc bạn.",
      },
      {
        method: "PATCH",
        path: "/projects/:projectId",
        title: "Đổi tên",
        auth: owner,
        input: ":projectId và JSON: name mới.",
        body: '{"name":"Chat App Production"}',
        result: "200 · data: project đã cập nhật.",
        errors: "400 tên/UUID sai; 404 project không thuộc bạn.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId",
        title: "Xóa project",
        auth: owner,
        input: ":projectId; không có body. Thao tác không thể hoàn tác.",
        result: "204 No Content; API keys của project cũng bị xóa.",
        errors: "404 project không thuộc bạn; 409 project vẫn còn bản ghi tệp.",
      },
    ],
  },
  {
    slug: "api-keys",
    title: "API key",
    summary:
      "Cấp quyền giới hạn cho ứng dụng bên thứ ba mà không chia sẻ mật khẩu tài khoản.",
    note: "Bearer token của chủ project dùng để quản lý khóa. Khóa mới chỉ được trả một lần; sau đó chỉ còn metadata. Ứng dụng gửi Authorization: ApiKey <token> từ phía server.",
    endpoints: [
      {
        method: "POST",
        path: "/projects/:projectId/api-keys",
        title: "Cấp API key",
        auth: owner,
        input:
          "JSON: name 1–100 ký tự; scopes không rỗng, chọn projects:read, files:read, files:write; expiresAt là ISO datetime tương lai hoặc bỏ qua.",
        body: '{"name":"Uploader","scopes":["files:write"]}',
        result:
          "201 · data: metadata key cùng token dạng fsp_<uuid>_<secret>. Chỉ phản hồi này chứa token.",
        errors: "400 input sai; 404 project không thuộc bạn.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/api-keys",
        title: "Liệt kê khóa",
        auth: owner,
        input: ":projectId; không có body.",
        result:
          "200 · data: mảng id, name, scopes, expiresAt, revokedAt, lastUsedAt, createdAt; không chứa secret.",
        errors: "404 project không thuộc bạn.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId/api-keys/:keyId",
        title: "Thu hồi khóa",
        auth: owner,
        input: ":projectId và :keyId; không có body.",
        result: "204 No Content; khóa không dùng lại được.",
        errors: "404 project/khóa không thuộc bạn.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/key-access",
        title: "Kiểm tra quyền projects:read",
        auth: "ApiKey có projects:read",
        input: ":projectId; không có body.",
        result:
          "200 · data: thông tin quyền truy cập project; cập nhật lastUsedAt.",
        errors:
          "401 khóa sai/hết hạn/thu hồi; 403 sai project hoặc thiếu scope; 429 quá giới hạn.",
      },
    ],
  },
  {
    slug: "files",
    title: "Tệp và tải xuống",
    summary:
      "Upload trực tiếp theo luồng, lọc metadata và tải tệp riêng tư hoặc theo byte range.",
    note: "Upload chấp nhận đúng một phần multipart tên file, tối đa 512 MiB mặc định. Loại hỗ trợ: PNG, JPEG, WebP, PDF, MP4 và ZIP; máy chủ kiểm tra chữ ký tệp và quét malware trước khi tệp READY.",
    endpoints: [
      {
        method: "POST",
        path: "/projects/:projectId/files",
        title: "Upload một tệp",
        auth: "Bearer của chủ project hoặc ApiKey có files:write",
        input:
          "multipart/form-data: đúng một phần file=@./example.pdf. Tùy chọn X-Folder-Id: UUID; X-Content-SHA256: 64 ký tự hex thường.",
        headers: ["X-Folder-Id: <folder-uuid>"],
        result:
          "201 · data: id, projectId, folderId, originalName, contentType, sizeBytes, sha256, status=ready, createdAt. Tệp chỉ READY sau quét sạch.",
        errors:
          "400 sai multipart/MIME/checksum; 401 thiếu token; 403 sai project/scope; 413 quá hạn mức; 429 quá tải; 507 thiếu đĩa.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/files?page=1&pageSize=20&sort=newest",
        title: "Liệt kê tệp READY",
        auth: owner,
        input:
          "Query: page 1–1.000.000, pageSize 1–100, search tối đa 120 ký tự, contentType thuộc sáu MIME hỗ trợ, sort=newest|oldest|name-asc|name-desc|size-asc|size-desc, folderId=UUID|root hoặc bỏ qua.",
        result:
          "200 · data: {items:[{id, projectId, folderId, originalName, contentType, sizeBytes, sha256, status, createdAt}], page, pageSize, total}. sizeBytes là chuỗi thập phân.",
        errors:
          "400 bộ lọc sai; 404 project không thuộc bạn. API key không được liệt kê metadata.",
      },
      {
        method: "HEAD",
        path: "/projects/:projectId/files/:fileId/download",
        title: "Xem header tệp",
        auth: "Bearer của chủ project hoặc ApiKey có files:read",
        input:
          "Tùy chọn Range: bytes=0-1023 và If-Range: <ETag>; không có body.",
        result:
          "200 hoặc 206; không có body. Header: Content-Type, Content-Disposition, Content-Length, ETag, Accept-Ranges, có thể có Content-Range.",
        errors: "401/403 quyền truy cập; 404 tệp không READY; 416 range sai.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/files/:fileId/download",
        title: "Tải xuống / HTTP Range",
        auth: "Bearer của chủ project hoặc ApiKey có files:read",
        input:
          "Tùy chọn Range: bytes=0-1023, bytes=1024-, bytes=-1024; If-Range có thể dùng cùng ETag.",
        headers: ["Range: bytes=0-1023"],
        result:
          "200 binary toàn tệp hoặc 206 binary với Content-Range. Không có JSON success envelope; 416 trả Content-Range: bytes */<full-size>.",
        errors:
          "401/403 quyền truy cập; 404 tệp không READY; 416 range sai; 429 quá tải; 503 storage lỗi.",
      },
    ],
  },
  {
    slug: "folders",
    title: "Thư mục",
    summary: "Sắp xếp tệp trong các thư mục phẳng thuộc một project.",
    note: "Chưa hỗ trợ thư mục lồng nhau hoặc di chuyển tệp giữa thư mục. Folder là metadata, không làm thay đổi đường dẫn lưu tệp trên đĩa.",
    endpoints: [
      {
        method: "POST",
        path: "/projects/:projectId/folders",
        title: "Tạo thư mục",
        auth: owner,
        input:
          "JSON: name 1–120 ký tự sau trim; không chứa dấu phân cách đường dẫn/ký tự điều khiển.",
        body: '{"name":"Media"}',
        result:
          "201 · data: metadata folder gồm id, projectId, name và thời điểm tạo.",
        errors: "400 tên sai; 409 trùng tên không phân biệt hoa thường.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/folders",
        title: "Liệt kê thư mục",
        auth: owner,
        input: ":projectId; không có body.",
        result: "200 · data: mảng folder sắp theo tên.",
        errors: "404 project không thuộc bạn.",
      },
      {
        method: "PATCH",
        path: "/projects/:projectId/folders/:folderId",
        title: "Đổi tên thư mục",
        auth: owner,
        input: "JSON: name mới; :folderId là UUID.",
        body: '{"name":"Assets"}',
        result: "200 · data: folder đã đổi tên.",
        errors: "400 tên sai; 404 folder không thuộc project; 409 trùng tên.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId/folders/:folderId",
        title: "Xóa thư mục rỗng",
        auth: owner,
        input: ":folderId; không có body.",
        result: "204 No Content.",
        errors:
          "404 folder không thuộc project; 409 vẫn còn tệp, kể cả tệp trong thùng rác.",
      },
    ],
  },
  {
    slug: "usage-trash",
    title: "Dung lượng và thùng rác",
    summary: "Theo dõi quota, khôi phục tệp và xóa vĩnh viễn.",
    note: "Tệp trong thùng rác vẫn tính quota cho tới khi purge. Thời gian giữ mặc định là 30 ngày. Giá trị byte trong API usage là chuỗi thập phân; dùng BigInt khi tính toán.",
    endpoints: [
      {
        method: "GET",
        path: "/projects/:projectId/usage",
        title: "Tổng dung lượng",
        auth: owner,
        input: ":projectId; không có body.",
        result:
          '200 · data: {"projectId":"<uuid>","quotaBytes":"10737418240","usedBytes":"4096","reservedBytes":"0"}.',
        errors: "404 project không thuộc bạn.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/usage/breakdown",
        title: "Chi tiết sử dụng",
        auth: owner,
        input: ":projectId; không có body.",
        result:
          "200 · data: quotaBytes, usedBytes, reservedBytes, readyBytes, trashBytes, pendingBytes (chuỗi), matchesBalance (boolean).",
        errors: "404 project không thuộc bạn.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/trash?page=1&pageSize=20",
        title: "Liệt kê thùng rác",
        auth: owner,
        input:
          "Bộ lọc page, pageSize, search, contentType, sort, folderId giống danh sách tệp READY.",
        result:
          "200 · data: {items, page, pageSize, total}; mỗi item có trashedAt và purgeAfter.",
        errors: "400 bộ lọc sai; 404 project không thuộc bạn.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId/files/:fileId",
        title: "Đưa tệp vào thùng rác",
        auth: owner,
        input: ":fileId là tệp READY; không có body.",
        result: "204 No Content; các link chia sẻ của tệp bị thu hồi.",
        errors: "404 tệp không READY/không thuộc project.",
      },
      {
        method: "POST",
        path: "/projects/:projectId/trash/:fileId/restore",
        title: "Khôi phục",
        auth: owner,
        input: "Tệp chưa quá hạn giữ; không có body.",
        result: '200 · data: {"id":"<file-uuid>","status":"ready"}.',
        errors: "404 tệp không ở thùng rác; 409 đã hết hạn giữ.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId/trash/:fileId",
        title: "Xóa vĩnh viễn",
        auth: owner,
        input: ":fileId; không có body. Không thể hoàn tác.",
        result: "204 No Content; quota giảm sau khi xóa object và metadata.",
        errors:
          "404 tệp không ở thùng rác; 503 xóa lỗi, hệ thống sẽ thử lại nền.",
      },
    ],
  },
  {
    slug: "sharing",
    title: "Chia sẻ tệp",
    summary: "Tạo link tải xuống có hạn cho tệp đã quét sạch.",
    note: "Token chia sẻ chỉ xuất hiện trong phản hồi tạo link. Trang /share giữ token ở URL fragment, sau đó gửi Authorization: Share <token>; không đặt token vào query hay log.",
    endpoints: [
      {
        method: "POST",
        path: "/projects/:projectId/files/:fileId/share-links",
        title: "Tạo link",
        auth: owner,
        input:
          "JSON tùy chọn: expiresAt ISO datetime tương lai; mặc định 24 giờ, tối đa 7 ngày.",
        result:
          "201 · data: metadata link và token fsps_... chỉ một lần. Chỉ tệp READY đã quét sạch được chia sẻ.",
        errors: "400 thời hạn sai; 404 tệp không hợp lệ/không thuộc bạn.",
      },
      {
        method: "GET",
        path: "/projects/:projectId/files/:fileId/share-links",
        title: "Liệt kê link",
        auth: owner,
        input: ":fileId; không có body.",
        result:
          "200 · data: mảng id, fileId, createdAt, expiresAt, revokedAt; không có token.",
        errors: "404 tệp không thuộc bạn.",
      },
      {
        method: "DELETE",
        path: "/projects/:projectId/files/:fileId/share-links/:linkId",
        title: "Thu hồi link",
        auth: owner,
        input: ":linkId; không có body.",
        result: "204 No Content; không thể kích hoạt lại.",
        errors: "404 link/tệp không thuộc bạn.",
      },
      {
        method: "HEAD",
        path: "/shared-files/download",
        title: "Xem header link chia sẻ",
        auth: "Share token",
        input: "Authorization: Share <token>; tùy chọn Range.",
        result: "200/206 với header tệp, không có body.",
        errors: "404 token sai/hết hạn/thu hồi; 416 range sai.",
      },
      {
        method: "GET",
        path: "/shared-files/download",
        title: "Tải theo link",
        auth: "Share token",
        input: "Authorization: Share <token>; tùy chọn Range: bytes=...",
        result: "200/206 binary stream; không có JSON success envelope.",
        errors:
          "404 token sai/hết hạn/thu hồi hoặc tệp đã bị trash; 416 range sai; 429 giới hạn tải.",
      },
    ],
  },
  {
    slug: "audit-admin",
    title: "Hoạt động và quản trị",
    summary: "Xem nhật ký project và báo cáo hệ thống dành cho ADMIN.",
    note: "Audit chỉ ghi ID, loại sự kiện và thời điểm; không trả token, tên tệp hoặc đường dẫn lưu trữ. Nhóm /admin chỉ dành cho tài khoản có role ADMIN và luôn ở chế độ chỉ đọc.",
    endpoints: [
      {
        method: "GET",
        path: "/projects/:projectId/audit-events?page=1&pageSize=20",
        title: "Lịch sử project",
        auth: owner,
        input:
          "page bắt đầu từ 1; pageSize 1–100. Mặc định page=1 và pageSize=20.",
        result:
          "200 · data: {items:[{id, projectId, action, actorType, actorId, resourceType, resourceId, occurredAt}], total, page, pageSize}.",
        errors: "404 project không thuộc bạn; API key không được xem.",
      },
      {
        method: "GET",
        path: "/admin/overview",
        title: "Tổng quan hệ thống",
        auth: "Bearer token tài khoản ADMIN",
        input: "Không có query/body.",
        result:
          "200 · data: userCount, projectCount, fileCount, quotaBytes, usedBytes, reservedBytes.",
        errors: "401 chưa đăng nhập; 403 không phải ADMIN.",
      },
      {
        method: "GET",
        path: "/admin/projects?page=1&pageSize=20",
        title: "Danh sách project",
        auth: "Bearer token tài khoản ADMIN",
        input: "page bắt đầu 1; pageSize 1–100.",
        result:
          "200 · data: {items, total, page, pageSize}; item gồm ownerId, tên project, quota và thời điểm tạo.",
        errors: "403 không phải ADMIN; 400 phân trang sai.",
      },
      {
        method: "GET",
        path: "/admin/audit-events?page=1&pageSize=20",
        title: "Audit toàn hệ thống",
        auth: "Bearer token tài khoản ADMIN",
        input: "page, pageSize; projectId=UUID là bộ lọc tùy chọn.",
        result:
          "200 · data: {items, total, page, pageSize}; giữ sự kiện project đã xóa trong thời hạn lưu trữ.",
        errors: "403 không phải ADMIN; 400 bộ lọc sai.",
      },
      {
        method: "GET",
        path: "/admin/operations",
        title: "Tình trạng vận hành",
        auth: "Bearer token tài khoản ADMIN",
        input: "Không có query/body.",
        result:
          "200 · data: activeUploads, activeDownloads, processRssBytes, processUptimeSeconds, diskFreeBytes, minDiskFreeBytes, temporaryBytes, temporaryFiles, temporaryTruncated.",
        errors: "403 không phải ADMIN; 503 phụ thuộc hệ thống chưa sẵn sàng.",
      },
    ],
  },
];

export function findDocsTopic(slug: string) {
  return docsTopics.find((topic) => topic.slug === slug);
}

export function curlExample(endpoint: Endpoint, baseUrl: string): string {
  const auth =
    endpoint.auth === "Share token"
      ? "Share <share-token>"
      : endpoint.auth.includes("ApiKey")
        ? "ApiKey <api-key>"
        : endpoint.auth.startsWith("Bearer")
          ? "Bearer <access-token>"
          : null;
  const examplePath = endpoint.path
    .replaceAll(":projectId", "<project-id>")
    .replaceAll(":fileId", "<file-id>")
    .replaceAll(":keyId", "<key-id>")
    .replaceAll(":folderId", "<folder-id>")
    .replaceAll(":linkId", "<link-id>");
  const lines = [`curl -i -X ${endpoint.method} "${baseUrl}${examplePath}"`];
  if (auth) lines.push(`  -H "Authorization: ${auth}"`);
  for (const header of endpoint.headers ?? []) lines.push(`  -H "${header}"`);
  if (endpoint.body) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${endpoint.body}'`);
  } else if (endpoint.method === "POST" && endpoint.path.endsWith("/files")) {
    lines.push('  -F "file=@./example.pdf"');
  }
  return lines.join(" \\\n");
}
