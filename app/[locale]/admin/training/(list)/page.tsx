import * as React from "react";
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisorPortalLocked } from "@/lib/supervisor-portal";
import { TrainingCourseExplorer } from "../training-course-explorer";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminTrainingPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  let isLocked = false;
  try {
    const { employee: me } = await fetchMe(cookieHeader);
    if (me && isSupervisorPortalLocked(me)) {
      // We can't redirect here because we want to show blurred content
      // Instead, we pass the lock state to the component
      isLocked = true;
    }
  } catch {
    // fallback
  }

  return (
    <div className="mx-auto max-w-page space-y-6">
      <TrainingCourseExplorer locale={locale} isLocked={isLocked} />
    </div>
  );
}
