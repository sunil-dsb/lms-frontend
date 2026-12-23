"use client";

import * as React from "react";
import Link from "next/link";
import { LuPencil, LuUserPlus } from "react-icons/lu";
import type {
  Procedure,
  ProcedureBlock,
  ProcedureQuizQuestion,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { getQuizById } from "@/lib/api";
import {
  getCourseChaptersViewData,
  getChapterDetail,
  registerCourseChapters,
  calculateChapterEstimatedMinutes,
  type ChapterDefinition,
} from "@/lib/course-chapters-data";
import { useCourse, useCourseVersions } from "@/services/courses/hooks";
import { useChapter } from "@/services/chapters/hooks";
import { CourseDetailSkeleton } from "@/components/admin/training-courses-skeleton";
import { CourseChaptersView } from "@/app/[locale]/employee/training/[id]/components/course-chapters-view";
import { ChapterLearnView } from "@/app/[locale]/employee/training/[id]/components/chapter-learn-view";
import { ChapterQuizView } from "@/app/[locale]/employee/training/[id]/components/chapter-quiz-view";
import { useMe } from "@/services/auth/hooks";
import { canManageCourses } from "@/lib/rbac";
import type { BackendCourse } from "@/services/courses/types";
import { CourseAssignmentModal } from "../components/course-assignment-modal";
import { VersionSelector } from "@/components/admin/version-selector";

interface AdminCourseViewProps {
  locale: string;
  courseId: string;
  initialCourse?: Procedure;
  chapterNumber?: number | null;
  mode?: string | null;
  linkedProcedure?: Procedure | null;
  initialRole?: string;
  isLocked?: boolean;
}

function isQuestionAuthored(q: any): boolean {
  if (!q || typeof q !== "object") return false;
  const rawPrompt = q.prompt ?? q.question ?? q.title;
  const promptText =
    typeof rawPrompt === "string"
      ? rawPrompt.trim()
      : String(rawPrompt?.en ?? rawPrompt?.es ?? "").trim();

  const choices = q.choices;
  const hasChoices =
    Array.isArray(choices) &&
    choices.some((c: any) => {
      if (!c) return false;
      if (typeof c === "string") return c.trim().length > 0;
      const lbl = c.label ?? c.text;
      if (typeof lbl === "string") return lbl.trim().length > 0;
      return Boolean(
        String(lbl?.en ?? "").trim() || String(lbl?.es ?? "").trim(),
      );
    });

  return Boolean(promptText || hasChoices);
}

export function AdminCourseView({
  locale,
  courseId,
  initialCourse,
  chapterNumber,
  mode,
  linkedProcedure,
  initialRole,
  isLocked = false,
}: AdminCourseViewProps): React.ReactElement {
  const isEs = locale === "es";

  // --- 1. ALL HOOKS CALLED UNCONDITIONALLY AT THE TOP ---
  const {
    data: apiCourse,
    isLoading,
    isError,
  } = useCourse(courseId, !isLocked);

  // Hook to fetch specific chapter via API on chapter click
  const targetChapterParam = chapterNumber ? String(chapterNumber) : "";
  const { data: apiChapter, isLoading: isChapterLoading } = useChapter(
    targetChapterParam,
    courseId,
    !isLocked,
  );

  const [course, setCourse] = React.useState<Procedure | null>(
    initialCourse ?? null,
  );
  const [fetchedProcedure, setFetchedProcedure] =
    React.useState<Procedure | null>(null);
  const [localQuizQuestions, setLocalQuizQuestions] = React.useState<
    ProcedureQuizQuestion[] | null
  >(null);
  const [mounted, setMounted] = React.useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = React.useState(false);
  const [selectedCourse, setSelectedCourse] =
    React.useState<BackendCourse | null>(null);

  const { data: versions = [], isLoading: isLoadingVersions } =
    useCourseVersions(apiCourse?.rootCourseId || courseId, !isLocked);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const activeCourseData = selectedCourse ?? apiCourse;

  React.useEffect(() => {
    if (activeCourseData) {
      const proc = {
        id: activeCourseData.id,
        slug: activeCourseData.id,
        titleEn: activeCourseData.titleEn,
        titleEs: activeCourseData.titleEs,
        purposeEn: activeCourseData.purposeEn,
        purposeEs: activeCourseData.purposeEs,
        coverImage: activeCourseData.coverImage ?? null,
        version: activeCourseData.version ?? 1,
        changeSummaryEn: activeCourseData.changeSummaryEn,
        changeSummaryEs: activeCourseData.changeSummaryEs,
        status: activeCourseData.status as any,
        createdAt: activeCourseData.createdAt,
        updatedAt: activeCourseData.updatedAt,
        attachedToTraining: true,
        chapterCount: activeCourseData.chapters?.length ?? 0,
      } as unknown as Procedure;
      setCourse(proc);

      if (activeCourseData.chapters && activeCourseData.chapters.length > 0) {
        const chapterDefs: ChapterDefinition[] = activeCourseData.chapters.map(
          (ch) => ({
            id: ch.id,
            number: ch.number,
            titleEn: ch.titleEn,
            titleEs: ch.titleEs,
            contentEn: ch.subtitleEn || "",
            contentEs: ch.subtitleEs || "",
            blocks: (ch.blocks as any[]) || [],
            procedureId: ch.procedureId ?? undefined,
            quizId: ch.quizId ?? undefined,
            quiz: (ch.quiz as any) ?? null,
            minCorrectAnswers: ch.minCorrectAnswers ?? undefined,
            estimatedMinutes: calculateChapterEstimatedMinutes(ch),
          }),
        );
        registerCourseChapters(activeCourseData.id, chapterDefs);
      }
    }
  }, [activeCourseData]);

  React.useEffect(() => {
    if (chapterNumber && mode === "quiz") {
      const chapterDetail = getChapterDetail(courseId, chapterNumber, locale);
      if (!chapterDetail?.quiz?.questions?.length) {
        const procId =
          apiChapter?.procedureId ||
          chapterDetail?.procedureId ||
          chapterDetail?.procedureSlug;

        if (procId) {
          import("@/services/library/api")
            .then(({ fetchProcedureById }) =>
              fetchProcedureById(procId, true, undefined, courseId),
            )
            .then(async (proc) => {
              if (proc?.quizId) {
                const { fetchQuizById } = await import("@/lib/api/library");
                const loadedQuiz = await fetchQuizById(proc.quizId);
                if (loadedQuiz?.questions?.length) {
                  setLocalQuizQuestions(loadedQuiz.questions);
                }
              }
            })
            .catch(() => {});
        }
      }
    }
  }, [chapterNumber, mode, courseId, locale, apiChapter?.procedureId]);

  React.useEffect(() => {
    const chapterDetail = getChapterDetail(
      courseId,
      chapterNumber ?? 1,
      locale,
    );
    const blocks =
      (apiChapter?.blocks as ProcedureBlock[]) || chapterDetail.blocks;
    const hasLinkedProceduresBlock = (blocks ?? []).some(
      (b: any) =>
        b.kind === "linked_procedures" &&
        Array.isArray(b.procedureIds) &&
        b.procedureIds.length > 0,
    );

    // If blocks already contain linked_procedures, BlockRenderer handles them directly
    if (hasLinkedProceduresBlock) {
      return;
    }

    const procId =
      apiChapter?.procedureId ||
      chapterDetail?.procedureId ||
      chapterDetail?.procedureSlug;

    if (
      procId &&
      !linkedProcedure &&
      (!fetchedProcedure ||
        (fetchedProcedure.id !== procId && fetchedProcedure.slug !== procId))
    ) {
      import("@/services/library/api")
        .then(({ fetchProcedureById }) =>
          fetchProcedureById(procId, true, undefined, courseId),
        )
        .then((proc) => {
          if (proc) setFetchedProcedure(proc);
        })
        .catch(() => {});
    }
  }, [
    apiChapter?.blocks,
    apiChapter?.procedureId,
    linkedProcedure,
    courseId,
    chapterNumber,
    locale,
    fetchedProcedure,
  ]);

  const activeCourse = course ?? {
    id: courseId,
    slug: courseId.replace(/^course-/, ""),
    titleEn: "Course Preview",
    titleEs: "Vista previa del curso",
    purposeEn: "",
    purposeEs: "",
    category: null,
    status: "published" as const,
    bodyEn: { blocks: [] },
    bodyEs: { blocks: [] },
    createdBy: "admin-001",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    quizId: null,
    linkedTrainingId: null,
    quizMode: "training" as const,
    attachedToTraining: true,
    linkedSops: [],
  };

  const courseTitle =
    (isEs
      ? activeCourse.titleEs || activeCourse.titleEn
      : activeCourse.titleEn || activeCourse.titleEs) || activeCourse.slug;

  const basePath = `/${locale}/admin/training/${courseId}`;
  const backHref = `/${locale}/admin/training`;

  const { employee: me } = useMe();
  const effectiveRole = me?.role || initialRole;
  const canManage = canManageCourses(effectiveRole);

  // Default chapters view data (all chapters unlocked for admin inspection)
  const chaptersViewData = React.useMemo(() => {
    const raw = getCourseChaptersViewData(activeCourse, undefined, locale);
    return {
      ...raw,
      chapters: raw.chapters.map((ch) => ({
        ...ch,
        status: (ch.status === "locked" ? "active" : ch.status) as
          "active" | "complete" | "locked",
      })),
    };
  }, [activeCourse, locale]);

  // --- 2. CONDITIONAL RENDERING (ALL HOOKS HAVE COMPLETED) ---

  if (isLocked) {
    return (
      <div
        className="mx-auto max-w-page space-y-6 px-4 py-8 sm:px-6"
        style={{
          filter: "blur(4px)",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <div>
          <p className="text-sm font-medium text-[var(--color-ink-3)]">
            {isEs ? "Capacitación" : "Training"}
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--color-ink)]">
            {isEs
              ? "Conceptos básicos de seguridad alimentaria"
              : "Food Safety Basics"}
          </h1>
          <p className="mt-2 max-w-doc text-[var(--color-ink-2)]">
            {isEs
              ? "Aprende los fundamentos de seguridad e higiene alimentaria."
              : "Learn the fundamentals of food safety and hygiene."}
          </p>
        </div>
        <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5">
          {[
            "Safe food handling",
            "Personal hygiene",
            "Temperature control",
          ].map((title, index) => (
            <div
              key={title}
              className="flex items-center gap-4 rounded-md border border-[var(--color-line)] p-4"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-[var(--color-panel)] text-sm font-semibold">
                {index + 1}
              </span>
              <span className="font-medium text-[var(--color-ink)]">
                {isEs
                  ? [
                      "Manipulación segura",
                      "Higiene personal",
                      "Control de temperatura",
                    ][index]
                  : title}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Loading state when course is being fetched
  if (isLoading && !course) {
    return (
      <div className="pt-12 lg:pt-0">
        <CourseDetailSkeleton sidebarOffsetPx={280} />
      </div>
    );
  }

  // Not found state
  if (isError || (!isLoading && !course && !apiCourse)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
        <div className="mx-auto max-w-card space-y-4">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--color-ink)]">
            {isEs
              ? "Este curso no está disponible"
              : "This course isn’t available"}
          </h1>
          <p className="text-base text-[var(--color-ink-2)]">
            {isEs
              ? "Puede que se haya quitado o movido."
              : "It may have been removed or moved."}
          </p>
          <div className="pt-4">
            <Link
              href={`/${locale}/admin/training`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-brand-600)] px-5 py-3 text-sm font-semibold text-white shadow-e1 hover:bg-[var(--color-brand-hover)]"
            >
              {isEs ? "Volver a capacitación" : "Back to courses"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 1. Chapter Quiz View (Admin Preview)
  if (chapterNumber && !isNaN(chapterNumber) && mode === "quiz") {
    if (isChapterLoading && !apiChapter) {
      return (
        <div className="pt-12 lg:pt-0">
          <CourseDetailSkeleton sidebarOffsetPx={280} />
        </div>
      );
    }

    const chapterDetail = getChapterDetail(courseId, chapterNumber, locale);
    const courseChapter = apiCourse?.chapters?.find(
      (ch: any) =>
        ch.number === chapterNumber ||
        (apiChapter?.id && String(ch.id) === String(apiChapter.id)),
    );
    const chapterQuiz =
      apiChapter?.quiz || courseChapter?.quiz || chapterDetail.quiz;
    const quizId =
      apiChapter?.quizId || courseChapter?.quizId || chapterDetail?.quizId;
    const fallbackQuiz = quizId ? getQuizById(quizId) : null;
    const rawQuestions: ProcedureQuizQuestion[] =
      localQuizQuestions && localQuizQuestions.length > 0
        ? localQuizQuestions
        : chapterQuiz?.questions && chapterQuiz.questions.length > 0
          ? (chapterQuiz.questions as ProcedureQuizQuestion[])
          : fallbackQuiz?.questions && fallbackQuiz.questions.length > 0
            ? (fallbackQuiz.questions as ProcedureQuizQuestion[])
            : [];
    const questions = rawQuestions.filter(isQuestionAuthored);

    if (questions.length === 0) {
      return (
        <div className="pt-12 lg:pt-0">
          <main className="mx-auto w-full max-w-doc space-y-6 px-4 pt-8 text-center sm:px-6">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-panel)] p-8">
              <h2 className="font-[family-name:var(--font-ui)] text-xl font-bold text-[var(--color-ink)]">
                {isEs
                  ? "Este capítulo no tiene preguntas de evaluación"
                  : "This chapter has no quiz questions"}
              </h2>
              <p className="mt-2 text-sm text-[var(--color-ink-2)]">
                {isEs
                  ? "Puedes agregar preguntas en el editor del curso o continuar con el siguiente capítulo."
                  : "You can add questions in the course editor or continue to the next chapter."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`${basePath}?chapter=${chapterNumber}`}
                  className="rounded-full border border-[var(--color-line-2)] bg-[var(--color-surface)] px-5 py-2 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-wash)] transition-colors shadow-2xs"
                >
                  {isEs ? "Volver al capítulo" : "Back to chapter learn"}
                </Link>
                {chapterNumber <
                (apiCourse?.chapters?.length || chapterDetail.totalChapters) ? (
                  <Link
                    href={`${basePath}?chapter=${chapterNumber + 1}`}
                    className="rounded-full bg-[var(--color-brand-600)] px-6 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[var(--color-brand-700)] transition-colors"
                  >
                    {isEs
                      ? `Continuar al Capítulo ${chapterNumber + 1}`
                      : `Continue to Chapter ${chapterNumber + 1}`}
                  </Link>
                ) : (
                  <Link
                    href={basePath}
                    className="rounded-full bg-[var(--color-brand-600)] px-6 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[var(--color-brand-700)] transition-colors"
                  >
                    {isEs ? "Volver al curso" : "Back to course"}
                  </Link>
                )}
                {canManage && (
                  <Link
                    href={`/${locale}/admin/training/${courseId}/edit`}
                    className="rounded-full border border-[var(--color-brand-600)] bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] px-5 py-2 text-sm font-semibold hover:bg-[var(--color-brand-tint-2)] transition-colors shadow-2xs"
                  >
                    {isEs
                      ? "Editar y agregar preguntas"
                      : "Edit & add questions"}
                  </Link>
                )}
              </div>
            </div>
          </main>
        </div>
      );
    }

    const minCorrectAnswers =
      apiChapter?.minCorrectAnswers ??
      chapterDetail.minCorrectAnswers ??
      chapterQuiz?.minCorrectAnswers ??
      Math.max(1, Math.ceil(questions.length * 0.7));

    return (
      <div className="pt-12 lg:pt-0">
        <ChapterQuizView
          courseId={courseId}
          courseTitle={courseTitle}
          chapterNumber={chapterNumber}
          totalChapters={
            apiCourse?.chapters?.length || chapterDetail.totalChapters
          }
          locale={locale}
          questions={questions}
          minCorrectAnswers={minCorrectAnswers}
          basePath={basePath}
          backHref={basePath}
          sidebarOffsetPx={280}
          isAdmin={true}
        />
      </div>
    );
  }

  // 2. Chapter Learn View (Admin Preview)
  if (chapterNumber && !isNaN(chapterNumber)) {
    const chapterDetail = getChapterDetail(courseId, chapterNumber, locale);
    const effectiveBlocks =
      (apiChapter?.blocks as ProcedureBlock[]) || chapterDetail.blocks;

    const hasLinkedProceduresBlock = (effectiveBlocks ?? []).some(
      (b: any) =>
        b.kind === "linked_procedures" &&
        Array.isArray(b.procedureIds) &&
        b.procedureIds.length > 0,
    );

    const targetProcId = !hasLinkedProceduresBlock
      ? apiChapter?.procedureId ||
        chapterDetail?.procedureId ||
        chapterDetail?.procedureSlug
      : undefined;

    const isProcedureLoading = Boolean(
      targetProcId &&
      !linkedProcedure &&
      (!fetchedProcedure ||
        (fetchedProcedure.id !== targetProcId &&
          fetchedProcedure.slug !== targetProcId)),
    );

    if ((isChapterLoading && !apiChapter) || isProcedureLoading) {
      return (
        <div className="pt-12 lg:pt-0">
          <CourseDetailSkeleton sidebarOffsetPx={280} />
        </div>
      );
    }
    const effectiveTitle =
      (isEs
        ? apiChapter?.titleEs || apiChapter?.titleEn
        : apiChapter?.titleEn || apiChapter?.titleEs) || chapterDetail.title;

    const effectiveSubtitle =
      (isEs
        ? apiChapter?.subtitleEs || apiChapter?.subtitleEn
        : apiChapter?.subtitleEn || apiChapter?.subtitleEs) ||
      chapterDetail.subtitle;

    const courseChapter = apiCourse?.chapters?.find(
      (ch: any) =>
        ch.number === chapterNumber ||
        (apiChapter?.id && String(ch.id) === String(apiChapter.id)),
    );
    const chapterQuiz =
      apiChapter?.quiz || courseChapter?.quiz || chapterDetail.quiz;
    const quizId =
      apiChapter?.quizId || courseChapter?.quizId || chapterDetail?.quizId;
    const fallbackQuiz = quizId ? getQuizById(quizId) : null;
    const rawQuestions: ProcedureQuizQuestion[] =
      localQuizQuestions && localQuizQuestions.length > 0
        ? localQuizQuestions
        : chapterQuiz?.questions && chapterQuiz.questions.length > 0
          ? (chapterQuiz.questions as ProcedureQuizQuestion[])
          : fallbackQuiz?.questions && fallbackQuiz.questions.length > 0
            ? (fallbackQuiz.questions as ProcedureQuizQuestion[])
            : [];
    const hasQuiz =
      rawQuestions.some(isQuestionAuthored) ||
      rawQuestions.length > 0 ||
      Boolean(quizId);

    return (
      <div className="pt-12 lg:pt-0">
        <ChapterLearnView
          courseId={courseId}
          courseTitle={courseTitle}
          chapterNumber={chapterNumber}
          totalChapters={
            apiCourse?.chapters?.length || chapterDetail.totalChapters
          }
          chapterTitle={effectiveTitle}
          chapterSubtitle={effectiveSubtitle}
          locale={locale}
          blocks={effectiveBlocks}
          procedure={
            hasLinkedProceduresBlock
              ? null
              : linkedProcedure || fetchedProcedure
          }
          basePath={basePath}
          backHref={basePath}
          sidebarOffsetPx={280}
          hasQuiz={hasQuiz}
          isAdmin={true}
        />
      </div>
    );
  }

  // 3. Default View: Course Chapters Overview (Admin View)
  return (
    <div className="pt-12 lg:pt-0">
      <CourseChaptersView
        data={chaptersViewData}
        locale={locale}
        basePath={basePath}
        backHref={backHref}
        backLabel={isEs ? "Capacitación" : "Training"}
        sidebarOffsetPx={280}
        showProgress={false}
        isAdmin={true}
        extraHeaderActions={
          <div className="flex items-center gap-2">
            <VersionSelector
              currentId={activeCourseData?.id || courseId}
              currentVersion={activeCourseData?.version || 1}
              isCurrentArchived={Boolean(
                activeCourseData?.status === "archived",
              )}
              versions={versions}
              isLoading={isLoadingVersions}
              locale={locale}
              onSelectVersion={(targetId) => {
                const target = versions.find((v) => v.id === targetId);
                if (target) {
                  setSelectedCourse(target);
                }
              }}
            />
            <Button
              size="sm"
              variant="surface"
              icon={LuUserPlus}
              className="cursor-pointer"
              onClick={() => setIsAssignModalOpen(true)}
            >
              {isEs ? "Asignar" : "Assign"}
            </Button>
            {canManage && (
              <Link href={`/${locale}/admin/training/${courseId}/edit`}>
                <Button
                  size="sm"
                  variant="surface"
                  icon={LuPencil}
                  className="cursor-pointer"
                >
                  {isEs ? "Editar curso" : "Edit course"}
                </Button>
              </Link>
            )}
          </div>
        }
      />
      <CourseAssignmentModal
        open={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        locale={locale}
        course={activeCourse}
      />
    </div>
  );
}
