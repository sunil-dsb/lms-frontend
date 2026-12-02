import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { ApiException } from "./errors";

function resolveBaseURL(url?: string, fallback = ""): string {
  const raw = (url || fallback).trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const isLocal =
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(raw);
  return `${isLocal ? "http" : "https"}://${raw}`;
}

const API_BASE_URL = resolveBaseURL(
  process.env.NEXT_PUBLIC_API_BASE ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.BACKEND_API_URL,
  "http://localhost:8000",
);

export function backendApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

const baseURL = API_BASE_URL;

export const http: AxiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 45_000,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

/* ------------------------- Request interceptor ------------------------- */

http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.headers.set("x-request-id", crypto.randomUUID());

    if (typeof window !== "undefined") {
      const isPublicActivation =
        config.url?.includes("/auth/set-password") ||
        config.url?.includes("/auth/invites");
      const token =
        localStorage.getItem("token") ||
        document.cookie.match(/(?:^|;\s*)lms_token=([^;]+)/)?.[1];
      if (token && !isPublicActivation) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }
    }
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
