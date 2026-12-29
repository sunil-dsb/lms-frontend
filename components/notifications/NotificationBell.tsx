"use client";

import { useState, useRef, useEffect } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/services/auth/hooks";
import { canAccessAdminPortal, isSupervisor } from "@/lib/rbac";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  resolveNotificationHref,
  type NotificationItem,
} from "@/lib/api/notifications";
import { LuLoader } from "react-icons/lu";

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

export function NotificationBell({
  locale: localeProp,
}: { locale?: string } = {}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { employee: me } = useMe();
  const isCompleteProfile = Boolean(pathname?.includes("/complete-profile"));
  const params = useParams<{ locale?: string }>();
  const locale = localeProp || params?.locale || "en";
  const queryClient = useQueryClient();
  const tNotifications = useTranslations("employee.notifications");

  const { data } = useQuery({
    queryKey: ["notifications", { limit: 20 }],
    queryFn: () => fetchNotifications({ limit: 20 }),
    refetchInterval: 30_000,
    enabled: !isCompleteProfile,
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

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const allItems = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const filtered =
    tab === "unread" ? allItems.filter((i) => !i.isRead) : allItems;
  const todayItems = filtered.filter((i) => isToday(i.createdAt));
  const earlierItems = filtered.filter((i) => !isToday(i.createdAt));

  function handleItemClick(item: NotificationItem) {
    if (!item.isRead) {
      markReadMutation.mutate(item.id);
    }
    setOpen(false);
    let target = resolveNotificationHref(
      item.actionUrl,
      locale,
      canAccessAdminPortal(me?.role),
    );
    if (
      target &&
      pathname.includes("/admin") &&
      target.startsWith(`/${locale}/employee/training/`)
    ) {
      const adminBase = isSupervisor(me?.role)
        ? `/${locale}/admin/my-training/`
        : `/${locale}/admin/training/`;
      target = target.replace(`/${locale}/employee/training/`, adminBase);
    } else if (
      target &&
      pathname.includes("/admin") &&
      target.startsWith(`/${locale}/procedures/`)
    ) {
      target = target.replace(
        `/${locale}/procedures/`,
        `/${locale}/admin/library/`,
      );
    }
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
        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[var(--color-panel)] ${
          !item.isRead ? "bg-[var(--color-panel)]" : ""
        }`}
      >
        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-bg)] text-sm">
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
          <p className="mt-1 line-clamp-2 text-xs text-[var(--color-ink-2)]">
            {item.message}
          </p>
          <div className="mt-1 flex items-center gap-3 text-xs">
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

  if (isCompleteProfile) {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="p-1 relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-panel)]"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-brand-600)] px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 z-50 overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[400px]">
          <div className="flex items-center justify-between px-4 pt-4">
            <span className="text-base font-semibold text-[var(--color-ink)]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                aria-busy={markAllMutation.isPending || undefined}
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-brand-600)] hover:underline disabled:opacity-50"
              >
                {markAllMutation.isPending ? (
                  <LuLoader
                    className="size-3 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                {markAllMutation.isPending ? "Marking…" : "Mark all read"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 border-b border-[var(--color-line)] px-4 py-3">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                tab === "all"
                  ? "bg-[var(--color-ink)] text-[var(--color-bg)]"
                  : "border border-[var(--color-line)] text-[var(--color-ink-2)]"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setTab("unread")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                tab === "unread"
                  ? "bg-[var(--color-ink)] text-[var(--color-bg)]"
                  : "border border-[var(--color-line)] text-[var(--color-ink-2)]"
              }`}
            >
              Unread · {unreadCount}
            </button>
          </div>

          <div className="max-h-[min(24rem,calc(100dvh-11rem))] divide-y divide-[var(--color-line)] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[var(--color-ink-2)]">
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

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push(`/${locale}/notifications`);
            }}
            className="block w-full border-t border-[var(--color-line)] py-3 text-center text-sm font-medium text-[var(--color-brand-600)] hover:bg-[var(--color-panel)]"
          >
            View all
          </button>
        </div>
      )}
    </div>
  );
}
