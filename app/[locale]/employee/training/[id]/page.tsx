import * as React from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ApiException, fetchMe } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";
import { fetchProcedureById } from "@/services/library/api";
import {
  fetchEmployeeQuiz,
  fetchMyTrainingCourse,
} from "@/services/courses/api";
import type { Employee, Procedure, TrainingAssignment } from "@/lib/types";
import {
  getCourseChaptersViewData,
  getChapterDetail,
  registerCourseChapters,
  type ChapterDefinition,
} from "@/lib/course-chapters-data";
import { CourseChaptersView } from "./components/course-chapters-view";
import { EmployeeCourseViewWrapper } from "./components/employee-course-view-wrapper";
import { ChapterLearnView } from "./components/chapter-learn-view";
import { ChapterQuizView } from "./components/chapter-quiz-view";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ chapter?: string; mode?: string }>;
}

export const dynamic = "force-dynamic";

function isUuid(val: string | null | undefined): boolean {
  if (!val) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val,
  );
}

interface CoursePageOptions {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ chapter?: string; mode?: string }>;
  routeBase?: "employee" | "admin";
}

export async function renderTrainingCoursePage({
  params,
  searchParams,
  routeBase = "employee",
}: CoursePageOptions): Promise<React.ReactElement> {
  const { locale, id } = await params;
  const resolvedBasePath =
    routeBase === "admin"
      ? `/${locale}/admin/my-training/${id}`
      : `/${locale}/employee/training/${id}`;
  const resolvedBackHref =
    routeBase === "admin"
      ? `/${locale}/admin/my-training`
      : `/${locale}/employee/training`;
  const { chapter, mode } = await searchParams;
  setRequestLocale(locale);
  if (!isUuid(id)) notFound();

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  let currentEmployee: Employee | undefined = undefined;

  // Fetch both in parallel: the profile decides where a failed course lookup
  // should send the user. Leaders (supervisor/manager/admin) who are not
  // assigned to the course still get course notifications, but the employee
  // route would 404 for them — send them to the admin course view instead.
  const [trainingResult, meResult] = await Promise.allSettled([
    fetchMyTrainingCourse(id, cookieHeader),
    fetchMe(cookieHeader).catch(() => null),
  ]);

  currentEmployee =
    meResult.status === "fulfilled" ? meResult.value?.employee : undefined;

  if (trainingResult.status === "rejected") {
    const err = trainingResult.reason;
    if (err instanceof ApiException && err.status === 401) {
      redirect(`/${locale}/login`);
    }
    if (
      err instanceof ApiException &&
      (err.status === 403 || err.status === 404) &&
      currentEmployee &&
      canAccessAdminPortal(currentEmployee.role)
    ) {
      if (
        currentEmployee.role === "supervisor" &&
        !currentEmployee.supervisorPortalUnlocked
      ) {
        redirect(`/${locale}/admin/my-training`);
      }
      redirect(
        `/${locale}/admin/training/${id}${chapter ? `?chapter=${chapter}` : ""}${mode ? `&mode=${mode}` : ""}`,
      );
    }
    if (err instanceof ApiException && err.status === 403) {
      redirect(`/${locale}/employee/home`);
    }
    if (err instanceof ApiException && err.status === 404) notFound();
    console.error("Could not fetch assigned course from backend:", err);
    throw err;
  }

  const employeeTraining = trainingResult.value;
  const backendCourse = employeeTraining.course;
  if (!backendCourse || backendCourse.chapters.length === 0) notFound();

  const course = {
    id: backendCourse.id,
    slug: backendCourse.id,
    titleEn: backendCourse.titleEn,
    titleEs: backendCourse.titleEs,
    purposeEn: backendCourse.purposeEn,
    purposeEs: backendCourse.purposeEs,
    version: backendCourse.version ?? 1,
    contentRevision: backendCourse.contentRevision ?? 1,
    changeSummaryEn: backendCourse.changeSummaryEn,
    changeSummaryEs: backendCourse.changeSummaryEs,
    status: "published" as any,
    createdAt: employeeTraining.assignment.assignedAt,
    updatedAt: employeeTraining.assignment.assignedAt,
    attachedToTraining: true,
    chapterCount: backendCourse.chapters.length,
  } as unknown as Procedure;

  const chapterDefs: ChapterDefinition[] = backendCourse.chapters.map((ch) => ({
    id: ch.id,
    number: ch.number,
    titleEn: ch.titleEn,
    titleEs: ch.titleEs,
    contentEn: ch.subtitleEn || "",
    contentEs: ch.subtitleEs || "",
    blocks: (ch.blocks as any[]) || [],
    previousBlocks: employeeTraining.assignment.hasUnreviewedChanges
      ? (ch.previousBlocks as any[]) || null
      : null,
    contentRevision: ch.contentRevision ?? 1,
    procedureId: ch.procedureId ?? undefined,
    quizId: ch.quizId ?? undefined,
    quizQuestionsCount: ch.quizQuestionsCount,
    updatedAt: ch.updatedAt,
    quiz: (ch.quiz as any) ?? null,
    minCorrectAnswers: ch.minCorrectAnswers ?? undefined,
  }));
  registerCourseChapters(backendCourse.id, chapterDefs);

  const chapterIndex = backendCourse.chapters.findIndex(
    (item) => item.id === employeeTraining.assignment.currentChapterId,
  );
  const completedChapterIds = employeeTraining.assignment.courseCompletedAt
    ? backendCourse.chapters.map((item) => item.id)
    : backendCourse.chapters
        .slice(0, Math.max(chapterIndex, 0))
        .map((item) => item.id);
  const assignment = {
    id: employeeTraining.assignment.id,
    courseId: backendCourse.id,
    employeeId: "",
    assignedAt: employeeTraining.assignment.assignedAt,
    dueAt: employeeTraining.assignment.dueDate,
    status: employeeTraining.assignment.status,
    completedStepIds: completedChapterIds,
    quizPassedAt: employeeTraining.assignment.courseCompletedAt,
    acknowledgedAt: null,
    needsRetake: employeeTraining.assignment.needsRetake ?? false,
    completedVersion: employeeTraining.assignment.completedVersion ?? null,
    reviewedRevision: employeeTraining.assignment.reviewedRevision ?? 1,
    hasUnreviewedChanges:
      employeeTraining.assignment.hasUnreviewedChanges === true,
    reassignedAt: employeeTraining.assignment.reassignedAt ?? null,
  } as TrainingAssignment;

  const isEs = locale === "es";
  const courseTitle =
    (isEs
      ? course.titleEs || course.titleEn
      : course.titleEn || course.titleEs) || course.slug;

  const chapterNumber = chapter ? parseInt(chapter, 10) : null;

  if (
    chapterNumber &&
    !employeeTraining.course.chapters.some(
      (item) => item.number === chapterNumber,
    )
  ) {
    notFound();
  }

  // 1. Chapter Quiz View: matches reference Image 2
  if (chapterNumber && !isNaN(chapterNumber) && mode === "quiz") {
    const chapterDetail = getChapterDetail(id, chapterNumber, locale);
    let chapterQuiz = chapterDetail.quiz;

    if (chapterDetail.quizId) {
      try {
        const loadedQuiz = await fetchEmployeeQuiz(
          chapterDetail.quizId,
          cookieHeader,
        );
        if (loadedQuiz?.questions?.length) {
          chapterQuiz = {
            id: loadedQuiz.id || chapterDetail.quizId,
            attached: true,
            questions: loadedQuiz.questions,
            minCorrectAnswers:
              chapterDetail.minCorrectAnswers ?? loadedQuiz.minCorrectAnswers,
          } as any;
        }
      } catch (err) {
        console.warn("Could not load chapter quiz from backend:", err);
      }
    }

    // If chapter doesn't have an inline quiz, resolve from linked procedure
    if ((!chapterQuiz || !chapterQuiz.questions?.length) && chapterDetail) {
      const procId = chapterDetail.procedureId || chapterDetail.procedureSlug;

      if (procId) {
        try {
          const { fetchProcedureById } = await import("@/services/library/api");
          const proc = await fetchProcedureById(procId, true);
          if (proc?.quizId) {
            const loadedQuiz = await fetchEmployeeQuiz(
              proc.quizId,
              cookieHeader,
            );
            if (loadedQuiz?.questions?.length) {
              chapterQuiz = {
                id: loadedQuiz.id || proc.quizId,
                attached: true,
                questions: loadedQuiz.questions,
                minCorrectAnswers:
                  chapterDetail.minCorrectAnswers ??
                  Math.max(1, Math.ceil(loadedQuiz.questions.length * 0.7)),
              };
            }
          }
        } catch {
          // fallback
        }
      }
    }

    // Prefer chapter/linked procedure quiz questions, otherwise course quizId or fallback
    const questions =
      chapterQuiz?.questions && chapterQuiz.questions.length > 0
        ? chapterQuiz.questions
        : [];
    if (questions.length === 0) {
      // If chapter has no quiz questions, advance directly to next chapter or course overview
      if (chapterNumber < chapterDetail.totalChapters) {
        redirect(`${resolvedBasePath}?chapter=${chapterNumber + 1}`);
      } else {
        redirect(resolvedBasePath);
      }
    }

    const minCorrectAnswers =
      chapterDetail.minCorrectAnswers ??
      chapterQuiz?.minCorrectAnswers ??
      Math.max(1, Math.ceil(questions.length * 0.7));

    const currentChapterObj = employeeTraining.course.chapters.find(
      (item) => item.number === chapterNumber,
    );
    const isCurrentChapterCompleted =
      Boolean(employeeTraining.assignment.courseCompletedAt) ||
      (currentChapterObj
        ? completedChapterIds.includes(currentChapterObj.id)
        : false);

    return (
      <ChapterQuizView
        basePath={resolvedBasePath}
        sidebarOffsetPx={routeBase === "admin" ? 280 : 0}
        courseId={id}
        chapterId={currentChapterObj?.id}
        quizId={
          chapterQuiz?.id ||
          chapterDetail?.quizId ||
          (currentChapterObj as any)?.quizId
        }
        courseTitle={courseTitle}
        chapterNumber={chapterNumber}
        totalChapters={chapterDetail.totalChapters}
        locale={locale}
        questions={questions}
        minCorrectAnswers={minCorrectAnswers}
        isCompleted={isCurrentChapterCompleted}
        employee={currentEmployee}
      />
    );
  }

  // 2. Chapter Learn View: matches reference Image 1
  if (chapterNumber && !isNaN(chapterNumber)) {
    const chapterDetail = getChapterDetail(id, chapterNumber, locale);
    const currentChapterObj = employeeTraining.course.chapters.find(
      (item) => item.number === chapterNumber,
    );

    const hasQuiz =
      typeof (currentChapterObj as any)?.quizQuestionsCount === "number"
        ? (currentChapterObj as any).quizQuestionsCount > 0
        : Boolean(
            ((currentChapterObj as any)?.quiz?.questions &&
              (currentChapterObj as any).quiz.questions.length > 0) ||
            chapterDetail.quiz?.questions?.length,
          );

    // Check if blocks already contain linked_procedures — if so, use blocks directly
    // (BlockRenderer will handle rendering all procedure IDs in the block)
    const hasLinkedProceduresBlock = (chapterDetail.blocks ?? []).some(
      (b: any) =>
        b.kind === "linked_procedures" &&
        Array.isArray(b.procedureIds) &&
        b.procedureIds.length > 0,
    );

    let linkedProcedure = null;

    // Only fetch a single procedure when there's exactly one and no linked_procedures block
    const linkedProcedureId =
      chapterDetail.procedureId || chapterDetail.procedureSlug;
    if (!hasLinkedProceduresBlock && linkedProcedureId) {
      try {
        linkedProcedure = await fetchProcedureById(
          linkedProcedureId,
          false,
          cookieHeader,
          id,
        );
      } catch (err) {
        console.warn("Could not load live procedure from API:", err);
      }
    }

    return (
      <ChapterLearnView
        basePath={resolvedBasePath}
        sidebarOffsetPx={routeBase === "admin" ? 280 : 0}
        courseId={id}
        trainingCourseId={id}
        chapterId={currentChapterObj?.id}
        courseTitle={courseTitle}
        chapterNumber={chapterNumber}
        totalChapters={chapterDetail.totalChapters}
        chapterTitle={chapterDetail.title}
        chapterSubtitle={chapterDetail.subtitle}
        locale={locale}
        blocks={chapterDetail.blocks}
        previousBlocks={chapterDetail.previousBlocks}
        procedure={linkedProcedure}
        hasQuiz={hasQuiz}
        employee={currentEmployee}
        isCourseCompleted={Boolean(
          employeeTraining.assignment.courseCompletedAt,
        )}
      />
    );
  }

  // 3. Default View: Course Chapters Overview matching reference Image 0
  const chaptersViewData = getCourseChaptersViewData(
    course,
    assignment,
    locale,
  );

  return (
    <EmployeeCourseViewWrapper
      initialData={chaptersViewData}
      locale={locale}
      employee={currentEmployee}
      basePath={resolvedBasePath}
      backHref={resolvedBackHref}
      sidebarOffsetPx={routeBase === "admin" ? 280 : 0}
    />
  );
}

export default async function EmployeeTrainingCoursePage(
  props: PageProps,
): Promise<React.ReactElement> {
  return renderTrainingCoursePage({ ...props, routeBase: "employee" });
}
