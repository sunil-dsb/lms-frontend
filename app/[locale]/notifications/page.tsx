"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  resolveNotificationHref,
  type NotificationItem,
} from "@/lib/api/notifications";
import { useMe } from "@/services/auth/hooks";
import { canAccessAdminPortal } from "@/lib/rbac";
import { Pagination } from "@/components/ui/pagination";
import { LuLoader } from "react-icons/lu";

const PAGE_SIZE = 15;

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

type NotificationActionKey =
  | "actionStartCourse"
  | "actionViewCourse"
  | "actionViewCourses"
  | "actionReview"
  | "actionViewPromo"
  | "actionViewTeam"
  | "actionViewEmployees";

function getActionLabelKey(type: string): NotificationActionKey | null {
  if (
    type === "course_assigned" ||
    type === "course_due_soon" ||
    type === "course_overdue"
  ) {
    return "actionStartCourse";
  }
  if (
    type === "course_created" ||
    type === "course_updated" ||
    type === "course_completed"
  ) {
    return "actionViewCourse";
  }
  if (type === "course_archived") return "actionViewCourses";
  if (type.startsWith("procedure_")) return "actionReview";
  if (type === "promo_announcement") return "actionViewPromo";
  if (
    type === "employee_joined" ||
    type === "employee_updated" ||
    type === "employee_role_changed"
  ) {
    return "actionViewTeam";
  }
  if (type === "invite_pending") return "actionViewEmployees";
  if (type === "supervisor_unlocked") return "actionViewTeam";
  return null;
}

function getTypeIcon(type: string): string {
  if (type.startsWith("course_")) return "🎓";
  if (type.startsWith("procedure_")) return "📋";
  if (type === "promo_announcement") return "📣";
  if (type === "supervisor_unlocked") return "🔓";
  return "👥";
}

export default function NotificationsPage() {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const router = useRouter();
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale || "en";
  const queryClient = useQueryClient();
  const tNotifications = useTranslations("employee.notifications");
  const { employee } = useMe();
  const isAdmin = canAccessAdminPortal(employee?.role);

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", { limit: 100 }],
    queryFn: () => fetchNotifications({ limit: 100 }),
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const allItems = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const filtered =
    tab === "unread" ? allItems.filter((i) => !i.isRead) : allItems;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const todayItems = pageItems.filter((i) => isToday(i.createdAt));
  const earlierItems = pageItems.filter((i) => !isToday(i.createdAt));

  function handleItemClick(item: NotificationItem) {
    if (!item.isRead) {
      markReadMutation.mutate(item.id);
    }
    const target = resolveNotificationHref(item.actionUrl, locale, isAdmin);
    if (target) router.push(target);
  }

  function renderRow(item: NotificationItem) {
    const actionKey = getActionLabelKey(item.type);
    const actionLabel = actionKey ? tNotifications(actionKey) : null;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleItemClick(item)}
        className={`flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-[var(--color-panel)] ${
          !item.isRead ? "bg-[var(--color-panel)]" : ""
        }`}
      >
        <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-bg)] text-base">
          {getTypeIcon(item.type)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--color-ink)]">
              {item.title}
            </span>
            {!item.isRead && (
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--color-brand-600)]" />
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--color-ink-2)]">
            {item.message}
          </p>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="text-[var(--color-ink-2)]">
              {formatRelativeTime(item.createdAt)}
            </span>
            {actionLabel && (
              <span className="font-medium text-[var(--color-brand-600)]">
                {actionLabel}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  return (
    <div
      className={
        isAdmin
          ? "mx-auto w-full max-w-page space-y-6 pb-12"
          : "mx-auto w-full max-w-doc px-4 py-6 pb-20"
      }
    >
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line-2)] bg-[var(--color-surface)]">
        <div className="flex items-center justify-between px-4 pt-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Back"
              className="flex size-8 items-center justify-center rounded-full text-[var(--color-ink)] hover:bg-[var(--color-panel)]"
            >
              ‹
            </button>
            <h1 className="text-lg font-semibold text-[var(--color-ink)]">
              Notifications
            </h1>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllMutation.isPending}
              aria-busy={markAllMutation.isPending || undefined}
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-brand-600)] hover:underline disabled:opacity-50"
            >
              {markAllMutation.isPending ? (
                <LuLoader className="size-3 animate-spin" aria-hidden="true" />
              ) : null}
              {markAllMutation.isPending ? "Marking…" : "Mark all read"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 border-b border-[var(--color-line)] px-4 py-4">
          <button
            type="button"
            onClick={() => {
              setTab("all");
              setPage(1);
            }}
            className={`rounded-full px-4 py-1 text-xs font-medium transition ${
              tab === "all"
                ? "bg-[var(--color-ink)] text-[var(--color-bg)]"
                : "border border-[var(--color-line)] text-[var(--color-ink-2)]"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("unread");
              setPage(1);
            }}
            className={`rounded-full px-4 py-1 text-xs font-medium transition ${
              tab === "unread"
                ? "bg-[var(--color-ink)] text-[var(--color-bg)]"
                : "border border-[var(--color-line)] text-[var(--color-ink-2)]"
            }`}
          >
            Unread · {unreadCount}
          </button>
        </div>

        <div className="divide-y divide-[var(--color-line)]">
          {isLoading ? (
            <div className="px-4 py-10 text-center text-sm text-[var(--color-ink-2)]">
              Loading notifications...
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[var(--color-ink-2)]">
              No notifications yet.
            </div>
          ) : (
            <>
              {todayItems.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-2)]">
                    Today
                  </div>
                  <div className="divide-y divide-[var(--color-line)]">
                    {todayItems.map(renderRow)}
                  </div>
                </div>
              )}
              {earlierItems.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-2)]">
                    Earlier
                  </div>
                  <div className="divide-y divide-[var(--color-line)]">
                    {earlierItems.map(renderRow)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {filtered.length > PAGE_SIZE && (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          isEs={locale === "es"}
          itemLabel={locale === "es" ? "notificaciones" : "notifications"}
        />
      )}
    </div>
  );
}
