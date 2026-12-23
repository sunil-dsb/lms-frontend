import type { ReactNode } from "react";
import * as React from "react";
import { setRequestLocale } from "next-intl/server";
import { EmployeeTopBarClient } from "@/components/employee/employee-top-bar-client";

export default async function CompleteProfileLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)]">
      <EmployeeTopBarClient locale={locale} loginHref={`/${locale}/login`} />
      <div className="flex-1">{children}</div>
    </div>
  );
}
