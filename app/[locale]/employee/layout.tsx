import type { ReactNode } from "react";
import * as React from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";
import { EmployeeTopBarClient } from "@/components/employee/employee-top-bar-client";
import { EmployeeTabBarFooter } from "@/components/employee/tab-bar-footer";

async function EmployeeAuthGuard({
  locale,
}: {
  locale: string;
}): Promise<null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const me = await fetchMe(cookieHeader).catch(() => null);
  if (!me) {
    redirect(`/${locale}/login?reason=session`);
  }

  const { employee } = me;
  if (employee.profileCompleted === false) {
    redirect(`/${locale}/complete-profile`);
  }
  if (canAccessAdminPortal(employee.role)) {
    redirect(`/${locale}/admin`);
  }

  return null;
}

export default async function EmployeeLayout({
  children,
  params,
}: EmployeeLayoutProps): Promise<React.ReactElement> {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)]">
      <React.Suspense fallback={null}>
        <EmployeeAuthGuard locale={locale} />
      </React.Suspense>
      <EmployeeTopBarClient locale={locale} loginHref={`/${locale}/login`} />

      {/* A div, not a second <main>: the page inside brings its own, and a document
          has one main. The page also brings its own padding and its own reading
          column, so this one only has to fill the height. */}
      <div className="flex-1 w-full min-h-0">{children}</div>
      <EmployeeTabBarFooter />
    </div>
  );
}

interface EmployeeLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}
