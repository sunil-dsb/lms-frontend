import type {
  ProcedureBlock,
  ProcedureQuiz,
  TrainingAssignment,
} from "./types";
import type { Procedure } from "./types";
import { blockTable, blockText, blockWarning } from "./course-chapters/blocks";
import { COURSE_CHAPTER_REGISTRY } from "./course-chapters/registry";
import { calculateChapterEstimatedMinutes } from "./course-chapters/model";
import type {
  CourseChapter,
  CourseChaptersViewData,
  LinkedProcedureInfo,
} from "./course-chapters/model";
import type { ChapterDefinition } from "./course-chapters/registry";
export * from "./course-chapters/model";
export {
  registerCourseChapters,
  getChapterDefinitions,
} from "./course-chapters/registry";
export type { ChapterDefinition } from "./course-chapters/registry";

export function getCourseChaptersViewData(
  course: Procedure,
  assignment: TrainingAssignment | undefined,
  locale: string,
  { preview = false }: { preview?: boolean } = {},
): CourseChaptersViewData {
  const isEs = locale === "es";
  const courseId = course.id;
  const coverImage = course.coverImage ?? null;

  const title =
    (isEs
      ? course.titleEs || course.titleEn
      : course.titleEn || course.titleEs) || course.slug;
  const purpose =
    (isEs
      ? course.purposeEs || course.purposeEn
      : course.purposeEn || course.purposeEs) || "";

  // Check custom registry or fall back to 3 standard chapters derived from course
  const reg = COURSE_CHAPTER_REGISTRY[courseId];
  const chapterDefs: ChapterDefinition[] = reg?.chapters ?? [
    {
      id: `${courseId}-ch-1`,
      number: 1,
      titleEn: `${course.titleEn || "Introduction"} - Overview`,
      titleEs: `${course.titleEs || "Introducci�n"} - Resumen`,
      contentEn: "Guide and objectives",
      contentEs: "Gu�a y objetivos",
    },
    {
      id: `${courseId}-ch-2`,
      number: 2,
      titleEn: "Core procedure & execution",
      titleEs: "Procedimiento principal y ejecuci�n",
      contentEn: "Video, method and checklist",
      contentEs: "Video, m�todo y pasos",
    },
    {
      id: `${courseId}-ch-3`,
      number: 3,
      titleEn: "Verification and sign-off",
      titleEs: "Verificaci�n y firma",
      contentEn: "Assessment and sign-off",
      contentEs: "Evaluaci�n y firma",
    },
  ];

  const totalChapters = chapterDefs.length;
  const needsRetake = Boolean(assignment?.needsRetake);
  const isComplete =
    assignment?.status === "complete" || Boolean(assignment?.acknowledgedAt);

  // Compute number of completed chapters
  let completedCount = 0;
  if (isComplete) {
    completedCount = totalChapters;
  } else if (assignment) {
    // Check specific known step milestones
    const stepCount = assignment.completedStepIds.length;
    if (stepCount >= totalChapters) {
      completedCount = totalChapters - 1; // Needs final sign-off
    } else if (stepCount > 0) {
      completedCount = Math.min(stepCount, totalChapters - 1);
    }
  }

  const progressPercent = isComplete
    ? 100
    : Math.round((completedCount / totalChapters) * 100);

  const activeIndex = isComplete
    ? -1
    : Math.min(completedCount, totalChapters - 1);

  const nextChapterNumber =
    isComplete || activeIndex === -1 ? null : activeIndex + 1;

  const chapters: CourseChapter[] = chapterDefs.map((def, index) => {
    const isUpdated =
      assignment?.hasUnreviewedChanges !== undefined
        ? assignment.hasUnreviewedChanges &&
          (def.contentRevision ?? 1) > (assignment.reviewedRevision ?? 1)
        : Boolean(
            (def.previousBlocks?.length ?? 0) > 0 ||
            (def.updatedAt &&
              assignment &&
              new Date(def.updatedAt).getTime() >=
                new Date(
                  assignment.reassignedAt ?? assignment.assignedAt,
                ).getTime()),
          );
    const chapterTitle = isEs ? def.titleEs : def.titleEn;
    // Collect unique linked procedure IDs
    const linkedProcIds: string[] = [];
    if (def.procedureId && !linkedProcIds.includes(def.procedureId)) {
      linkedProcIds.push(def.procedureId);
    }
    if (def.procedureSlug && !linkedProcIds.includes(def.procedureSlug)) {
      linkedProcIds.push(def.procedureSlug);
    }
    (def.blocks ?? []).forEach((b: any) => {
      if (b.kind === "linked_procedures" && Array.isArray(b.procedureIds)) {
        b.procedureIds.forEach((pid: string) => {
          if (pid && !linkedProcIds.includes(pid)) {
            linkedProcIds.push(pid);
          }
        });
      }
    });

    const linkedProceduresCount = linkedProcIds.length;
    const hasProcedure = linkedProceduresCount > 0;
    const quizCount = def.quiz?.questions?.length ?? (def.quizId ? 1 : 0);

    if (isComplete || index < completedCount) {
      const passedText = isEs
        ? (def.quizPassedTextEs ?? "Completado")
        : (def.quizPassedTextEn ?? "Completed");
      return {
        id: def.id,
        number: def.number,
        title: chapterTitle,
        subtitle: passedText,
        completedText: passedText,
        status: "complete",
        contentType: def.contentType,
        estimatedMinutes: def.estimatedMinutes,
        hasProcedure,
        linkedProceduresCount,
        procedureId: def.procedureId,
        procedureSlug: def.procedureSlug,
        blocks: def.blocks,
        quizQuestionsCount: quizCount,
        isUpdated,
      };
    }

    // Whoever previews a course can open every chapter.
    if (preview || index === activeIndex) {
      const contentDesc = isEs ? def.contentEs : def.contentEn;
      return {
        id: def.id,
        number: def.number,
        title: chapterTitle,
        subtitle: contentDesc,
        status: "active",
        contentType: def.contentType,
        estimatedMinutes: def.estimatedMinutes,
        hasProcedure,
        linkedProceduresCount,
        procedureId: def.procedureId,
        procedureSlug: def.procedureSlug,
        blocks: def.blocks,
        quizQuestionsCount: quizCount,
        isUpdated,
      };
    }

    // Locked chapter
    const prevChapterNumber = index; // 1-based previous chapter number
    const lockedText = isEs
      ? `Bloqueado hasta completar el cap�tulo ${prevChapterNumber}`
      : `Locked until chapter ${prevChapterNumber} is done`;

    return {
      id: def.id,
      number: def.number,
      title: chapterTitle,
      subtitle: lockedText,
      status: "locked",
      contentType: def.contentType,
      estimatedMinutes: def.estimatedMinutes,
      hasProcedure,
      linkedProceduresCount,
      procedureId: def.procedureId,
      procedureSlug: def.procedureSlug,
      blocks: def.blocks,
      previousBlocks: def.previousBlocks,
      quizQuestionsCount: quizCount,
      isUpdated,
    };
  });

  // Calculate estimated minutes remaining for unfinished chapters using content formula
  const totalEstimatedMinutes = chapterDefs.reduce(
    (sum, c) =>
      sum + (c.estimatedMinutes ?? calculateChapterEstimatedMinutes(c)),
    0,
  );
  const remainingChapters = chapterDefs.slice(completedCount);
  const estimatedMinutesLeft = remainingChapters.reduce(
    (sum, c) =>
      sum + (c.estimatedMinutes ?? calculateChapterEstimatedMinutes(c)),
    0,
  );

  // Resolve linked procedure if available
  let linkedProcedure: LinkedProcedureInfo | null = null;
  if (reg?.linkedProcedure) {
    linkedProcedure = {
      title: isEs ? reg.linkedProcedure.titleEs : reg.linkedProcedure.titleEn,
      href: `/${locale}/procedures/${reg.linkedProcedure.hrefSlug}`,
    };
  }

  return JSON.parse(
    JSON.stringify({
      courseId,
      title,
      purpose,
      coverImage,
      progressPercent,
      chapters,
      nextChapterNumber,
      linkedProcedure,
      allComplete: isComplete,
      dueAt: assignment?.dueAt,
      completedChaptersCount: completedCount,
      totalChaptersCount: totalChapters,
      estimatedMinutesLeft: isComplete ? 0 : estimatedMinutesLeft,
      totalEstimatedMinutes,
      version: course.version,
      contentRevision: course.contentRevision ?? course.version ?? 1,
      changeSummary: isEs
        ? course.changeSummaryEs || course.changeSummaryEn
        : course.changeSummaryEn || course.changeSummaryEs,
      needsRetake,
      completedVersion: assignment?.completedVersion ?? null,
      reassignedAt: assignment?.reassignedAt ?? null,
      hasUnreviewedChanges: assignment?.hasUnreviewedChanges ?? false,
    }),
  );
}

export function getChapterDetail(
  courseId: string,
  chapterNumber: number,
  locale: string,
): {
  title: string;
  subtitle: string;
  totalChapters: number;
  blocks: ProcedureBlock[];
  previousBlocks?: ProcedureBlock[] | null;
  procedureId?: string;
  procedureSlug?: string;
  quizId?: string;
  quiz?: ProcedureQuiz | null;
  minCorrectAnswers?: number;
} {
  const isEs = locale === "es";
  const reg = COURSE_CHAPTER_REGISTRY[courseId];
  const totalChapters = reg?.chapters.length ?? 3;
  const def =
    reg?.chapters.find((c) => c.number === chapterNumber) ?? reg?.chapters[0];

  const title = def
    ? isEs
      ? def.titleEs
      : def.titleEn
    : `Chapter ${chapterNumber}`;
  const subtitle = def ? (isEs ? def.contentEs : def.contentEn) : "";

  // Return defined blocks or fallback standard procedure blocks
  const blocks: ProcedureBlock[] = def?.blocks ?? [
    blockText(
      `${courseId}-ch${chapterNumber}-b1`,
      def
        ? def.contentEn
        : "Review this chapter's key standards and operational practices.",
      def
        ? def.contentEs
        : "Revisa las normas y pr�cticas operativas clave de este cap�tulo.",
    ),
    blockWarning(
      `${courseId}-ch${chapterNumber}-b2`,
      "tip",
      "Consistency and active attention to detail ensure kitchen safety and station excellence.",
      "La constancia y atenci�n activa al detalle aseguran la seguridad y excelencia en tu estaci�n.",
    ),
    blockTable(
      `${courseId}-ch${chapterNumber}-b3`,
      [
        { en: "Operational Standard", es: "Norma operativa" },
        { en: "Shift Requirement", es: "Requisito de turno" },
        { en: "Verification", es: "Verificaci�n" },
      ],
      [
        [
          { en: "Kitchen Protocol", es: "Protocolo de cocina" },
          {
            en: "Adhere to station standard",
            es: "Seguir la norma de estaci�n",
          },
          { en: "Station lead sign-off", es: "Firma del l�der de estaci�n" },
        ],
        [
          { en: "Safe Execution", es: "Ejecuci�n segura" },
          { en: "Follow safety guidelines", es: "Seguir reglas de seguridad" },
          { en: "Zero shortcuts", es: "Cero atajos" },
        ],
      ],
    ),
  ];

  const procedureId = def?.procedureId;
  const procedureSlug = def?.procedureSlug;
  const quizId = def?.quizId;
  const quiz = def?.quiz ?? null;
  const minCorrectAnswers = def?.minCorrectAnswers ?? quiz?.minCorrectAnswers;

  return JSON.parse(
    JSON.stringify({
      title,
      subtitle,
      totalChapters,
      blocks,
      previousBlocks: def?.previousBlocks ?? null,
      procedureId,
      procedureSlug,
      quizId,
      quiz,
      minCorrectAnswers,
    }),
  );
}
