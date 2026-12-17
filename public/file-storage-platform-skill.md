---
name: file-storage-platform-integration
description: Integrate a server-side application with File Storage Platform using project-scoped API keys for uploads, downloads, cleanup, and optional signed completion webhooks.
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

| Scope           | Method and path                                                        | Purpose                                              |
| --------------- | ---------------------------------------------------------------------- | ---------------------------------------------------- |
| `projects:read` | `GET /projects/{projectId}/key-access`                                 | Confirm access to the configured project.            |
| `files:write`   | `POST /projects/{projectId}/files`                                     | One-shot upload up to 30 MiB on InstaBox Free.       |
| `files:write`   | `POST /projects/{projectId}/upload-sessions`                           | Reserve a resumable upload.                          |
| `files:write`   | `GET /projects/{projectId}/upload-sessions/{sessionId}`                | Read the offset, acknowledged parts, and state.      |
| `files:write`   | `PUT /projects/{projectId}/upload-sessions/{sessionId}/parts/{number}` | Send one raw part.                                   |
| `files:write`   | `POST /projects/{projectId}/upload-sessions/{sessionId}/complete`      | Start verification and scanning.                     |
| `files:write`   | `DELETE /projects/{projectId}/upload-sessions/{sessionId}`             | Cancel an unfinished session.                        |
| `files:delete`  | `DELETE /projects/{projectId}/files/{fileId}`                          | Move a file to trash.                                |
| `files:delete`  | `DELETE /projects/{projectId}/trash/{fileId}`                          | Permanently remove a trashed file and reclaim quota. |
| `files:read`    | `HEAD /projects/{projectId}/files/{fileId}/download`                   | Read file metadata and range headers without a body. |
| `files:read`    | `GET /projects/{projectId}/files/{fileId}/download`                    | Stream the private file or a byte range.             |
| `files:read`    | `GET /projects/{projectId}/files/{fileId}/thumbnail`                   | Read a private 320 px WebP thumbnail.                |

These are the complete API-key operations. Project management, file listing, trash listing/restoration, share links, audit, admin, and account/session operations are outside this integration. Persist the file ID returned by upload in the integrating application's database; API keys cannot list files later.

## Upload

For one-shot upload, send `multipart/form-data` with exactly one part named `file`. Let the HTTP client set the multipart boundary. Supported types are PNG, JPEG, WebP, PDF, MP4, and ZIP. On InstaBox Free, keep the file at or below 30 MiB so the entire request fits under the 32 MiB public gateway limit. Use sessions for larger files, up to the configured 512 MiB total.

| Input                         | Required | Meaning                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projectId` path parameter    | Yes      | Project UUID associated with the API key.                                                                                                                                                                                                                                                                                                                                                                            |
| `Authorization: ApiKey <key>` | Yes      | Key with `files:write` scope.                                                                                                                                                                                                                                                                                                                                                                                        |
| `file` multipart part         | Yes      | Exactly one supported file.                                                                                                                                                                                                                                                                                                                                                                                          |
| `X-Folder-Name`               | No       | Existing folder name in this project. Omit for an unclassified file. Lookup is case-insensitive and exact; a missing folder returns 404 and is never created automatically. Trimmed name must have 1–120 characters and cannot be `.` or `..`, contain slashes or control characters. Percent-encode Unicode names with `encodeURIComponent` before sending the header. The former `X-Folder-Id` header returns 400. |
| `X-Content-SHA256`            | No       | Exactly 64 lowercase hex characters. A mismatch with the uploaded bytes returns 400.                                                                                                                                                                                                                                                                                                                                 |

```bash
curl -i -X POST "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  -F "file=@./example.pdf"
```

HTTP 201 returns a JSON envelope with `success: true` and `data.id`, `data.projectId`, `data.originalName`, `data.contentType`, `data.sizeBytes`, `data.sha256`, `data.status`, and `data.createdAt`. Treat the upload as complete only when `data.status` is `ready`; the server validates the file and scans for malware before that response. Store `data.id` for future downloads.

The response also has `data.folderId`: the matching folder UUID when `X-Folder-Name` was sent, otherwise `null`. To select an existing `images` folder and validate the file digest, add these headers to the upload request:

```bash
-H "X-Folder-Name: images" \
-H "X-Content-SHA256: $FILE_SHA256"
```

## Resumable upload (server-side only)

Use the same project-scoped `files:write` API key for all five session routes. A different API key cannot access a session it did not create. Keep the key and session state in server-side secure storage; never expose the key to a browser. The session supports 1–536,870,912 bytes (512 MiB), expires 24 hours after creation unless completion starts, and reserves the declared size against project quota.

1. `POST /projects/{projectId}/upload-sessions` with `Content-Type: application/json` and `{ "originalName": "archive.zip", "contentType": "application/zip", "sizeBytes": 52428800 }`. Optionally include `folderName` for an existing folder. HTTP 201 returns `data.id` (session ID), `data.fileId`, `state: "uploading"`, `offsetBytes: 0`, `partSizeBytes: 4194304`, `expiresAt`, and `parts: []`.
2. Split the file into 4 MiB (4,194,304-byte) parts. A 50 MiB file has twelve full parts and a final 2 MiB part, numbered 0–12. Send one part at a time with `PUT /projects/{projectId}/upload-sessions/{sessionId}/parts/{number}`, `Content-Type: application/octet-stream`, exact `Content-Length`, and `X-Content-SHA256` containing the lowercase SHA-256 of that part. The body is raw bytes, **not** multipart. HTTP 204 has no body and `Upload-Offset` gives the next byte.
3. If a part response is lost, call `GET /projects/{projectId}/upload-sessions/{sessionId}`. Compare `data.offsetBytes` and the relevant `data.parts[].sha256` with your local part before advancing. Never assume a failed request was not written. Do not send two parts concurrently to one session. A different-byte retry or out-of-order part returns 409.
4. At `offsetBytes === sizeBytes`, `POST /projects/{projectId}/upload-sessions/{sessionId}/complete` with JSON `{}` or optional `{ "sha256": "<whole-file-sha256>" }`. HTTP 202 returns `data.state: "processing"` and `Retry-After: 2`; poll GET after that delay until `data.state` is `ready` or `failed`. READY includes `data.file` metadata; save `data.file.id`. `failed` includes stable `failureCode`. A repeat completion while processing is safe; a repeat after READY returns 200 with file metadata.

For a failed session, retain `sessionId`, `failureCode`, and the UTC time for support. `sessionId` correlates asynchronous worker attempts; the HTTP `X-Request-Id` on GET identifies only that status request. Possible codes include `SCAN_SIZE_LIMIT_EXCEEDED`, `SCAN_TIMEOUT`, `SCANNER_UNAVAILABLE`, `STORAGE_UNAVAILABLE`, and `FINALIZER_FAILED` for an unclassified worker error. A reserved `fileId` does not mean the file is ready; only `state: "ready"` permits download. 5. If abandoned while still uploading, `DELETE /projects/{projectId}/upload-sessions/{sessionId}` returns 204 and releases temporary storage/quota. Completion/READY sessions cannot be canceled this way; use the separate `files:delete` cleanup routes for a READY file. Expired uploads return 410 with `UPLOAD_SESSION_EXPIRED`.

Example request construction for the first part (the HTTP client sets `Content-Length` from the file):

```bash
head -c 4194304 ./archive.zip > ./part-0.bin
FILE_STORAGE_PART_SHA256="$(sha256sum ./part-0.bin | cut -d ' ' -f 1)"
curl -i -X PUT "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/upload-sessions/$FILE_STORAGE_SESSION_ID/parts/0" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  -H "Content-Type: application/octet-stream" \
  -H "X-Content-SHA256: $FILE_STORAGE_PART_SHA256" \
  --data-binary @./part-0.bin
```

Application errors are JSON with `error.code`, `error.message`, and `X-Request-Id`. Errors generated by InstaBox before the request reaches the application may lack both. Retry transport failures with a bounded policy and query session state first.

## Optional completion webhooks

When the user wants asynchronous completion notifications, ask the project owner to configure one public HTTPS receiver in the dashboard's Webhook tab and select `file.ready`, `upload.failed`, or both. Configuration uses the owner's account, **not** a project API key. Do not attempt to call owner-only webhook management endpoints with an API key. Keep session polling as a reconciliation path even after enabling callbacks.

The dashboard displays a new signing secret only once. Ask the user to place it in the receiving application's server-side secret manager, for example as `FILE_STORAGE_WEBHOOK_SECRET`. Never request that the user paste the secret into a prompt, source file, browser bundle, URL, or log. This secret is separate from `FILE_STORAGE_API_KEY`.

The platform sends `POST` with a JSON body containing `id` (stable event UUID), `type`, `occurredAt`, `projectId`, `fileId`, and `uploadSessionId` only for session uploads. A one-shot upload can emit `file.ready` without `uploadSessionId`; `upload.failed` identifies a failed upload session. No key, filename, path, or file bytes appear in the event. For `upload.failed`, call the existing API-key `GET /projects/{projectId}/upload-sessions/{sessionId}` to obtain `failureCode`.

Before parsing JSON or performing side effects, compute HMAC-SHA256 over the **exact raw request body bytes** using `FILE_STORAGE_WEBHOOK_SECRET`. Compare its lowercase hex digest with `X-FSP-Signature: sha256=<digest>` using a constant-time comparison. Check that `X-FSP-Event-Id` equals the body's `id`, and record that ID with a unique constraint to make processing idempotent. Only then acknowledge promptly with a `2xx` status. The platform retries network failures, a 5-second timeout, and non-2xx responses up to five attempts with delays of 1 minute, 5 minutes, 30 minutes, and 2 hours; redirects are not followed. A worker crash can cause a duplicate with the same event ID. The owner can inspect the latest delivery states in the dashboard; a permanently failed delivery is marked `DEAD`.

## Download

```bash
curl -fL "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files/$FILE_STORAGE_FILE_ID/download" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  --output example.pdf
```

Use `HEAD` on the same URL to read `Content-Type`, `Content-Disposition`, `Content-Length`, `ETag`, and `Accept-Ranges`. Both HEAD and GET accept optional `Range`, `If-Range`, and `If-None-Match` headers. `Range` supports one interval in the forms `bytes=0-1023`, `bytes=1024-`, or `bytes=-1024`; multiple intervals are not supported. Send `If-Range` with the quoted `ETag` from a prior HEAD/GET. If it does not match, the server ignores `Range` and returns the full file (200). A valid range returns 206 with `Content-Range`; an invalid or unsatisfiable range returns 416 with `Content-Range: bytes */<size>`. Send `If-None-Match` with a previously saved ETag to receive 304 without a body when unchanged; this is evaluated before `Range`. HEAD has the same status and headers but no body. Stream GET's binary response to the destination; do not parse it as JSON or buffer large files entirely in memory.

The response uses `Cache-Control: private, no-store`. Automatic browser HTTP caching is disabled. A 304 helps only if your server or client explicitly keeps a protected copy and its ETag; validate authorization on every revalidation.

## Cleanup of abandoned uploads

Use a server-side key with `files:delete` only when the integrating application has decided that the stored file is no longer needed. This scope can delete **any file in the key's project**, including files uploaded with other keys. Keep it off browser clients and issue it only to trusted backend services.

Call both endpoints in order with the same `fileId` saved from the upload response:

```bash
curl -i -X DELETE "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files/$FILE_STORAGE_FILE_ID" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY"
curl -i -X DELETE "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/trash/$FILE_STORAGE_FILE_ID" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY"
```

The first request returns 204 and makes the file unavailable for download; it does not reclaim quota. The second returns 204 after permanent removal and quota reclamation. Neither response has a body. A missing/revoked key returns 401, wrong project or missing scope returns 403, an unknown file or wrong lifecycle state returns 404, rate limiting returns 429, and temporary storage failure during purge returns 503. On an ambiguous network failure, check the file state through your application's own records or owner dashboard before retrying; do not assume that a failed response means the delete did not happen.

## Private image thumbnail

For an uploaded PNG, JPEG, or WebP image, call `GET /projects/{projectId}/files/{fileId}/thumbnail` with an API key that has `files:read`. The response is `image/webp` with a maximum width and height of 320 pixels, preserving the aspect ratio without enlarging the source. The worker creates it after the malware scan and upload have completed. Do not expose the API key in browser JavaScript or an image URL.

```bash
curl -fL -D - "$FILE_STORAGE_API_BASE_URL/projects/$FILE_STORAGE_PROJECT_ID/files/$FILE_STORAGE_FILE_ID/thumbnail" \
  -H "Authorization: ApiKey $FILE_STORAGE_API_KEY" \
  --output thumbnail.webp
```

Check the HTTP status before using the output file: 200 contains WebP bytes; 202 has no body and `Retry-After: 2`, so retry after the indicated delay with a bounded attempt count; 304 has no body and means the thumbnail matches an `If-None-Match` ETag you supplied. If processing remains pending for over five minutes, 503 with code `THUMBNAIL_PROCESSING_DELAYED` and `Retry-After: 30` means the worker is delayed or unavailable; retry later with bounded backoff. A non-image file returns 415, a permanently failed thumbnail returns 422, and a missing, trashed, or unscanned file returns 404. The response remains `private, no-store`; store any retained copy only in your application's protected storage.

## Errors and completion

JSON errors use HTTP status plus `success: false` and `error.code`, `error.message`, and `error.details`. Treat 400 as malformed input (including invalid folder name, checksum, MIME/signature, or multipart body), 401 as a missing/invalid key, 403 as a project or scope mismatch, 404 as a missing folder or missing/not-ready file, 413 as a file or quota limit, 422 as malware detection, 429 as a capacity/rate limit, 503 as temporary storage/scanner unavailability, and 507 as low disk space. An invalid range returns 416 with `Content-Range: bytes */<size>` and no JSON body for either HEAD or GET. Retry safe reads with bounded backoff when appropriate. Do not blindly retry an upload after an ambiguous network failure, since the first upload may have completed.

The integration is complete when it loads configuration without exposing the key, uploads a supported file, stores its returned file ID, and downloads that same file with the required scopes.
