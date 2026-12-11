import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisorPortalLocked } from "@/lib/supervisor-portal";

interface EmployeesGateLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * My Team lives under /admin/employees. Locked supervisors are sent back to
 * My Training instead of seeing the team list, detail pages or invite flows.
 */
export default async function EmployeesGateLayout({
  children,
  params,
}: EmployeesGateLayoutProps): Promise<ReactNode> {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const me = await fetchMe(cookieHeader).catch(() => null);
  if (me && isSupervisorPortalLocked(me.employee)) {
    redirect(`/${locale}/admin/my-training`);
  }

  return children;
}
