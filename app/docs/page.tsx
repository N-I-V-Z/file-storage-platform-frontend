import { uiStyles } from "@/src/components/ui/tailwind-styles";
import type { Metadata } from "next";
import { ArrowDownToLine, KeyRound, Server, UploadCloud } from "lucide-react";
import { CodeBlock } from "@/src/features/docs/components/code-block";
import { DocsShell } from "@/src/features/docs/components/docs-shell";
import {
  curlExample,
  integrationEndpoints,
} from "@/src/features/docs/reference";
import { readEnvironment } from "@/src/lib/env";

const title = "Tích hợp API lưu trữ | File Storage Platform";
const description =
  "Hướng dẫn tích hợp File Storage Platform vào ứng dụng bên thứ ba bằng API key: kiểm tra project, upload, download và dọn tệp.";
const docsSectionClass =
  "scroll-mt-[30px] border-b border-slate-200 py-[46px] [&>h2]:my-[10px_20px] [&>h2]:text-[clamp(24px,2.7vw,32px)] [&_p]:text-sm [&_p]:leading-[1.75] [&_p]:text-slate-600";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/docs" },
  openGraph: {
    title,
    description,
    url: "/docs",
    siteName: "File Storage Platform",
    locale: "vi_VN",
    type: "article",
    images: ["/og"],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og"] },
};

export default function DocsPage() {
  const baseUrl = readEnvironment(process.env).publicApiBaseUrl;

  return (
    <DocsShell>
      <header className="border-b border-slate-200 pt-5 pb-12" id="bat-dau">
        <span className={uiStyles.eyebrow}>DEVELOPER DOCS / API KEY</span>
        <h1 className="my-4 max-w-[790px] text-[clamp(34px,4.4vw,58px)] leading-[1.1] max-[650px]:text-[34px]">
          Kết nối ứng dụng của bạn với dịch vụ lưu trữ.
        </h1>
        <p className="max-w-[680px] text-base leading-[1.7] text-slate-600">
          Dùng API key của một project để upload và tải tệp từ backend của ứng
          dụng. Tạo project và cấp key trong dashboard, sau đó tích hợp các thao
          tác bên dưới. Mỗi key chỉ truy cập project và scope đã được cấp.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-[10px] border border-slate-200 bg-white px-4 py-[13px]">
          <span className="font-mono text-[11px] font-bold text-slate-600">
            API BASE URL
          </span>
          <code className="[overflow-wrap:anywhere] text-xs text-blue-700">
            {baseUrl}
          </code>
        </div>
      </header>

      <section className={docsSectionClass} aria-labelledby="quickstart-title">
        <span className={uiStyles.eyebrow}>TRƯỚC KHI GỌI API</span>
        <h2 id="quickstart-title">Chuẩn bị ba giá trị</h2>
        <div className="my-[27px] grid gap-[13px] min-[651px]:grid-cols-3 [&_article]:rounded-xl [&_article]:border [&_article]:border-slate-200 [&_article]:bg-white [&_article]:p-[19px] [&_article]:shadow-[0_1px_3px_rgba(15,23,42,0.04)] [&_h3]:mt-4 [&_h3]:mb-[7px] [&_h3]:text-[15px]">
          <article>
            <span className="inline-grid size-9 place-items-center rounded-[9px] bg-blue-50 text-blue-600">
              <Server size={20} strokeWidth={1.5} />
            </span>
            <h3>API URL</h3>
            <p>
              Dùng URL ở trên, gồm cả <code>/api/v1</code>. Gửi request qua
              HTTPS khi triển khai production.
            </p>
          </article>
          <article>
            <span className="inline-grid size-9 place-items-center rounded-[9px] bg-blue-50 text-blue-600">
              <KeyRound size={20} strokeWidth={1.5} />
            </span>
            <h3>Project ID và API key</h3>
            <p>
              Sao chép ID trong dashboard. Cấp key với <code>files:write</code>{" "}
              để upload, <code>files:read</code> để download,{" "}
              <code>files:delete</code> để dọn tệp; <code>projects:read</code>{" "}
              chỉ cần khi kiểm tra project.
            </p>
          </article>
          <article>
            <span className="inline-grid size-9 place-items-center rounded-[9px] bg-blue-50 text-blue-600">
              <UploadCloud size={20} strokeWidth={1.5} />
            </span>
            <h3>Lưu file ID</h3>
            <p>
              Upload một tệp, lấy <code>data.id</code> trong phản hồi 201 và lưu
              ID đó trong ứng dụng của bạn để tải tệp về sau.
            </p>
          </article>
        </div>
        <p>
          Gửi <code>Authorization: ApiKey &lt;key&gt;</code> từ server của ứng
          dụng. Giữ key trong secret manager hoặc biến môi trường phía server;
          không nhúng vào bundle trình duyệt.
        </p>
        <CodeBlock
          label="Thiết lập biến môi trường cho ví dụ cURL (Bash)"
          code={`export FILE_STORAGE_PROJECT_ID="<project-uuid>"
export FILE_STORAGE_API_KEY="<api-key>"
export FILE_STORAGE_FILE_ID="<file-uuid>"
export FILE_STORAGE_SESSION_ID="<session-uuid>"
export FILE_STORAGE_PART_NUMBER=0
export FILE_STORAGE_PART_SHA256="<sha256-of-part>"`}
        />
      </section>

      <section className={docsSectionClass} id="upload-file-lon">
        <span className={uiStyles.eyebrow}>UPLOAD FILE LỚN / RESUME</span>
        <h2>Gửi file lớn qua nhiều request</h2>
        <p>
          Ứng dụng bên thứ ba gọi API từ server của mình và giữ API key trong
          môi trường bảo mật. Với tệp 50 MiB, tạo session bằng JSON, cắt tệp
          thành 12 part 4 MiB và một part 2 MiB. Chỉ gửi một part mỗi lần cho
          cùng session; đánh số từ 0. Cùng một key đã tạo session phải dùng cho
          các bước tiếp theo.
        </p>
        <ol className="my-5 list-decimal space-y-3 pl-5 text-sm leading-7 text-slate-700">
          <li>
            Tạo session: gửi originalName, contentType, sizeBytes và folderName
            nếu cần. Lưu data.id làm sessionId; quota được giữ trước.
          </li>
          <li>
            PUT từng part raw với Content-Type application/octet-stream,
            Content-Length chính xác và X-Content-SHA256 của riêng part. 204 trả
            Upload-Offset.
          </li>
          <li>
            Nếu mất phản hồi, GET session và so offsetBytes cùng SHA-256 trong
            parts trước khi gửi tiếp. Đừng tự tăng offset khi chưa có xác nhận.
          </li>
          <li>
            Khi offsetBytes bằng sizeBytes, POST complete với {} hoặc SHA-256
            toàn tệp. 202 nghĩa là đang quét; chờ theo Retry-After rồi GET đến
            state ready hoặc failed.
          </li>
          <li>
            Lưu file.id khi ready. Nếu người dùng bỏ upload khi còn uploading,
            DELETE session để trả quota.
          </li>
        </ol>
        <CodeBlock
          label="Ví dụ response khi tạo session"
          code={`HTTP/1.1 201 Created
X-Request-Id: 3c64e49b-0f9f-49c6-b40a-4add3bf26678
{"success":true,"data":{"id":"00000000-0000-4000-8000-000000000010","fileId":"00000000-0000-4000-8000-000000000011","state":"uploading","originalName":"archive.zip","contentType":"application/zip","sizeBytes":52428800,"offsetBytes":0,"partSizeBytes":4194304,"expiresAt":"2026-12-12T00:00:00.000Z","parts":[]},"timestamp":"2026-12-11T00:00:00.000Z"}`}
        />
        <p>
          Session upload hết hạn sau 24 giờ nếu chưa complete. GET trả 410 khi
          hết hạn; state failed trả failureCode ổn định. Giới hạn mặc định 8
          session hoạt động/project và 32 session toàn hệ thống. Lỗi do ứng dụng
          trả JSON có error.code và X-Request-Id; lỗi do cổng HTTPS InstaBox tạo
          trước khi request đến ứng dụng có thể không có cả hai.
        </p>
      </section>

      <section className={docsSectionClass} id="endpoint">
        <span className={uiStyles.eyebrow}>API REFERENCE / API KEY ONLY</span>
        <h2>Các thao tác dành cho ứng dụng bên thứ ba</h2>
        <p>
          Upload nhận PNG, JPEG, WebP, PDF, MP4 và ZIP. Trên InstaBox Free, hãy
          dùng multipart một request cho tệp tối đa 30 MiB và upload session cho
          tệp lớn hơn, tối đa 512 MiB. Mỗi part là một request raw 4 MiB, dưới
          giới hạn 32 MiB của cổng HTTPS. Tệp chỉ được trả về khi đã vượt qua
          kiểm tra định dạng và quét malware. Hệ thống hiện không cung cấp danh
          sách tệp qua API key, vì vậy ứng dụng cần lưu file ID sau upload.
        </p>
        <p>
          Nếu người dùng hủy thao tác trong ứng dụng của bạn, dùng key có quyền
          <code> files:delete</code> để chuyển file vào thùng rác, rồi gọi xóa
          vĩnh viễn. Chỉ bước thứ hai mới hoàn lại dung lượng quota. Quyền này
          áp dụng cho mọi file trong project, nên chỉ cấp cho backend tin cậy.
        </p>
        {integrationEndpoints.map((endpoint) => (
          <article
            className="scroll-mt-5 border-b border-slate-200 pt-[34px] pb-[38px]"
            key={`${endpoint.method}-${endpoint.path}`}
          >
            <div className="flex items-center gap-[11px]">
              <span
                className={`inline-block rounded-[5px] px-1.5 py-1 font-mono text-[10px] font-extrabold ${endpoint.method === "POST" ? "bg-green-100 text-green-800" : endpoint.method === "DELETE" ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-700"}`}
              >
                {endpoint.method}
              </span>
              <h3>{endpoint.title}</h3>
            </div>
            <code className="my-[12px_23px] block [overflow-wrap:anywhere] text-[13px] text-blue-700">
              {endpoint.path}
            </code>
            <dl className="m-0 grid overflow-hidden rounded-[9px] border border-slate-200 [&>div]:grid [&>div]:gap-[13px] [&>div]:border-b [&>div]:border-slate-200 [&>div]:bg-white [&>div]:px-[15px] [&>div]:py-3 [&>div]:text-[13px] [&>div]:leading-[1.6] [&>div]:last:border-b-0 [&>div]:min-[651px]:grid-cols-[124px_minmax(0,1fr)] [&_dt]:font-bold [&_dt]:text-slate-900 [&_dd]:m-0 [&_dd]:[overflow-wrap:anywhere] [&_dd]:text-slate-600">
              <div>
                <dt>Scope cần có</dt>
                <dd>
                  <code>{endpoint.scope}</code>
                </dd>
              </div>
              <div>
                <dt>Request</dt>
                <dd>{endpoint.input}</dd>
              </div>
              <div>
                <dt>Thành công</dt>
                <dd>{endpoint.result}</dd>
              </div>
              <div>
                <dt>Lỗi thường gặp</dt>
                <dd>{endpoint.errors}</dd>
              </div>
            </dl>
            {endpoint.options ? (
              <div className="my-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm text-slate-700">
                  <caption className="px-4 py-3 text-left font-semibold text-slate-900">
                    Tham số và header có thể truyền
                  </caption>
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Tên</th>
                      <th className="px-4 py-3">Bắt buộc</th>
                      <th className="px-4 py-3">Cách dùng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {endpoint.options.map((option) => (
                      <tr key={option.name}>
                        <th
                          scope="row"
                          className="px-4 py-3 align-top font-mono text-xs font-medium text-slate-900"
                        >
                          {option.name}
                        </th>
                        <td className="px-4 py-3 align-top">
                          {option.required}
                        </td>
                        <td className="px-4 py-3 leading-relaxed">
                          {option.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <CodeBlock
              label={`cURL · ${endpoint.title}`}
              code={curlExample(endpoint, baseUrl)}
            />
            {endpoint.path === "/projects/:projectId/files" ? (
              <>
                <p className="my-4 text-sm leading-7 text-slate-700">
                  Ví dụ chọn folder <code>images</code> đã tạo trong dashboard
                  và gửi checksum. Tên folder được trim, dài 1–120 ký tự, không
                  chứa dấu <code>/</code>, <code>\</code> hoặc ký tự điều khiển.
                  Tên có dấu cần mã hóa bằng <code>encodeURIComponent</code>{" "}
                  trước khi đặt vào header. Header cũ <code>X-Folder-Id</code>{" "}
                  trả 400. Trong ví dụ Bash, tính <code>FILE_SHA256</code> từ
                  nội dung tệp bằng <code>sha256sum ./example.pdf</code> trước
                  khi gọi.
                </p>
                <CodeBlock
                  label="cURL · Upload với folder và checksum"
                  code={`curl -i -X POST "${baseUrl}/projects/\${FILE_STORAGE_PROJECT_ID}/files" \\
  -H "Authorization: ApiKey \${FILE_STORAGE_API_KEY}" \\
  -H "X-Folder-Name: images" \\
  -H "X-Content-SHA256: \${FILE_SHA256}" \\
  -F "file=@./example.pdf"`}
                />
              </>
            ) : null}
            {endpoint.method === "GET" &&
            endpoint.path.endsWith("/download") ? (
              <>
                <p className="my-4 text-sm leading-7 text-slate-700">
                  Đọc <code>ETag</code> bằng HEAD, rồi gửi một byte range để
                  tiếp tục tải. <code>If-Range</code> không khớp sẽ trả toàn
                  tệp; kiểm tra mã 200/206 trước khi ghi nối vào file.
                </p>
                <CodeBlock
                  label="cURL · Tải một khoảng byte"
                  code={`curl -fL "${baseUrl}/projects/\${FILE_STORAGE_PROJECT_ID}/files/\${FILE_STORAGE_FILE_ID}/download" \\
  -H "Authorization: ApiKey \${FILE_STORAGE_API_KEY}" \\
  -H "Range: bytes=0-1023" \\
  -H "If-Range: \${FILE_ETAG}" \\
  --output chunk.bin`}
                />
              </>
            ) : null}
          </article>
        ))}
      </section>

      <section className={docsSectionClass} id="webhook">
        <span className={uiStyles.eyebrow}>TÍCH HỢP TÙY CHỌN</span>
        <h2>Nhận kết quả qua webhook</h2>
        <p>
          Chủ project cấu hình một endpoint HTTPS trong tab Webhook của
          dashboard. Chọn <code>file.ready</code> và/hoặc{" "}
          <code>upload.failed</code>. Secret ký chỉ hiển thị một lần khi tạo
          hoặc cấu hình lại endpoint; lưu nó ở server nhận. API key không thể
          tạo, đọc hay thu hồi cấu hình webhook.
        </p>
        <p>
          Nền tảng gửi <code>POST</code> JSON tới URL đã đăng ký. Hãy xác minh
          <code> X-FSP-Signature</code> trước khi xử lý: tính HMAC-SHA256 trên
          <strong> raw request body</strong> bằng secret, mã hóa hex rồi so sánh
          theo thời gian hằng số với giá trị <code>sha256=&lt;hex&gt;</code>.
          Header
          <code> X-FSP-Event-Id</code> bằng <code>id</code> trong body; dùng ID
          này để xử lý idempotent vì một sự kiện có thể được gửi lại.
        </p>
        <CodeBlock
          label="Ví dụ payload file.ready"
          code={`{
  "id": "<event-uuid>",
  "type": "file.ready",
  "occurredAt": "2026-12-17T00:00:00.000Z",
  "projectId": "<project-uuid>",
  "fileId": "<file-uuid>",
  "uploadSessionId": "<session-uuid>"
}`}
        />
        <CodeBlock
          label="Xác minh chữ ký trên server Node.js (raw body)"
          code={`import { createHmac, timingSafeEqual } from "node:crypto";

function verifyWebhook(rawBody, signatureHeader, secret) {
  if (!/^sha256=[0-9a-f]{64}$/.test(signatureHeader ?? "")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(signatureHeader.slice(7), "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

// rawBody phải là Buffer gốc trước JSON.parse.
// Sau khi xác minh, lưu event.id với unique constraint để tránh xử lý trùng.`}
        />
        <p>
          <code>uploadSessionId</code> chỉ có với upload theo session. Sự kiện
          <code> file.ready</code> cũng có thể đến từ upload một request. Body
          không chứa tên file, đường dẫn, token hay API key. Với
          <code> upload.failed</code>, dùng <code>uploadSessionId</code> để GET
          trạng thái session bằng API key và đọc <code>failureCode</code>.
        </p>
        <p>
          Trả mã <code>2xx</code> nhanh sau khi đã xác minh và ghi nhận event
          ID. Lỗi mạng, timeout 5 giây và mọi status khác 2xx được thử lại sau 1
          phút, 5 phút, 30 phút rồi 2 giờ; tối đa 5 lần hoặc 24 giờ. Redirect
          không được theo. Dashboard hiển thị 20 lần gửi gần nhất và trạng thái
          <code> Thất bại vĩnh viễn</code> khi hết lượt. Polling trạng thái
          session vẫn là cách đối soát khi webhook bị trễ hoặc thất bại.
        </p>
      </section>

      <section className={docsSectionClass} id="phan-hoi">
        <span className={uiStyles.eyebrow}>RESPONSE & XỬ LÝ LỖI</span>
        <h2>Đọc phản hồi đúng định dạng</h2>
        <p>
          Các thao tác JSON thành công trả <code>success: true</code>,{" "}
          <code>data</code> và <code>timestamp</code>. Upload trả{" "}
          <code>status: ready</code> và <code>data.id</code>. GET download trả
          binary stream; HEAD download chỉ trả header. Hai lệnh DELETE thành
          công trả 204, không có body. Khi lỗi, kiểm tra HTTP status cùng{" "}
          <code>error.code</code>, <code>error.message</code> và{" "}
          <code>error.details</code>.
        </p>
        <p className="my-4 text-sm leading-7 text-slate-700">
          Range không hợp lệ trả <code>416</code> cùng header{" "}
          <code>Content-Range: bytes */&lt;size&gt;</code> và không có JSON
          body.
        </p>
        <CodeBlock
          label="Ví dụ phản hồi upload"
          code={
            '{"success":true,"data":{"id":"<file-uuid>","projectId":"<project-uuid>","folderId":null,"originalName":"example.pdf","contentType":"application/pdf","sizeBytes":4096,"sha256":"<sha256>","status":"ready","createdAt":"2026-12-03T00:00:00.000Z"},"timestamp":"2026-12-03T00:00:00.000Z"}'
          }
        />
        <p>
          <code>401</code>: kiểm tra header và key; <code>403</code>: kiểm tra
          project ID hoặc scope; <code>413</code>: tệp/quota vượt hạn mức;{" "}
          <code>429</code>: chờ rồi thử lại; <code>507</code>: máy chủ thiếu
          dung lượng. Đừng tự động gửi lại upload nếu chưa biết request trước có
          hoàn tất hay không, vì có thể tạo tệp trùng.
        </p>
      </section>

      <section className={docsSectionClass} id="ai-skill">
        <span className={uiStyles.eyebrow}>AI CODING / TÀI LIỆU MÁY ĐỌC</span>
        <h2>Đưa contract tích hợp vào AI coding</h2>
        <p>
          File chỉ mô tả các endpoint API key ở trên, không chứa key thật. Khi
          chạy, cung cấp <code>FILE_STORAGE_API_BASE_URL</code>,{" "}
          <code>FILE_STORAGE_PROJECT_ID</code> và{" "}
          <code>FILE_STORAGE_API_KEY</code> qua môi trường an toàn của công cụ.
        </p>
        <a
          className={uiStyles.buttonPrimary}
          href="/file-storage-platform-skill.md"
          download="file-storage-platform-skill.md"
        >
          <ArrowDownToLine size={17} strokeWidth={1.5} aria-hidden="true" />
          Tải file-storage-platform-skill.md
        </a>
      </section>
    </DocsShell>
  );
}
