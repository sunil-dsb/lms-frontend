import type {
  Procedure,
  ProcedureBlock,
  ProcedureQuiz,
  ProcedureQuizQuestion,
  TrainingAssignment,
} from "../types";

export type CourseChapterContentType =
  "checklist" | "quiz" | "procedure" | "video" | "file";

export interface CourseChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  status: "complete" | "active" | "locked";
  completedText?: string;
  contentType?: CourseChapterContentType;
  estimatedMinutes?: number;
  hasProcedure?: boolean;
  linkedProceduresCount?: number;
  procedureId?: string;
  procedureSlug?: string;
  blocks?: ProcedureBlock[];
  previousBlocks?: ProcedureBlock[] | null;
  quizQuestionsCount?: number;
  isUpdated?: boolean;
  contentRevision?: number;
}

export interface LinkedProcedureInfo {
  title: string;
  href: string;
}

export interface CourseChaptersViewData {
  courseId: string;
  title: string;
  purpose: string;
  coverImage?: string | null;
  progressPercent: number;
  chapters: CourseChapter[];
  nextChapterNumber: number | null;
  linkedProcedure: LinkedProcedureInfo | null;
  allComplete: boolean;
  dueAt?: string;
  completedChaptersCount: number;
  totalChaptersCount: number;
  estimatedMinutesLeft?: number;
  totalEstimatedMinutes?: number;
  version?: number;
  contentRevision?: number;
  changeSummary?: string | null;
  needsRetake?: boolean;
  completedVersion?: number | null;
  reassignedAt?: string | null;
  hasUnreviewedChanges?: boolean;
}

/**
 * Dynamic formula to calculate estimated completion time for a chapter in minutes:
 * - Text/content: ~180 words/min reading speed
 * - Standard steps / procedure blocks: ~1 minute per step
 * - Video blocks: ~3 minutes per video
 * - Quiz questions: ~1.5 minutes per question (read prompt, review choices, select answer)
 * - Linked procedure review: ~2 minutes
 * - Minimum fallback: 2 minutes for any chapter with content
 */
export function calculateChapterEstimatedMinutes(chapter: {
  blocks?: unknown[] | null;
  quiz?: { questions?: unknown[] } | null;
  procedureId?: string | null;
  estimatedMinutes?: number | null;
}): number {
  if (
    typeof chapter.estimatedMinutes === "number" &&
    chapter.estimatedMinutes > 0
  ) {
    return chapter.estimatedMinutes;
  }

  let totalMinutes = 0;

  // 1. Blocks calculation
  const blocks = Array.isArray(chapter.blocks) ? chapter.blocks : [];
  if (blocks.length > 0) {
    let wordCount = 0;
    let blockWeight = 0;

    for (const b of blocks as any[]) {
      if (!b) continue;

      const text = [
        b.body?.en,
        b.body?.es,
        b.textEn,
        b.textEs,
        b.contentEn,
        b.contentEs,
        b.title?.en,
        b.title?.es,
        b.titleEn,
        b.titleEs,
        b.descriptionEn,
        b.descriptionEs,
      ]
        .filter((val): val is string => typeof val === "string")
        .join(" ");

      const words = text.trim().split(/\s+/).filter(Boolean).length;
      wordCount += words;

      if (b.kind === "video") {
        blockWeight += 3;
      } else if (b.kind === "linked_procedures" || b.procedureIds?.length) {
        blockWeight += 2;
      } else if (b.kind === "step" || b.kind === "checklist") {
        blockWeight += 1;
      } else if (b.kind === "quiz") {
        const qCount = Array.isArray(b.questions) ? b.questions.length : 1;
        blockWeight += Math.ceil(qCount * 1.5);
      } else {
        blockWeight += 0.5;
      }
    }

    const readingMinutes = wordCount > 0 ? Math.ceil(wordCount / 180) : 0;
    totalMinutes += Math.max(1, readingMinutes + Math.round(blockWeight));
  }

  // 2. Direct Quiz questions on chapter
  const quizQuestions = Array.isArray(chapter.quiz?.questions)
    ? chapter.quiz.questions
    : [];
  if (quizQuestions.length > 0) {
    totalMinutes += Math.max(1, Math.ceil(quizQuestions.length * 1.5));
  }

  // 3. Standalone linked procedure
  if (
    chapter.procedureId &&
    blocks.length === 0 &&
    quizQuestions.length === 0
  ) {
    totalMinutes += 3;
  }

  // Floor: at least 2 minutes per chapter (or 1 if completely empty)
  if (totalMinutes === 0) {
    return blocks.length > 0 || quizQuestions.length > 0 || chapter.procedureId
      ? 2
      : 1;
  }

  return Math.max(2, totalMinutes);
}
