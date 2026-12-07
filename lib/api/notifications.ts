import { http } from "@/lib/http";

/**
 * Notifications API client.
 *
 * Uses the shared `http` instance so requests carry the same auth headers
 * (Bearer token / cookies) and surface errors as `ApiException` like every
 * other service in the app.
 *
 * NOTE: the backend mounts this router at `/api/v1/notifications` — an earlier
 * version of this file used `/v1/notifications` (no `/api`) and 404'd.
 */
const ENDPOINT = "/api/v1/notifications";

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  actionUrl: string | null;
  metadata: Record<string, unknown> | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface NotificationPreferences {
  userId: string;
  channelInApp: boolean;
  channelEmail: boolean;
  digestFrequency: "immediate" | "daily" | "weekly";
  courseNotifications: boolean;
  procedureNotifications: boolean;
  teamNotifications: boolean;
  promoNotifications: boolean;
}

export async function fetchNotifications(params?: {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
}): Promise<NotificationListResponse> {
  const { data } = await http.get<{
    success: boolean;
    data: NotificationListResponse;
  }>(ENDPOINT, { params });
  return data.data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await http.patch(`${ENDPOINT}/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await http.patch(`${ENDPOINT}/read-all`);
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const { data } = await http.get<{
    success: boolean;
    data: NotificationPreferences;
  }>(`${ENDPOINT}/preferences`);
  return data.data;
}

export async function updateNotificationPreferences(
  data: Partial<Omit<NotificationPreferences, "userId">>,
): Promise<NotificationPreferences> {
  const { data: res } = await http.put<{
    success: boolean;
    data: NotificationPreferences;
  }>(`${ENDPOINT}/preferences`, data);
  return res.data;
}

/**
 * Map a backend notification `actionUrl` (an app-root path such as
 * `/courses/:id` or `/procedures/:slug`) onto the locale-prefixed route the
 * employee can actually open.
 *
 * Backend URLs are deliberately app-agnostic, so without this mapping
 * `/courses/:id` becomes `/{locale}/courses/:id` — a 404, because the employee
 * course page lives at `/{locale}/employee/training/:id`.
 */
export function resolveNotificationHref(
  actionUrl: string | null,
  locale: string,
): string | null {
  if (!actionUrl) return null;
  if (/^https?:\/\//i.test(actionUrl)) return actionUrl;

  const path = actionUrl.startsWith("/") ? actionUrl : `/${actionUrl}`;

  // Already localized — leave it alone.
  if (path === `/${locale}` || path.startsWith(`/${locale}/`)) return path;

  // Backend course URLs → employee training routes.
  if (path === "/courses") return `/${locale}/employee/training`;
  if (path.startsWith("/courses/")) {
    return `/${locale}/employee/training${path.slice("/courses".length)}`;
  }

  // Procedure URLs already match the public route shape.
  if (path.startsWith("/procedures")) return `/${locale}${path}`;

  return `/${locale}${path}`;
}
