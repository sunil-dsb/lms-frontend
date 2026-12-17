import type { ReactNode } from "react";
import * as React from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { logout } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";
import { EmployeeTopBarClient } from "@/components/employee/employee-top-bar-client";
import { EmployeeTabBarFooter } from "@/components/employee/tab-bar-footer";

async function EmployeeAuthGuard({
  locale,
}: {
  locale: string;
}): Promise<null> {
  const cookieStore = await cookies();
  const hasSession =
    cookieStore.get("lms_token") ??
    cookieStore.get("better-auth.session_token");
  if (!hasSession) redirect(`/${locale}/login`);

  try {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
      "http://localhost:8000";
    const token = cookieStore.get("lms_token")?.value;
    const meRes = await fetch(`${apiBase}/api/v1/auth/me`, {
      headers: {
        cookie: cookieStore.toString(),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    });
    if (meRes.ok) {
      const meJson = (await meRes.json()) as {
        data?: { employee?: { profileCompleted?: boolean; role?: string } };
      };
      if (meJson.data?.employee?.profileCompleted === false) {
        redirect(`/${locale}/complete-profile`);
      }
      if (canAccessAdminPortal(meJson.data?.employee?.role)) {
        redirect(`/${locale}/admin`);
      }
    }
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      String((err as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
    ) {
      throw err;
    }
  }

  return null;
}

export default async function EmployeeLayout({
  children,
  params,
}: EmployeeLayoutProps): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);

  async function signOut(): Promise<void> {
    "use server";
    await logout();
    redirect(`/${locale}/login`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)]">
      <React.Suspense fallback={null}>
        <EmployeeAuthGuard locale={locale} />
      </React.Suspense>
      <EmployeeTopBarClient
        locale={locale}
        signOutAction={signOut}
        loginHref={`/${locale}/login`}
      />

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
