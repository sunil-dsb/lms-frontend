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
  isAdmin = false,
): string | null {
  if (!actionUrl) return null;
  if (/^https?:\/\//i.test(actionUrl)) return actionUrl;

  const path = actionUrl.startsWith("/") ? actionUrl : `/${actionUrl}`;

  // Already localized — leave it alone.
  if (path === `/${locale}` || path.startsWith(`/${locale}/`)) return path;

  // Backend course URLs → role-appropriate training route.
  if (path === "/courses") {
    return isAdmin
      ? `/${locale}/admin/training`
      : `/${locale}/employee/training`;
  }
  if (path.startsWith("/courses/")) {
    const rest = path.slice("/courses".length);
    return isAdmin
      ? `/${locale}/admin/training${rest}`
      : `/${locale}/employee/training${rest}`;
  }

  // Procedure URLs → keep admins/managers/supervisors inside AdminShell.
  if (path === "/procedures") {
    return isAdmin ? `/${locale}/admin/library` : `/${locale}/procedures`;
  }
  if (path.startsWith("/procedures/")) {
    const rest = path.slice("/procedures".length);
    return isAdmin
      ? `/${locale}/admin/library${rest}`
      : `/${locale}/procedures${rest}`;
  }

  return `/${locale}${path}`;
}
