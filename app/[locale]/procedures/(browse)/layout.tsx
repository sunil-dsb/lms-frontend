import type { ReactNode } from "react";
import * as React from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { ApiException, fetchMe, listLocations, logout } from "@/lib/api";
import { readViewAs } from "@/lib/view-as-server";
import { AdminShell } from "@/app/[locale]/admin/admin-shell";
import { EmployeeTopBarClient } from "@/components/employee/employee-top-bar-client";
import { EmployeeTabBarFooter } from "@/components/employee/tab-bar-footer";
import ProceduresLoading from "./loading";

export const dynamic = "force-dynamic";

interface ProceduresLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

async function ProceduresAuthGuard({
  locale,
}: {
  locale: string;
}): Promise<null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  try {
    await fetchMe(cookieHeader);
  } catch (err) {
    if (
      err instanceof ApiException &&
      (err.status === 401 || err.code === "SESSION_INVALID")
    ) {
      redirect(`/${locale}/login`);
    }
  }
  return null;
}

async function AdminProceduresShell({
  children,
  locale,
  effectiveRole,
  signOut,
}: {
  children: ReactNode;
  locale: string;
  effectiveRole: "admin";
  signOut: () => Promise<void>;
}): Promise<React.ReactElement> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  let employee;
  try {
    const me = await fetchMe(cookieHeader);
    employee = me.employee;
  } catch (err) {
    if (
      err instanceof ApiException &&
      (err.status === 401 || err.code === "SESSION_INVALID")
    ) {
      redirect(`/${locale}/login`);
    }
    employee = {
      id: "emp-maria",
      name: "María González",
      role: "employee" as const,
      locationId: "loc-roma",
    };
  }

  let workspace = "";
  try {
    const { locations } = await listLocations(cookieHeader);
    workspace =
      (locations.find((l) => l.id === employee.locationId) ?? locations[0])
        ?.name ?? "";
  } catch {
    workspace = "";
  }

  return (
    <AdminShell
      locale={locale}
      employee={{ id: employee.id, name: employee.name, role: effectiveRole }}
      workspace={workspace}
      signOutAction={signOut}
    >
      {children}
    </AdminShell>
  );
}

export default async function ProceduresLayout({
  children,
  params,
}: ProceduresLayoutProps): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);

  const viewOverride = await readViewAs();
  const effectiveRole = viewOverride ?? "employee";

  async function signOut(): Promise<void> {
    "use server";
    await logout();
    redirect(`/${locale}/login`);
  }

  if (effectiveRole === "admin") {
    return (
      <React.Suspense fallback={<ProceduresLoading />}>
        <AdminProceduresShell
          locale={locale}
          effectiveRole="admin"
          signOut={signOut}
        >
          {children}
        </AdminProceduresShell>
      </React.Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)]">
      <React.Suspense fallback={null}>
        <ProceduresAuthGuard locale={locale} />
      </React.Suspense>
      <EmployeeTopBarClient
        locale={locale}
        signOutAction={signOut}
        loginHref={`/${locale}/login`}
      />
      <div className="flex-1">{children}</div>
      <EmployeeTabBarFooter />
    </div>
  );
}
