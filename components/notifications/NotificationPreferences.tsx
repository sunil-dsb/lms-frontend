"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences as PrefsType,
} from "@/lib/api/notifications";

export function NotificationPreferences() {
  const queryClient = useQueryClient();

  const { data: prefs, isLoading } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: fetchNotificationPreferences,
  });

  const mutation = useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: (updated) => {
      queryClient.setQueryData(["notification-preferences"], updated);
    },
  });

  if (isLoading || !prefs) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
        Loading notification preferences...
      </div>
    );
  }

  function toggle(key: keyof Omit<PrefsType, "userId" | "digestFrequency">) {
    if (!prefs) return;
    mutation.mutate({ [key]: !prefs[key] });
  }

  return (
    <div className="space-y-6 rounded-xl border border-stone-200 bg-white p-6">
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Notification Preferences
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Choose how and when you want to be notified.
        </p>
      </div>

      <div className="space-y-4 border-t border-stone-100 pt-4">
        <h3 className="text-sm font-medium text-stone-900">Channels</h3>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">In-App Notifications</span>
          <input
            type="checkbox"
            checked={prefs.channelInApp}
            onChange={() => toggle("channelInApp")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">Email Notifications</span>
          <input
            type="checkbox"
            checked={prefs.channelEmail}
            onChange={() => toggle("channelEmail")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
      </div>

      <div className="space-y-4 border-t border-stone-100 pt-4">
        <h3 className="text-sm font-medium text-stone-900">Categories</h3>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">
            Courses (assigned, updated, due soon, overdue)
          </span>
          <input
            type="checkbox"
            checked={prefs.courseNotifications}
            onChange={() => toggle("courseNotifications")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">
            Procedures (published &amp; updated)
          </span>
          <input
            type="checkbox"
            checked={prefs.procedureNotifications}
            onChange={() => toggle("procedureNotifications")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">Team Updates</span>
          <input
            type="checkbox"
            checked={prefs.teamNotifications}
            onChange={() => toggle("teamNotifications")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm text-stone-700">
            Announcements &amp; Promos
          </span>
          <input
            type="checkbox"
            checked={prefs.promoNotifications}
            onChange={() => toggle("promoNotifications")}
            className="h-4 w-4 accent-[#d4472a]"
          />
        </label>
      </div>
    </div>
  );
}
