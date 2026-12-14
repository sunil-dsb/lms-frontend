import * as React from "react";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisorPortalLocked } from "@/lib/supervisor-portal";
import { AdminCourseView } from "./admin-course-view";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ chapter?: string; mode?: string }>;
}

export const dynamic = "force-dynamic";

export default async function AdminTrainingCoursePage({
  params,
  searchParams,
}: PageProps): Promise<React.ReactElement> {
  const { locale, id } = await params;
  const { chapter, mode } = await searchParams;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  let initialRole: string | undefined = undefined;
  let isLocked = false;
  try {
    const { employee } = await fetchMe(cookieHeader);
    initialRole = employee.role;
    isLocked = isSupervisorPortalLocked(employee);
  } catch {
    // fallback
  }

  const chapterNumber = chapter ? parseInt(chapter, 10) : null;

  return (
    <AdminCourseView
      locale={locale}
      courseId={id}
      chapterNumber={chapterNumber}
      mode={mode}
      initialRole={initialRole}
      isLocked={isLocked}
    />
  );
}
