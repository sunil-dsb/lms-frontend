import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";

interface TrainingGateLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Courses, course details, assignment screens and progress all live under
 * /admin/training.
 */
export default async function TrainingGateLayout({
  children,
  params,
}: TrainingGateLayoutProps): Promise<ReactNode> {
  const { locale } = await params;
  setRequestLocale(locale);

  return children;
}
