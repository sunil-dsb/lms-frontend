import * as React from "react";
import { setRequestLocale } from "next-intl/server";
import { fetchMe } from "@/lib/api";
import { isSupervisor } from "@/lib/rbac";
import { fetchTrainingProgress } from "@/lib/api/training-progress";
import { serverCookieHeader } from "@/lib/server-cookies";
import type { TrainingProgressData } from "@/lib/types";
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
  let isLocked = false;
  try {
    const { employee: me } = await fetchMe(cookieHeader);
    if (isSupervisor(me.role) && !me.supervisorPortalUnlocked) {
      isLocked = true;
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

  const demoData: TrainingProgressData = {
    summary: {
      completed: 18,
      inProgress: 7,
      overdue: 2,
      notStarted: 3,
      dueSoon: 2,
    },
    counts: { employees: 5, courses: 3 },
    employees: [
      {
        employeeId: "demo-employee-1",
        name: "Jordan Lee",
        email: "jordan@example.com",
        station: "Grill",
        coursesDone: 4,
        coursesTotal: 5,
        currentCourse: {
          id: "demo-food-safety",
          titleEn: "Food Safety Basics",
          titleEs: "Conceptos básicos de seguridad alimentaria",
        },
        currentChapter: 4,
        status: "in_progress",
      },
      {
        employeeId: "demo-employee-2",
        name: "Maya Patel",
        email: "maya@example.com",
        station: "Prep",
        coursesDone: 3,
        coursesTotal: 4,
        currentCourse: {
          id: "demo-knife-skills",
          titleEn: "Knife Skills",
          titleEs: "Habilidades con cuchillos",
        },
        currentChapter: 2,
        status: "due_soon",
      },
      {
        employeeId: "demo-employee-3",
        name: "Alex Rivera",
        email: "alex@example.com",
        station: "Front",
        coursesDone: 2,
        coursesTotal: 5,
        currentCourse: {
          id: "demo-allergen-awareness",
          titleEn: "Allergen Awareness",
          titleEs: "Conciencia sobre alérgenos",
        },
        currentChapter: 1,
        status: "overdue",
      },
      {
        employeeId: "demo-employee-4",
        name: "Sam Chen",
        email: "sam@example.com",
        station: "Dish",
        coursesDone: 5,
        coursesTotal: 5,
        currentCourse: null,
        currentChapter: null,
        status: "complete",
      },
      {
        employeeId: "demo-employee-5",
        name: "Taylor Morgan",
        email: "taylor@example.com",
        station: "Service",
        coursesDone: 0,
        coursesTotal: 3,
        currentCourse: {
          id: "demo-food-safety",
          titleEn: "Food Safety Basics",
          titleEs: "Conceptos básicos de seguridad alimentaria",
        },
        currentChapter: 1,
        status: "not_started",
      },
    ],
    courses: [
      {
        course: {
          id: "demo-food-safety",
          titleEn: "Food Safety Basics",
          titleEs: "Conceptos básicos de seguridad alimentaria",
        },
        peopleDone: 8,
        peopleTotal: 12,
        currentChapter: 3,
        status: "in_progress",
      },
      {
        course: {
          id: "demo-knife-skills",
          titleEn: "Knife Skills",
          titleEs: "Habilidades con cuchillos",
        },
        peopleDone: 6,
        peopleTotal: 9,
        currentChapter: 2,
        status: "due_soon",
      },
      {
        course: {
          id: "demo-allergen-awareness",
          titleEn: "Allergen Awareness",
          titleEs: "Conciencia sobre alérgenos",
        },
        peopleDone: 4,
        peopleTotal: 8,
        currentChapter: 1,
        status: "overdue",
      },
    ],
    pagination: { page: 1, limit: 10, total: 5, totalPages: 1 },
  };

  // Locked supervisors only get presentation data. Do not fetch real progress
  // on the server or let the client progress query run for this view.
  const displayData = isLocked
    ? demoData
    : (
        await fetchTrainingProgress(cookieHeader, {
          groupBy,
          status: status === "all" ? undefined : (status as any),
          page: 1,
          limit: 10,
          includeAssignments: false,
        })
      ).data;

  return (
    <div className="mx-auto max-w-page space-y-6 pb-12">
      <ProgressOverview
        locale={locale}
        data={displayData}
        isLocked={isLocked}
        initialStatus={status as any}
        initialGroupBy={groupBy}
      />
    </div>
  );
}
