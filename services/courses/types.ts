export type TrainingCourseStatus = "published" | "archived";

export interface BackendChapter {
  id: string;
  courseId: string;
  number: number;
  titleEn: string;
  titleEs: string;
  subtitleEn?: string;
  subtitleEs?: string;
  blocks: unknown[];
  previousBlocks?: unknown[] | null;
  contentRevision?: number;
  procedureId?: string | null;
  quizId?: string | null;
  quiz?: any | null;
  minCorrectAnswers?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendCourse {
  id: string;
  titleEn: string;
  titleEs: string;
  purposeEn: string;
  purposeEs: string;
  coverImage?: string | null;
  status: TrainingCourseStatus;
  version?: number;
  contentRevision?: number;
  rootCourseId?: string | null;
  changeSummaryEn?: string | null;
  changeSummaryEs?: string | null;
  assignUsers?: string[] | null;
  stationIds?: string[] | null;
  locationIds?: string[] | null;
  jobIds?: string[] | null;
  assignedCount?: number;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  chapterCount?: number;
  quizCount?: number;
  hasQuiz?: boolean;
  chapters?: BackendChapter[];
}

export interface EmployeeTrainingAssignment {
  assignmentId: string;
  courseId: string;
  titleEn: string;
  titleEs: string;
  purposeEn: string;
  purposeEs: string;
  coverImage?: string | null;
  courseStatus: TrainingCourseStatus;
  version?: number;
  contentRevision?: number;
  reviewedRevision?: number;
  hasUnreviewedChanges?: boolean;
  changeSummaryEn?: string | null;
  changeSummaryEs?: string | null;
  needsRetake?: boolean;
  completedVersion?: number | null;
  reassignedAt?: string | null;
  isRequired: boolean;
  /** True while any required course is incomplete and this course is not one of them. */
  dueDate: string;
  assignedAt: string;
  currentChapterId: string | null;
  courseCompletedAt: string | null;
  currentChapterNumber: number | null;
  currentChapterTitleEn: string | null;
  currentChapterTitleEs: string | null;
  chapterCount: number;
  completedChapterCount: number;
  progressPercent: number;
  status: "complete" | "in_progress" | "not_started" | "due_soon" | "overdue";
  overrideUntil?: string | null;
  overriddenBy?: string | null;
  overriddenAt?: string | null;
  overrideReason?: string | null;
  isOverridden?: boolean;
}

export interface EmployeeRequiredTrainingStatus {
  requiredCount: number;
  completedCount: number;
  isComplete: boolean;
  isOverridden?: boolean;
  overrideUntil?: string | null;
  overrideReason?: string | null;
}

export interface EmployeeTrainingResponse {
  assignments: EmployeeTrainingAssignment[];
  requiredTraining: EmployeeRequiredTrainingStatus;
}

export interface EmployeeTrainingChapter extends Omit<
  BackendChapter,
  "createdAt"
> {
  hasVideo: boolean;
  hasChecklist: boolean;
  hasRecipe: boolean;
  hasProcedure: boolean;
  hasQuiz: boolean;
  quizQuestionsCount: number;
}

export interface EmployeeTrainingCourseDetail {
  assignment: {
    id: string;
    dueDate: string;
    assignedAt: string;
    currentChapterId: string | null;
    courseCompletedAt: string | null;
    completedChapterCount: number;
    totalChapters: number;
    progressPercent: number;
    status: "complete" | "in_progress" | "not_started" | "due_soon" | "overdue";
    needsRetake?: boolean;
    completedVersion?: number | null;
    reviewedRevision?: number;
    hasUnreviewedChanges?: boolean;
    reassignedAt?: string | null;
  };
  course: Pick<
    BackendCourse,
    | "id"
    | "titleEn"
    | "titleEs"
    | "purposeEn"
    | "purposeEs"
    | "coverImage"
    | "version"
    | "contentRevision"
    | "changeSummaryEn"
    | "changeSummaryEs"
  > & {
    chapters: EmployeeTrainingChapter[];
  };
}

export interface ChapterInput {
  id?: string;
  number: number;
  titleEn: string;
  titleEs: string;
  subtitleEn?: string;
  subtitleEs?: string;
  blocks?: unknown[];
  procedureId?: string | null;
  quizId?: string | null;
  minCorrectAnswers?: number | null;
}

export interface CreateCourseInput {
  titleEn: string;
  titleEs: string;
  purposeEn: string;
  purposeEs: string;
  coverImage?: string | null;
  stationIds?: string[];
  chapters?: ChapterInput[];
}

export interface UpdateCourseInput {
  titleEn?: string;
  titleEs?: string;
  purposeEn?: string;
  purposeEs?: string;
  coverImage?: string | null;
  stationIds?: string[];
  chapters?: ChapterInput[];
  createNewVersion?: boolean;
  changeSummaryEn?: string | null;
  changeSummaryEs?: string | null;
  reassignCompleted?: boolean;
}

export interface CoursesFilterOptions {
  search?: string;
  status?: TrainingCourseStatus | string;
  assignment?: "all" | "assigned" | "unassigned";
  page?: number;
  limit?: number;
}

export interface AssignCoursePayload {
  courseId: string;
  employeeIds: string[];
  dueDays?: number;
  mode?: "add" | "replace";
  isRequired?: boolean;
}

export interface PaginatedCoursesResponse {
  items: BackendCourse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  /** Filter-chip counts across the whole course table (all buckets),
   *  computed server-side so the chips stay right while only the visible
   *  bucket's page is fetched. */
  counts?: {
    all: number;
    assigned: number;
    unassigned: number;
    archived: number;
  };
}

/** One row of GET /api/v1/courses/:id/assignments — an employee assigned to
 *  a specific training course, with derived per-person progress. Chapter
 *  counts come from the course itself; `currentChapterNumber` from the row's
 *  current chapter pointer. */
export type FutureScope = "everyone" | "supervisors_only" | "role_station";

/** Who gets a course automatically from now on. One entry per scope. */
export interface FutureAssignment {
  scope: FutureScope;
  locationIds: string[];
  jobIds: string[];
  stationIds: string[];
  isRequired: boolean;
  daysToComplete: number;
}

export interface CourseAssignmentRow {
  id: string;
  courseId: string;
  employeeId: string;
  isRequired?: boolean;
  /** "YYYY-MM-DD" soft deadline from the assignment. */
  dueDate: string;
  /** Same value as `dueDate` — the alias the older consumers read. */
  dueAt: string;
  /** ISO timestamp — when the course was assigned. */
  assignedAt: string;
  currentChapterId: string | null;
  currentChapterNumber: number | null;
  currentChapterTitleEn: string | null;
  currentChapterTitleEs: string | null;
  courseCompletedAt: string | null;
  chapterCount: number;
  completedChapterCount: number;
  progressPercent: number;
  /** `complete`, `in_progress`, or `overdue` (past due, unfinished) — note it
   *  does not collapse an untouched course into `due` like the per-employee
   *  endpoint does; the table highlights chapter progress instead. */
  status: "complete" | "in_progress" | "overdue" | "not_started" | "due_soon";
  overrideUntil?: string | null;
  overriddenBy?: string | null;
  overriddenAt?: string | null;
  overrideReason?: string | null;
  isOverridden?: boolean;
  employee: {
    id: string;
    name: string;
    email: string;
    status: "pending" | "active" | "deactivated";
  };
}
