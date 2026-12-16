import type { User, Credentials } from "../../features/auth/types/auth.types";
import {
  loginResponseSchema,
  refreshResponseSchema,
  userSchema,
} from "../../features/auth/schemas/auth.schemas";
import { z } from "zod";

const successEnvelopeSchema = z.strictObject({
  success: z.literal(true),
  data: z.unknown(),
  timestamp: z.iso.datetime(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

const errorEnvelopeSchema = z.object({
  success: z.literal(false),
  requestId: z.string().optional(),
  error: z.object({ code: z.string() }),
});

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly requestId?: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}

export async function parseApiError(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const parsed = errorEnvelopeSchema.safeParse(body);
  const headerId = response.headers.get("X-Request-Id");
  const candidate = parsed.success
    ? (parsed.data.requestId ?? headerId)
    : headerId;
  const requestId =
    candidate && /^[0-9a-f-]{36}$/i.test(candidate) ? candidate : undefined;
  const rawDelay = response.headers.get("Retry-After");
  const retryAfterSeconds =
    rawDelay && /^\d+$/.test(rawDelay) && Number(rawDelay) <= 3600
      ? Number(rawDelay)
      : undefined;
  return new ApiError(
    response.status,
    errorMessage(response.status),
    parsed.success ? parsed.data.error.code : undefined,
    requestId,
    retryAfterSeconds,
  );
}

export class ApiUnavailableError extends Error {
  constructor() {
    super("Máy chủ đang khởi động hoặc kết nối tạm thời gián đoạn.");
  }
}

const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [700, 1400, 2800];
const wait = (delay: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, delay));

function errorMessage(status: number): string {
  if (status === 401)
    return "Email hoặc mật khẩu không đúng, hoặc phiên đã hết hạn.";
  if (status === 409) return "Email này đã được sử dụng.";
  if (status === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (status === 404)
    return "Không tìm thấy tài nguyên hoặc bạn không có quyền truy cập.";
  if (status === 429)
    return "Bạn đã thử quá nhiều lần. Vui lòng chờ rồi thử lại.";
  if (status >= 500) return "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.";
  return "Yêu cầu không thành công. Vui lòng kiểm tra thông tin và thử lại.";
}

export class ApiClient {
  private accessToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  private generation = 0;
  private sessionLostListeners = new Set<() => void>();

  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  clearSession(): void {
    this.generation += 1;
    this.accessToken = null;
    this.sessionLostListeners.forEach((listener) => listener());
  }

  onSessionLost(listener: () => void): () => void {
    this.sessionLostListeners.add(listener);
    return () => this.sessionLostListeners.delete(listener);
  }

  private async send(
    path: string,
    init: RequestInit = {},
    token?: string | null,
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("Content-Type"))
      headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return this.fetcher.call(globalThis, `${this.baseUrl}${path}`, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  }

  private async parse<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
    if (!response.ok) throw await parseApiError(response);
    const body: unknown = await response.json();
    const envelope = successEnvelopeSchema.safeParse(body);
    if (!envelope.success)
      throw new ApiError(502, "Máy chủ trả dữ liệu không hợp lệ.");
    const result = schema.safeParse(envelope.data.data);
    if (!result.success)
      throw new ApiError(502, "Máy chủ trả dữ liệu không hợp lệ.");
    return result.data;
  }

  async register(credentials: Credentials): Promise<User> {
    return this.parse(
      await this.send("/auth/register", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
      userSchema,
    );
  }

  async login(credentials: Credentials): Promise<User> {
    const result = await this.parse(
      await this.send("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
      loginResponseSchema,
    );
    this.setAccessToken(result.accessToken);
    return result.user;
  }

  async refresh(): Promise<boolean> {
    if (this.refreshPromise) return this.refreshPromise;
    const currentGeneration = this.generation;
    this.refreshPromise = (async () => {
      try {
        for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
          let response: Response;
          try {
            response = await this.send("/auth/refresh", { method: "POST" });
          } catch {
            if (attempt === RETRY_DELAYS_MS.length)
              throw new ApiUnavailableError();
            await wait(RETRY_DELAYS_MS[attempt]);
            continue;
          }
          if (TRANSIENT_STATUSES.has(response.status)) {
            if (attempt === RETRY_DELAYS_MS.length)
              throw new ApiUnavailableError();
            const retryAfter = Number(response.headers.get("Retry-After"));
            await wait(
              Number.isFinite(retryAfter) && retryAfter > 0
                ? Math.min(retryAfter * 1000, 10000)
                : RETRY_DELAYS_MS[attempt],
            );
            continue;
          }
          if (!response.ok) {
            if (response.status === 401) {
              if (currentGeneration === this.generation) this.clearSession();
              return false;
            }
            throw new ApiError(response.status, errorMessage(response.status));
          }
          const result = await this.parse(response, refreshResponseSchema);
          if (currentGeneration !== this.generation) return false;
          this.setAccessToken(result.accessToken);
          return true;
        }
        throw new ApiUnavailableError();
      } finally {
        this.refreshPromise = null;
      }
    })();
    return this.refreshPromise;
  }

  private async sendAuthenticated(
    path: string,
    init: RequestInit,
  ): Promise<Response> {
    const token = this.accessToken;
    let response = await this.send(path, init, token);
    if (response.status === 401 && token && (await this.refresh())) {
      response = await this.send(path, init, this.accessToken);
    }
    return response;
  }

  async request<T>(
    path: string,
    schema: z.ZodType<T>,
    init: RequestInit = {},
  ): Promise<T> {
    const response = await this.sendAuthenticated(path, init);
    return this.parse(response, schema);
  }

  async requestNoContent(path: string, init: RequestInit): Promise<void> {
    const response = await this.sendAuthenticated(path, init);
    if (!response.ok) throw await parseApiError(response);
  }

  async requestBinary(path: string, init: RequestInit = {}): Promise<Response> {
    const response = await this.sendAuthenticated(path, init);
    if (!response.ok) {
      throw await parseApiError(response);
    }
    return response;
  }

  async requestRaw(path: string, init: RequestInit): Promise<Response> {
    const response = await this.sendAuthenticated(path, init);
    if (!response.ok) throw await parseApiError(response);
    return response;
  }

  private sendMultipart(
    path: string,
    body: FormData,
    headers: Record<string, string>,
    signal: AbortSignal,
    onProgress: (loaded: number, total: number) => void,
    token: string | null,
  ): Promise<Response> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      xhr.open("POST", `${this.baseUrl}${path}`);
      xhr.withCredentials = true;
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      Object.entries(headers).forEach(([name, value]) =>
        xhr.setRequestHeader(name, value),
      );
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded, event.total);
      };
      xhr.onload = () => {
        signal.removeEventListener("abort", abort);
        const responseHeaders = new Headers();
        for (const name of ["X-Request-Id", "Retry-After"]) {
          const value = xhr.getResponseHeader(name);
          if (value) responseHeaders.set(name, value);
        }
        resolve(
          new Response(xhr.responseText, {
            status: xhr.status,
            headers: responseHeaders,
          }),
        );
      };
      xhr.onerror = () => {
        signal.removeEventListener("abort", abort);
        reject(new ApiError(0, "Kết nối bị gián đoạn. Vui lòng thử lại."));
      };
      xhr.onabort = () => {
        signal.removeEventListener("abort", abort);
        reject(new DOMException("Đã hủy tải lên.", "AbortError"));
      };
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
      else xhr.send(body);
    });
  }

  async upload<T>(
    path: string,
    body: FormData,
    schema: z.ZodType<T>,
    options: {
      headers?: Record<string, string>;
      signal: AbortSignal;
      onProgress: (loaded: number, total: number) => void;
    },
  ): Promise<T> {
    const token = this.accessToken;
    let response = await this.sendMultipart(
      path,
      body,
      options.headers ?? {},
      options.signal,
      options.onProgress,
      token,
    );
    if (
      response.status === 401 &&
      token &&
      !options.signal.aborted &&
      (await this.refresh())
    ) {
      response = await this.sendMultipart(
        path,
        body,
        options.headers ?? {},
        options.signal,
        options.onProgress,
        this.accessToken,
      );
    }
    return this.parse(response, schema);
  }

  async me(): Promise<User> {
    return this.request("/auth/me", userSchema);
  }

  async logout(): Promise<void> {
    let response = await this.send(
      "/auth/logout",
      { method: "POST" },
      this.accessToken,
    );
    if (response.status === 401 && (await this.refresh())) {
      response = await this.send(
        "/auth/logout",
        { method: "POST" },
        this.accessToken,
      );
    }
    if (!response.ok) throw await parseApiError(response);
    this.clearSession();
  }
}

export const apiClient = new ApiClient(
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
);
