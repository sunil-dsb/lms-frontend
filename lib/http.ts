import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";
import { ApiException } from "./errors";

function resolveBaseURL(url?: string): string {
  const raw = (url || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const isLocal =
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(raw);
  return `${isLocal ? "http" : "https"}://${raw}`;
}

function resolveApiBase(): string {
  const configured = resolveBaseURL(process.env.NEXT_PUBLIC_API_BASE);
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_API_BASE is required in production");
  }
  return "http://localhost:8000";
}

export const API_BASE = resolveApiBase();

export const http: AxiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 45_000,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

/* ------------------------- Request interceptor ------------------------- */

http.interceptors.request.use(
  (config) => {
    config.headers.set("x-request-id", crypto.randomUUID());
    return config;
  },
  (error) => Promise.reject(error),
);

/* ------------------------ Response interceptor ------------------------ */

interface ApiErrorBody {
  code?: string;
  message?: string;
  error?: { code?: string; message?: string };
  details?: { path: string; message: string }[];
  errors?: { field: string; message: string }[];
}

function normaliseAxiosError(error: AxiosError<ApiErrorBody>): ApiException {
  const status = error.response?.status ?? 0;
  const body = error.response?.data;
  const code = body?.code ?? body?.error?.code ?? "UNKNOWN";
  const details =
    body?.details ??
    (Array.isArray(body?.errors)
      ? body.errors.map((e) => ({
          path:
            typeof e === "object" && e
              ? (e.field ?? (e as any).path ?? "")
              : "",
          message:
            typeof e === "object" && e ? (e.message ?? String(e)) : String(e),
        }))
      : []);

  let message =
    body?.message ?? body?.error?.message ?? error.message ?? "Request failed";

  // If the server returns a generic "Validation error", unpack the human-friendly field message
  if (
    (message === "Validation error" ||
      message === "Validation Error" ||
      code === "VALIDATION_ERROR" ||
      code === "INVALID_INPUT") &&
    details.length > 0
  ) {
    const specificMessage = details
      .map((d) => d.message)
      .filter(Boolean)
      .join(". ");
    if (specificMessage) {
      message = specificMessage;
    }
  }

  return new ApiException(status, code, message, details);
}

http.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiErrorBody>) =>
    Promise.reject(normaliseAxiosError(error)),
);

export default http;
