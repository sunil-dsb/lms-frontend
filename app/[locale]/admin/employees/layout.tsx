import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

interface EmployeesGateLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * My Team lives under /admin/employees.
 */
export default async function EmployeesGateLayout({
  children,
  params,
}: EmployeesGateLayoutProps): Promise<ReactNode> {
  const { locale } = await params;
  setRequestLocale(locale);

  return children;
}
