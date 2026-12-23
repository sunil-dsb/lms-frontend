import type { ReactNode } from "react";
import * as React from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { fetchMe, listLocations } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";
import { AdminShell } from "../admin/admin-shell";
import { EmployeeTopBarClient } from "@/components/employee/employee-top-bar-client";
import { EmployeeTabBarFooter } from "@/components/employee/tab-bar-footer";

interface NotificationsLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Renders Notifications inside the viewer's own shell:
 * - Admin / Manager / Supervisor → full AdminShell with sidebar
 * - Employee → EmployeeTopBarClient + bottom tab bar
 */
export default async function NotificationsLayout({
  children,
  params,
}: NotificationsLayoutProps): Promise<React.ReactElement> {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [meRes, locRes] = await Promise.allSettled([
    fetchMe(cookieHeader),
    listLocations(cookieHeader),
  ]);

  if (meRes.status === "rejected") {
    redirect(`/${locale}/login?reason=session`);
  }

  const employee = meRes.value.employee;

  if (canAccessAdminPortal(employee.role)) {
    let workspace = "";
    if (locRes.status === "fulfilled") {
      const { locations } = locRes.value;
      workspace =
        (locations.find((l) => l.id === employee.locationId) ?? locations[0])
          ?.name ?? "";
    }

    return (
      <AdminShell
        locale={locale}
        employee={{
          id: employee.id,
          name: employee.name,
          role: employee.role,
          supervisorPortalUnlocked: employee.supervisorPortalUnlocked,
        }}
        workspace={workspace}
      >
        {children}
      </AdminShell>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)]">
      <EmployeeTopBarClient locale={locale} loginHref={`/${locale}/login`} />
      <div className="flex-1 w-full min-h-0">{children}</div>
      <EmployeeTabBarFooter />
    </div>
  );
}
