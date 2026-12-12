import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  curlExample,
  integrationEndpoints,
} from "../src/features/docs/reference";

const allowed = [
  "GET /projects/:projectId/key-access",
  "POST /projects/:projectId/files",
  "POST /projects/:projectId/upload-sessions",
  "GET /projects/:projectId/upload-sessions/:sessionId",
  "PUT /projects/:projectId/upload-sessions/:sessionId/parts/:number",
  "POST /projects/:projectId/upload-sessions/:sessionId/complete",
  "DELETE /projects/:projectId/upload-sessions/:sessionId",
  "DELETE /projects/:projectId/files/:fileId",
  "DELETE /projects/:projectId/trash/:fileId",
  "HEAD /projects/:projectId/files/:fileId/download",
  "GET /projects/:projectId/files/:fileId/download",
  "GET /projects/:projectId/files/:fileId/thumbnail",
];

const requiredScopes = [
  "projects:read",
  "files:write",
  "files:write",
  "files:write",
  "files:write",
  "files:write",
  "files:write",
  "files:delete",
  "files:delete",
  "files:read",
  "files:read",
  "files:read",
];

describe("third-party API reference", () => {
  it("documents only operations protected by API-key scopes", () => {
    expect(
      integrationEndpoints.map(({ method, path }) => `${method} ${path}`),
    ).toEqual(allowed);
    expect(integrationEndpoints.map(({ scope }) => scope)).toEqual(
      requiredScopes,
    );
    for (const endpoint of integrationEndpoints) {
      expect(endpoint.scope).toMatch(
        /^(projects:read|files:read|files:write|files:delete)$/,
      );
      expect(endpoint.input).toBeTruthy();
      expect(endpoint.result).toBeTruthy();
      expect(endpoint.errors).toBeTruthy();
      expect(endpoint.options?.length).toBeGreaterThan(0);
      const example = curlExample(endpoint, "https://api.example.com/api/v1");
      expect(example).toContain("Authorization: ApiKey");
      expect(example).not.toContain("Bearer");
      expect(example).toContain("FILE_STORAGE_PROJECT_ID");
    }
    const upload = integrationEndpoints.find(({ method }) => method === "POST");
    expect(upload?.options?.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "X-Folder-Name (header)",
        "X-Content-SHA256 (header)",
      ]),
    );
    expect(upload?.input).not.toContain("X-Folder-Id (UUID)");
    expect(upload?.result).toContain("201 JSON");
    expect(upload?.errors).toContain("404 folder không tồn tại");
    expect(
      upload?.options?.find(({ name }) => name === "X-Folder-Name (header)")
        ?.description,
    ).toContain("Không tự tạo folder");
    for (const endpoint of integrationEndpoints.filter(
      ({ method }) => method === "DELETE",
    )) {
      expect(endpoint.result).toContain("204 không có body");
    }
    const download = integrationEndpoints.find(
      ({ method, path }) => method === "GET" && path.endsWith("/download"),
    );
    expect(download?.result).toContain("200 binary");
    expect(download?.result).toContain("206 binary");
    expect(download?.result).toContain("304 không có body");
    expect(download?.options?.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "Range (header)",
        "If-Range (header)",
        "If-None-Match (header)",
      ]),
    );
    const thumbnail = integrationEndpoints.find(({ path }) =>
      path.endsWith("/thumbnail"),
    );
    expect(thumbnail?.result).toContain("202 không có body");
    const sessionStatus = integrationEndpoints.find(
      ({ method, path }) =>
        method === "GET" && path.endsWith("upload-sessions/:sessionId"),
    );
    expect(sessionStatus?.result).toContain("SCAN_SIZE_LIMIT_EXCEEDED");
    expect(sessionStatus?.result).toContain("sessionId");
  });

  it("ships an English skill with the same limited API-key contract", () => {
    const skill = readFileSync(
      resolve(process.cwd(), "public/file-storage-platform-skill.md"),
      "utf8",
    );
    expect(skill).toContain("name: file-storage-platform-integration");
    expect(skill).toContain("FILE_STORAGE_API_KEY");
    expect(skill).toContain("GET /projects/{projectId}/key-access");
    expect(skill).toContain("POST /projects/{projectId}/files");
    expect(skill).toContain(
      "PUT /projects/{projectId}/upload-sessions/{sessionId}/parts/{number}",
    );
    expect(skill).toContain("4 MiB");
    expect(skill).toContain("DELETE /projects/{projectId}/files/{fileId}");
    expect(skill).toContain("DELETE /projects/{projectId}/trash/{fileId}");
    expect(skill).toContain("X-Folder-Name");
    expect(skill).not.toContain("X-Folder-Id: <folder-uuid>");
    expect(skill).toContain(
      "GET /projects/{projectId}/files/{fileId}/download",
    );
    expect(skill).toContain(
      "GET /projects/{projectId}/files/{fileId}/thumbnail",
    );
    expect(skill).toContain("If-None-Match");
    expect(skill).toContain("If-Range");
    expect(skill).toContain("X-Content-SHA256");
    expect(skill).toContain(
      "HEAD /projects/{projectId}/files/{fileId}/download",
    );
    expect(skill).toContain("204");
    expect(skill).toContain("202");
    expect(skill).toContain("SCAN_SIZE_LIMIT_EXCEEDED");
    expect(skill).not.toContain("/auth/");
    expect(skill).not.toContain("Authorization: Bearer");
  });

  it("keeps HTTP headers out of the downloaded file", () => {
    const download = integrationEndpoints.find(
      ({ method, path }) => method === "GET" && path.endsWith("/download"),
    );
    expect(download).toBeDefined();
    const example = curlExample(download!, "https://api.example.com/api/v1");
    expect(example).toContain("curl -fL");
    expect(example).toContain("--output example.pdf");
    expect(example).not.toContain("curl -i");
  });

  it("uses binary parts, JSON session bodies and multipart only for one-shot", () => {
    const base = "https://api.example.com/api/v1";
    const part = integrationEndpoints.find(
      (endpoint) => endpoint.method === "PUT",
    )!;
    const create = integrationEndpoints.find((endpoint) =>
      endpoint.path.endsWith("upload-sessions"),
    )!;
    const complete = integrationEndpoints.find((endpoint) =>
      endpoint.path.endsWith("/complete"),
    )!;
    expect(curlExample(part, base)).toContain("--data-binary");
    expect(curlExample(part, base)).toContain("FILE_STORAGE_SESSION_ID");
    expect(curlExample(part, base)).toContain("X-Content-SHA256");
    expect(curlExample(create, base)).toContain("application/json");
    expect(curlExample(complete, base)).toContain("application/json");
    expect(curlExample(part, base)).not.toContain(' -F "file=');
  });
});
