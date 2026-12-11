import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisorPortalLocked } from "@/lib/supervisor-portal";

interface TrainingGateLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Courses, course details, assignment screens and progress all live under
 * /admin/training. A supervisor who has not finished their own training is
 * redirected to My Training, even if they type the URL directly.
 */
export default async function TrainingGateLayout({
  children,
  params,
}: TrainingGateLayoutProps): Promise<ReactNode> {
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
