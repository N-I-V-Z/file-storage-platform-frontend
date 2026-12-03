import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, KeyRound, UploadCloud } from "lucide-react";
import { PublicStartLink } from "@/src/features/auth/components/public-start-link";
import { CodeBlock } from "@/src/features/docs/components/code-block";
import { DocsShell } from "@/src/features/docs/components/docs-shell";
import { docsTopics } from "@/src/features/docs/reference";
import { readEnvironment } from "@/src/lib/env";

const title = "Hướng dẫn sử dụng | File Storage Platform";
const description =
  "Hướng dẫn tạo project, cấp API key, upload và download; tra cứu request, response và quyền của toàn bộ endpoint.";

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
      <header className="reference-intro">
        <span className="eyebrow">FILE STORAGE PLATFORM / DOCS</span>
        <h1>Từ project đầu tiên đến request đầu tiên.</h1>
        <p>
          Làm quen với workspace, sau đó kết nối ứng dụng của bạn qua API. Tất
          cả tệp thuộc về một project và chỉ được tải xuống khi quyền truy cập
          hợp lệ.
        </p>
        <div className="reference-hero-actions">
          <PublicStartLink label="Bắt đầu sử dụng" />
          <Link className="button button-outline" href="#quickstart">
            Xem quickstart <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="reference-base-url">
          <span>BASE URL</span>
          <code>{baseUrl}</code>
        </div>
      </header>

      <section
        className="quickstart"
        id="quickstart"
        aria-labelledby="quickstart-title"
      >
        <span className="eyebrow">QUICKSTART / 3 BƯỚC</span>
        <h2 id="quickstart-title">Gửi tệp đầu tiên trong vài phút</h2>
        <div className="quickstart-steps">
          <article>
            <span className="quickstart-icon">
              <CheckCircle2 size={20} strokeWidth={1.5} />
            </span>
            <h3>1. Tạo project</h3>
            <p>
              <Link href="/register">Tạo tài khoản</Link>, vào dashboard và chọn{" "}
              <strong>Tạo project</strong>. Mở project vừa tạo, sao chép ID
              trong tiêu đề. Project mới có quota mặc định 10 GiB, tùy cấu hình
              máy chủ.
            </p>
          </article>
          <article>
            <span className="quickstart-icon">
              <KeyRound size={20} strokeWidth={1.5} />
            </span>
            <h3>2. Cấp API key</h3>
            <p>
              Trong tab <strong>API key</strong>, chọn quyền{" "}
              <code>files:write</code> để upload; thêm <code>files:read</code>{" "}
              nếu cần download. Sao chép token ngay khi tạo vì hệ thống chỉ hiển
              thị một lần. Lưu token trong môi trường server.
            </p>
          </article>
          <article>
            <span className="quickstart-icon">
              <UploadCloud size={20} strokeWidth={1.5} />
            </span>
            <h3>3. Upload và download</h3>
            <p>
              Gửi đúng một phần multipart tên <code>file</code>. Khi phản hồi{" "}
              <code>201</code> với <code>status: ready</code>, lấy{" "}
              <code>data.id</code> để download. Dùng quyền{" "}
              <code>files:read</code> cho request tải xuống.
            </p>
          </article>
        </div>
        <CodeBlock
          label="Upload bằng cURL"
          code={`curl -i -X POST "${baseUrl}/projects/<project-id>/files" \\\n  -H "Authorization: ApiKey <your-key>" \\\n  -F "file=@./example.pdf"`}
        />
        <CodeBlock
          label="Download bằng cURL"
          code={`curl -L "${baseUrl}/projects/<project-id>/files/<file-id>/download" \\\n  -H "Authorization: ApiKey <read-key>" \\\n  --output example.pdf`}
        />
      </section>

      <section className="reference-tutorial">
        <span className="eyebrow">LÀM VIỆC TRONG WORKSPACE</span>
        <h2>Quản lý tệp và quyền truy cập</h2>
        <p>
          Tab <strong>Tệp</strong> hỗ trợ kéo thả, tìm kiếm theo tên, lọc MIME
          và thư mục phẳng. Tệp đã xóa nằm trong <strong>Thùng rác</strong> tối
          đa 30 ngày và vẫn tính vào dung lượng cho tới khi xóa vĩnh viễn. Tab{" "}
          <strong>Dung lượng</strong> tách byte của tệp sẵn sàng, thùng rác và
          upload đang giữ chỗ.
        </p>
        <p>
          Tệp được kiểm tra định dạng và quét malware trước khi sẵn sàng. Với
          tệp đã quét sạch, bạn có thể tạo link chia sẻ hết hạn sau 1 giờ, 24
          giờ hoặc 7 ngày. Người nhận mở link mà không cần tài khoản; chủ
          project có thể thu hồi link bất kỳ lúc nào.
        </p>
      </section>

      <section className="reference-tutorial" id="postman">
        <span className="eyebrow">THỬ BẰNG POSTMAN</span>
        <h2>Thiết lập request đúng cách</h2>
        <ol className="reference-list">
          <li>
            Đặt biến môi trường <code>apiBaseUrl={baseUrl}</code>,{" "}
            <code>projectId</code> và <code>apiKey</code>. Không dán secret vào
            collection công khai.
          </li>
          <li>
            Chọn POST{" "}
            <code>{"{{apiBaseUrl}}/projects/{{projectId}}/files"}</code>; tại
            Headers thêm <code>Authorization: ApiKey {"{{apiKey}}"}</code>.
          </li>
          <li>
            Trong Body chọn <strong>form-data</strong>, tạo key{" "}
            <code>file</code> loại <strong>File</strong> rồi chọn tệp. Để
            Postman tự tạo multipart boundary; không tự nhập{" "}
            <code>Content-Type</code>.
          </li>
          <li>
            Sau khi nhận <code>201</code>, lưu <code>data.id</code> làm{" "}
            <code>fileId</code>. Gọi GET endpoint download với khóa có{" "}
            <code>files:read</code> và dùng <strong>Send and Download</strong>.
          </li>
        </ol>
      </section>

      <section className="reference-tutorial" id="errors">
        <span className="eyebrow">RESPONSE & XỬ LÝ LỖI</span>
        <h2>Đọc phản hồi API</h2>
        <p>
          JSON thành công luôn có <code>success: true</code>, <code>data</code>{" "}
          và <code>timestamp</code>; JSON lỗi có <code>success: false</code>,{" "}
          <code>error.code</code>, <code>error.details</code> và{" "}
          <code>path</code>. <code>204</code> không có body. Download thành công
          là binary stream, không phải JSON.
        </p>
        <CodeBlock
          label="Ví dụ phản hồi upload"
          code={
            '{"success":true,"data":{"id":"<file-uuid>","projectId":"<project-uuid>","folderId":null,"originalName":"example.pdf","contentType":"application/pdf","sizeBytes":4096,"sha256":"<64-lowercase-hex-chars>","status":"ready","createdAt":"2026-12-03T00:00:00.000Z"},"timestamp":"2026-12-03T00:00:00.000Z"}'
          }
        />
        <p>
          <code>401</code>: kiểm tra token và header Authorization;{" "}
          <code>403</code>: kiểm tra project/scope; <code>413</code>: tệp hoặc
          quota vượt hạn mức; <code>429</code>: chờ rồi thử lại;{" "}
          <code>507</code>: máy chủ thiếu dung lượng. Với Bearer JWT hết hạn,
          gọi <code>POST /auth/refresh</code> một lần rồi gửi lại request.
        </p>
      </section>

      <section className="reference-tutorial" id="security">
        <span className="eyebrow">BẢO MẬT</span>
        <h2>Giữ secret ở phía server</h2>
        <p>
          Không nhúng API key vào frontend công khai, URL, repository hoặc log.
          Mỗi key chỉ cấp những scope cần thiết và nên có thời hạn. Browser
          dashboard dùng Bearer token ngắn hạn trong bộ nhớ cùng refresh cookie
          HttpOnly. Link chia sẻ giữ token ở URL fragment; API nhận token qua
          header <code>Authorization: Share</code>.
        </p>
      </section>

      <section className="reference-tutorial" id="reference">
        <span className="eyebrow">TRA CỨU ENDPOINT</span>
        <h2>API reference theo chủ đề</h2>
        <div className="reference-topic-grid">
          {docsTopics.map((topic) => (
            <Link
              key={topic.slug}
              href={`/docs/${topic.slug}`}
              className="reference-topic-card"
            >
              <span>{topic.endpoints.length} ENDPOINTS</span>
              <h3>{topic.title}</h3>
              <p>{topic.summary}</p>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </DocsShell>
  );
}
