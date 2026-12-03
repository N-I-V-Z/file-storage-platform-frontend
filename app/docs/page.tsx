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
  "Hướng dẫn tích hợp File Storage Platform vào ứng dụng bên thứ ba bằng API key: kiểm tra project, upload và download tệp.";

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
      <header className="reference-intro" id="bat-dau">
        <span className="eyebrow">DEVELOPER DOCS / API KEY</span>
        <h1>Kết nối ứng dụng của bạn với dịch vụ lưu trữ.</h1>
        <p>
          Dùng API key của một project để upload và tải tệp từ backend của ứng
          dụng. Tạo project và cấp key trong dashboard, sau đó tích hợp bốn thao
          tác bên dưới. Mỗi key chỉ truy cập project và scope đã được cấp.
        </p>
        <div className="reference-base-url">
          <span>API BASE URL</span>
          <code>{baseUrl}</code>
        </div>
      </header>

      <section className="quickstart" aria-labelledby="quickstart-title">
        <span className="eyebrow">TRƯỚC KHI GỌI API</span>
        <h2 id="quickstart-title">Chuẩn bị ba giá trị</h2>
        <div className="quickstart-steps">
          <article>
            <span className="quickstart-icon">
              <Server size={20} strokeWidth={1.5} />
            </span>
            <h3>API URL</h3>
            <p>
              Dùng URL ở trên, gồm cả <code>/api/v1</code>. Gửi request qua
              HTTPS khi triển khai production.
            </p>
          </article>
          <article>
            <span className="quickstart-icon">
              <KeyRound size={20} strokeWidth={1.5} />
            </span>
            <h3>Project ID và API key</h3>
            <p>
              Sao chép ID trong dashboard. Cấp key với <code>files:write</code>{" "}
              để upload, <code>files:read</code> để download;{" "}
              <code>projects:read</code> chỉ cần khi kiểm tra project.
            </p>
          </article>
          <article>
            <span className="quickstart-icon">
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
export FILE_STORAGE_FILE_ID="<file-uuid>"`}
        />
      </section>

      <section className="reference-tutorial" id="endpoint">
        <span className="eyebrow">API REFERENCE / API KEY ONLY</span>
        <h2>Bốn thao tác dành cho ứng dụng bên thứ ba</h2>
        <p>
          Upload nhận PNG, JPEG, WebP, PDF, MP4 và ZIP; giới hạn mặc định là 512
          MiB mỗi tệp. Tệp chỉ được trả về khi đã vượt qua kiểm tra định dạng và
          quét malware. Hệ thống hiện không cung cấp danh sách tệp qua API key,
          vì vậy ứng dụng cần lưu file ID sau upload.
        </p>
        {integrationEndpoints.map((endpoint) => (
          <article
            className="reference-endpoint"
            key={`${endpoint.method}-${endpoint.path}`}
          >
            <div className="reference-endpoint-heading">
              <span
                className={`method method-${endpoint.method.toLowerCase()}`}
              >
                {endpoint.method}
              </span>
              <h3>{endpoint.title}</h3>
            </div>
            <code className="reference-path">{endpoint.path}</code>
            <dl className="reference-parameters">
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
            <CodeBlock
              label={`cURL · ${endpoint.title}`}
              code={curlExample(endpoint, baseUrl)}
            />
          </article>
        ))}
      </section>

      <section className="reference-tutorial" id="phan-hoi">
        <span className="eyebrow">RESPONSE & XỬ LÝ LỖI</span>
        <h2>Đọc phản hồi đúng định dạng</h2>
        <p>
          Các thao tác JSON thành công trả <code>success: true</code>,{" "}
          <code>data</code> và <code>timestamp</code>. Upload trả{" "}
          <code>status: ready</code> và <code>data.id</code>. GET download trả
          binary stream; HEAD download chỉ trả header. Khi lỗi, kiểm tra HTTP
          status cùng <code>error.code</code>, <code>error.message</code> và{" "}
          <code>error.details</code>.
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

      <section className="reference-tutorial" id="ai-skill">
        <span className="eyebrow">AI CODING / TÀI LIỆU MÁY ĐỌC</span>
        <h2>Đưa contract tích hợp vào AI coding</h2>
        <p>
          Tải file skill tiếng Anh và nạp vào công cụ AI coding bạn dùng. File
          chỉ mô tả các endpoint API key ở trên, không chứa key thật. Khi chạy,
          cung cấp <code>FILE_STORAGE_API_BASE_URL</code>,{" "}
          <code>FILE_STORAGE_PROJECT_ID</code> và{" "}
          <code>FILE_STORAGE_API_KEY</code> qua môi trường an toàn của công cụ.
          Nếu công cụ yêu cầu tên chuẩn, đổi tên file tải về thành{" "}
          <code>SKILL.md</code> khi đưa vào thư mục skill của công cụ đó.
        </p>
        <a
          className="button button-primary"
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
