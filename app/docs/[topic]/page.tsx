import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/src/features/docs/components/code-block";
import { DocsShell } from "@/src/features/docs/components/docs-shell";
import {
  curlExample,
  docsTopics,
  findDocsTopic,
} from "@/src/features/docs/reference";
import { readEnvironment } from "@/src/lib/env";

export function generateStaticParams() {
  return docsTopics.map(({ slug }) => ({ topic: slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic: slug } = await params;
  const topic = findDocsTopic(slug);
  if (!topic) return {};
  return {
    title: `${topic.title} | Hướng dẫn API`,
    description: topic.summary,
    alternates: { canonical: `/docs/${slug}` },
    openGraph: {
      title: `${topic.title} | File Storage Platform`,
      description: topic.summary,
      url: `/docs/${slug}`,
      locale: "vi_VN",
      type: "article",
    },
  };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic: slug } = await params;
  const topic = findDocsTopic(slug);
  if (!topic) notFound();
  const baseUrl = readEnvironment(process.env).publicApiBaseUrl;

  return (
    <DocsShell current={slug}>
      <header className="reference-intro">
        <span className="eyebrow">
          API REFERENCE / {topic.endpoints.length} ENDPOINTS
        </span>
        <h1>{topic.title}</h1>
        <p>{topic.summary}</p>
        <div className="reference-base-url">
          <span>BASE URL</span>
          <code>{baseUrl}</code>
        </div>
      </header>
      {topic.note && <div className="reference-note">{topic.note}</div>}
      <nav className="reference-on-page" aria-label="Nội dung trang">
        {topic.endpoints.map((endpoint, index) => (
          <a
            href={`#endpoint-${index}`}
            key={`${endpoint.method}-${endpoint.path}`}
          >
            <span className={`method method-${endpoint.method.toLowerCase()}`}>
              {endpoint.method}
            </span>
            {endpoint.title}
          </a>
        ))}
      </nav>
      {topic.endpoints.map((endpoint, index) => (
        <section
          className="reference-endpoint"
          id={`endpoint-${index}`}
          key={`${endpoint.method}-${endpoint.path}`}
        >
          <div className="reference-endpoint-heading">
            <span className={`method method-${endpoint.method.toLowerCase()}`}>
              {endpoint.method}
            </span>
            <h2>{endpoint.title}</h2>
          </div>
          <code className="reference-path">{endpoint.path}</code>
          <dl className="reference-parameters">
            <div>
              <dt>Quyền</dt>
              <dd>{endpoint.auth}</dd>
            </div>
            <div>
              <dt>Gửi gì</dt>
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
            label="cURL request"
            code={curlExample(endpoint, baseUrl)}
          />
        </section>
      ))}
      <section className="reference-response-guide">
        <h2>Định dạng phản hồi chung</h2>
        <p>
          Endpoint JSON thành công trả HTTP status phù hợp cùng{" "}
          <code>success</code>, <code>data</code> và <code>timestamp</code>. Lỗi
          giữ nguyên HTTP status và trả <code>error.code</code>,{" "}
          <code>error.message</code>, <code>error.details</code>,{" "}
          <code>path</code>, <code>timestamp</code>. Phản hồi 204 không có body;
          tải tệp trả binary.
        </p>
        <CodeBlock
          label="JSON response"
          code={
            '{"success":true,"data":{"id":"<uuid>"},"timestamp":"2026-12-03T00:00:00.000Z"}\n\n{"success":false,"error":{"code":"UNAUTHORIZED","message":"Access token required","details":[]},"path":"/api/v1/projects","timestamp":"2026-12-03T00:00:00.000Z"}'
          }
        />
      </section>
    </DocsShell>
  );
}
