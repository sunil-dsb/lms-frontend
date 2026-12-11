import * as React from "react";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisor } from "@/lib/rbac";
import { fetchTrainingProgress } from "@/lib/api/training-progress";
import { serverCookieHeader } from "@/lib/server-cookies";
import { ProgressOverview } from "./components/progress-overview";

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string; groupBy?: string }>;
}

export default async function AdminTrainingProgressPage({
  params,
  searchParams,
}: PageProps): Promise<React.ReactElement> {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const validStatuses = [
    "all",
    "not_started",
    "in_progress",
    "due_soon",
    "complete",
    "overdue",
  ];
  const status =
    sp.status && validStatuses.includes(sp.status) ? sp.status : "all";
  const groupBy = sp.groupBy === "course" ? "course" : "employee";

  // Backend-backed: `fetchTrainingProgress` answers the shape of
  // GET /courses/admin/progress. The cookie header forwards the browser session
  // so the server-side call is authenticated.
  const cookieHeader = await serverCookieHeader();
  try {
    const { employee: me } = await fetchMe(cookieHeader);
    if (isSupervisor(me.role) && !me.supervisorPortalUnlocked) {
      redirect(`/${locale}/admin/my-training`);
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

  const { data } = await fetchTrainingProgress(cookieHeader, {
    groupBy,
    status: status === "all" ? undefined : (status as any),
    page: 1,
    limit: 10,
    includeAssignments: false,
  });

  return (
    <div className="mx-auto max-w-page space-y-6 pb-12">
      <ProgressOverview
        locale={locale}
        data={data}
        initialStatus={status as any}
        initialGroupBy={groupBy}
      />
    </div>
  );
}
