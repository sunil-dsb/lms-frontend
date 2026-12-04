import axios from "axios";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000";

const client = axios.create({
  baseURL: `${API_BASE}/v1/notifications`,
  withCredentials: true,
});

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
  const res = await client.get<{
    success: boolean;
    data: NotificationListResponse;
  }>("/", { params });
  return res.data.data;
}

export async function markNotificationRead(id: string): Promise<void> {
  await client.patch(`/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await client.patch("/read-all");
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const res = await client.get<{
    success: boolean;
    data: NotificationPreferences;
  }>("/preferences");
  return res.data.data;
}

export async function updateNotificationPreferences(
  data: Partial<Omit<NotificationPreferences, "userId">>,
): Promise<NotificationPreferences> {
  const res = await client.put<{
    success: boolean;
    data: NotificationPreferences;
  }>("/preferences", data);
  return res.data.data;
}
