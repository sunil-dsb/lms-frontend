import type { Employee } from "./people";
import type { Procedure } from "./procedure";

export type TrainingAssignmentStatus =
  "due" | "in_progress" | "complete" | "overdue" | "not_started" | "due_soon";

export interface TrainingAssignment {
  id: string;
  /** `procedure.id` of the course (a Procedure where attachedToTraining is true). */
  courseId: string;
  employeeId: string;
  /** ISO timestamp � when the admin assigned the course. */
  assignedAt: string;
  /** ISO timestamp � soft deadline; the employee sees a `pill-due` until it,
   *  `pill-overdue` once passed without `complete`. */
  dueAt: string;
  /** Last non-terminal status from the employee side. The admin list
   *  re-derives `overdue` from `dueAt` � see TrainingAssignmentRow below. */
  status: Exclude<TrainingAssignmentStatus, "overdue" | "due_soon">;
  /** Procedure step ids the employee marked done. Empty array until they
   *  start; the per-step list lets the receipt show "X of Y steps done"
   *  without leaking an overall % (forbidden by DESIGN.md �8). */
  completedStepIds: string[];
  quizPassedAt: string | null;
  acknowledgedAt: string | null;
  /** Legacy assignment flag; course updates are informational, not forced retakes. */
  needsRetake?: boolean;
  completedVersion?: number | null;
  reviewedRevision?: number;
  hasUnreviewedChanges?: boolean;
  reassignedAt?: string | null;
}

export interface CreateTrainingAssignmentInput {
  courseId: string;
  employeeId: string;
  dueAt: string;
}

/** Aggregated row used by `/admin/training`. Avoids recomputing counts on
 *  every render and pins the date math to server load. */
export interface TrainingCourseRow {
  course: Procedure;
  chapterCount?: number;
  assignmentCount: number;
  completeCount?: number;
  inProgressCount?: number;
  overdueCount?: number;
  /** True when the course belongs to a version lineage (v2+ or a
   *  republished snapshot). Used to show the `v{n}` badge, including on an
   *  older version that was unarchived back into the live list. */
  isVersioned?: boolean;
}

/** Aggregated row used by `/employee/training`. `effectiveStatus` lifts
 *  the `dueAt < now && status !== 'complete'` check out of every pill. */
export interface TrainingAssignmentRow {
  assignment: TrainingAssignment;
  course: Procedure;
  effectiveStatus: TrainingAssignmentStatus;
}

// ============================================================================
// Progress � the admin Progress tab (`/admin/training/progress`): the three
// stat-card counts plus one row per person or per course. This is the shape
// GET /training/progress will return, so the view never learns the raw
// assignment records behind it.
// ============================================================================

/** A row's state as the Progress tab reads it: finished, going, or past its
 *  due date. `due` and `in_progress` collapse into `in_progress` � to the
 *  admin scanning the page both simply mean "not finished yet". */
export type ProgressStatus =
  "complete" | "in_progress" | "overdue" | "not_started" | "due_soon";

/** A course referenced by a progress row. Carries both titles so the view
 *  picks the reader's language the way the other training surfaces do. */
export interface ProgressCourseRef {
  id: string;
  titleEn: string;
  titleEs: string;
}

/** Exact per-status counts inside a course row or an employee row. */
export interface ProgressBreakdown {
  /** Completion buckets used by "Needs attention". They are exclusive and
   *  ordered by urgency: an overdue assignment is counted only as overdue. */
  complete: number;
  overdue: number;
  dueSoon: number;
  inProgress: number;
  notStarted: number;
  /** True progress states, independent of due-date urgency. Used by filters
   *  so "In progress" includes someone who started an assignment that is now
   *  due soon or overdue, and "Not started" includes an unstarted overdue one. */
  startedOpen: number;
  unstartedOpen: number;
}

/** The stat cards and bucket counts for assignments. */
export interface TrainingProgressSummary {
  completed: number;
  inProgress: number;
  overdue: number;
  notStarted?: number;
  dueSoon?: number;
}

/** Minimal per-course fields used to build the admin home training card. */
export interface EmployeeProgressAssignment {
  courseId: string;
  courseTitleEn: string;
  courseTitleEs: string;
  dueDate: string;
  isComplete: boolean;
  isOverdue: boolean;
  /** Null while the course is unfinished. */
  courseCompletedAt: string | null;
  isDueSoon?: boolean;
  isStarted?: boolean;
  isRequired?: boolean;
  isOverridden?: boolean;
  /** When the course was assigned � used for "days to complete". */
  assignedAt?: string | null;
  /** 1-based chapter the person is on; null when not yet opened. */
  currentChapter?: number | null;
}

/** "By employee" row � one per person with at least one assigned course. */
export interface EmployeeProgressRow {
  employeeId: string;
  name: string;
  email?: string | null;
  station: string;
  coursesDone: number;
  coursesTotal: number;
  requiredCoursesDone?: number;
  requiredCoursesTotal?: number;
  isOverridden?: boolean;
  /** The unfinished course due soonest � what this person should be on.
   *  Null when every assigned course is finished. */
  currentCourse: ProgressCourseRef | null;
  /** 1-based chapter inside `currentCourse`; null whenever the course is. */
  currentChapter: number | null;
  /** Earliest due date still open, ISO string. Null when everything is complete. */
  nextDueDate?: string | null;
  status: ProgressStatus;
  breakdown?: ProgressBreakdown;
  /** Present only when the admin home requests due-date details. */
  assignments?: EmployeeProgressAssignment[];
}

/** "By course" row � one per course somebody is actually taking (a course
 *  with no assignments has no progress to report and is left to the Courses
 *  tab). */
export interface CourseProgressRow {
  course: ProgressCourseRef;
  peopleDone: number;
  peopleTotal: number;
  /** The chapter the unfinished readers sit on (the mode, ties to the earlier
   *  chapter) � the group's position, not any one person's. Null when the
   *  course is finished for everyone. */
  currentChapter: number | null;
  /** Earliest due date still open across the group, ISO string. Null when everyone is complete. */
  nextDueDate?: string | null;
  status: ProgressStatus;
  breakdown?: ProgressBreakdown;
}

export interface TrainingProgressData {
  summary: TrainingProgressSummary;
  counts?: { employees: number; courses: number };
  employees: EmployeeProgressRow[];
  courses: CourseProgressRow[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================================================
// AI extraction types lived here while the document-import wizard shipped.
// The "Import a document" entry points in the UI are gone � the underlying
// Gemini extraction pipeline is not part of this build � and the types are
// reintroduced with that slice.
// ============================================================================
