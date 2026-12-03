---
name: file-storage-platform-integration
description: Integrate a server-side application with File Storage Platform using project-scoped API keys for project access checks, file uploads, and private downloads.
---

# File Storage Platform integration

Use this skill when adding file storage to a third-party server application. The API key belongs to one project and has only the scopes granted by its owner.

## Required configuration

Obtain these values from the user through the application's secret management or environment configuration:

- `FILE_STORAGE_API_BASE_URL`: HTTPS API URL ending in `/api/v1`.
- `FILE_STORAGE_PROJECT_ID`: project UUID from the dashboard.
- `FILE_STORAGE_API_KEY`: API key issued in the dashboard; available only once at creation.

Read the key at runtime on the server. Keep it out of client bundles, source control, URLs, telemetry, and logs. If a value is missing, ask the user to configure it securely before making a request. Send `Authorization: ApiKey <key>` with every request.

## Supported API-key operations

| Scope           | Method and path                                      | Purpose                                              |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| `projects:read` | `GET /projects/{projectId}/key-access`               | Confirm access to the configured project.            |
| `files:write`   | `POST /projects/{projectId}/files`                   | Upload exactly one file.                             |
| `files:read`    | `HEAD /projects/{projectId}/files/{fileId}/download` | Read file metadata and range headers without a body. |
| `files:read`    | `GET /projects/{projectId}/files/{fileId}/download`  | Stream the private file or a byte range.             |

These are the complete API-key operations. Project management, file listing, folders, trash, share links, audit, admin, and account/session operations are outside this integration. Persist the file ID returned by upload in the integrating application's database; API keys cannot list files later.

## Upload

Send `multipart/form-data` with exactly one part named `file`. Let the HTTP client set the multipart boundary. Optional request headers are `X-Folder-Id: <folder-uuid>` and `X-Content-SHA256: <64 lowercase hex characters>`. Supported types are PNG, JPEG, WebP, PDF, MP4, and ZIP. The default per-file limit is 512 MiB; the server may configure a different limit.

```bash
curl -i -X POST "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  -F "file=@./example.pdf"
```

HTTP 201 returns a JSON envelope with `success: true` and `data.id`, `data.projectId`, `data.originalName`, `data.contentType`, `data.sizeBytes`, `data.sha256`, `data.status`, and `data.createdAt`. Treat the upload as complete only when `data.status` is `ready`; the server validates the file and scans for malware before that response. Store `data.id` for future downloads.

## Download

```bash
curl -fL "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files/$FILE_STORAGE_FILE_ID/download" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  --output example.pdf
```

Use `HEAD` on the same URL to read `Content-Type`, `Content-Disposition`, `Content-Length`, `ETag`, and `Accept-Ranges`. For partial reads, send `Range: bytes=0-1023`; a valid range returns HTTP 206 and `Content-Range`. A full download returns HTTP 200. Stream the binary response to the destination; do not parse it as JSON or buffer large files entirely in memory.

## Errors and completion

JSON errors use HTTP status plus `success: false` and `error.code`, `error.message`, and `error.details`. Treat 401 as a missing/invalid key, 403 as a project or scope mismatch, 404 as a missing/not-ready file, 413 as a file or quota limit, 416 as an invalid range, 429 as a capacity/rate limit, 503 as temporary unavailability, and 507 as low disk space. Retry safe reads with bounded backoff when appropriate. Do not blindly retry an upload after an ambiguous network failure, since the first upload may have completed.

The integration is complete when it loads configuration without exposing the key, uploads a supported file, stores its returned file ID, and downloads that same file with the required scopes.
