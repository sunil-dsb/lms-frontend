export type TrainingTabFilter = "pending" | "required" | "completed";

export type TrainingContentType =
  "checklist" | "quiz" | "procedure" | "video" | "file";

export interface EmployeeTrainingItem {
  id: string;
  courseId: string;
  title: string;
  isRequired: boolean;
  purpose?: string;
  coverImage?: string | null;
  stationTag?: string;
  chapterCount: number;
  completedCount: number;
  progressPercent: number;
  nextChapterIndex: number | null;
  status: "not_started" | "in_progress" | "due_soon" | "overdue" | "complete";
  dueAt: string;
  completedAt?: string | null;
  hasRecipeChapter?: boolean;
  estimatedMinutes?: number;
  contentTypes?: TrainingContentType[];
  version?: number;
  contentRevision?: number;
  reviewedRevision?: number;
  hasUnreviewedChanges?: boolean;
  completedVersion?: number | null;
  reassignedAt?: string | null;
  needsRetake?: boolean;
  isUpdated?: boolean;
  changeSummary?: string | null;
}
