"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { useMe } from "@/services/auth/hooks";
import { isEmployee, isSupervisor } from "@/lib/rbac";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences as PrefsType,
} from "@/lib/api/notifications";

type ToggleKey = keyof Omit<PrefsType, "userId" | "digestFrequency">;

/** Pill switch matching the top-bar dark-mode toggle (tokens, dark-safe). */
function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}): React.ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
      style={{
        width: "40px",
        height: "22px",
        padding: "2px",
        backgroundColor: checked
          ? "var(--color-brand-600)"
          : "var(--color-panel-2)",
        borderColor: checked ? "var(--color-brand-600)" : "var(--color-line-2)",
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block rounded-full bg-white shadow-sm transition-transform"
        style={{
          width: "16px",
          height: "16px",
          transform: checked ? "translateX(18px)" : "translateX(0)",
        }}
      />
    </button>
  );
}

export function NotificationPreferences() {
  const t = useTranslations("employee");
  const queryClient = useQueryClient();
  const { employee: me } = useMe();

  const {
    data: prefs,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: fetchNotificationPreferences,
  });

  const mutation = useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: (updated) => {
      queryClient.setQueryData(["notification-preferences"], updated);
    },
    onError: () => {
      toast.error(t("notifications.prefs.saveFailed"));
    },
  });

  function toggle(key: ToggleKey) {
    if (!prefs) return;
    mutation.mutate({ [key]: !prefs[key] });
  }

  if (isLoading) {
    return (
      <div
        className="rounded-xl border p-6 text-sm"
        style={{
          borderColor: "var(--color-line-2)",
          backgroundColor: "var(--color-surface)",
          color: "var(--color-ink-2)",
        }}
      >
        {t("notifications.prefs.loading")}
      </div>
    );
  }

  if (isError || !prefs) {
    return (
      <div
        className="rounded-xl border p-6 text-sm"
        style={{
          borderColor: "var(--color-line-2)",
          backgroundColor: "var(--color-surface)",
          color: "var(--color-bad)",
        }}
      >
        {t("notifications.prefs.loadFailed")}
      </div>
    );
  }

  const channels: Array<{ key: ToggleKey; label: string }> = [
    { key: "channelInApp", label: t("notifications.prefs.inApp") },
    { key: "channelEmail", label: t("notifications.prefs.email") },
  ];

  const employeeOnly = isEmployee(me?.role);
  // Supervisors can assign courses but cannot create them, so "created" is
  // not part of the notifications they receive.
  const canCreateCourses = !employeeOnly && !isSupervisor(me?.role);
  const categories: Array<{ key: ToggleKey; label: string }> = [
    {
      key: "courseNotifications",
      label: canCreateCourses
        ? t("notifications.prefs.courses")
        : t("notifications.prefs.coursesEmployee"),
    },
    {
      key: "procedureNotifications",
      label: t("notifications.prefs.procedures"),
    },
    ...(employeeOnly
      ? []
      : [
          {
            key: "teamNotifications" as const,
            label: t("notifications.prefs.team"),
          },
        ]),
    { key: "promoNotifications", label: t("notifications.prefs.promos") },
  ];

  function renderRows(rows: Array<{ key: ToggleKey; label: string }>) {
    return rows.map((row) => (
      <label
        key={row.key}
        className="flex cursor-pointer items-center justify-between gap-4"
      >
        <span className="text-sm" style={{ color: "var(--color-ink-2)" }}>
          {row.label}
        </span>
        <Switch
          checked={Boolean(prefs?.[row.key])}
          onChange={() => toggle(row.key)}
          label={row.label}
        />
      </label>
    ));
  }

  return (
    <div
      className="space-y-6 rounded-xl border p-6"
      style={{
        borderColor: "var(--color-line-2)",
        backgroundColor: "var(--color-surface)",
      }}
    >
      <div>
        <h2
          className="text-lg font-semibold"
          style={{ color: "var(--color-ink)" }}
        >
          {t("notifications.prefs.title")}
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--color-ink-2)" }}>
          {t("notifications.prefs.subtitle")}
        </p>
      </div>

      <div
        className="space-y-4 border-t pt-4"
        style={{ borderColor: "var(--color-line)" }}
      >
        <h3
          className="text-sm font-medium"
          style={{ color: "var(--color-ink)" }}
        >
          {t("notifications.prefs.channels")}
        </h3>
        {renderRows(channels)}
      </div>

      <div
        className="space-y-4 border-t pt-4"
        style={{ borderColor: "var(--color-line)" }}
      >
        <h3
          className="text-sm font-medium"
          style={{ color: "var(--color-ink)" }}
        >
          {t("notifications.prefs.categories")}
        </h3>
        {renderRows(categories)}
      </div>
    </div>
  );
}
