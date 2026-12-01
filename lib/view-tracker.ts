/**
 * Tracking viewed timestamps on the client device for procedures and courses.
 * Allows detecting when a procedure or course was updated (in last 7 days or new version)
 * and whether the user has already opened/seen that update.
 */

const PROCEDURE_VIEWS_KEY = "lms_procedure_views";
const COURSE_VIEWS_KEY = "lms_course_views";

interface ViewRecord {
  /** Timestamp when the user last viewed this item (ISO string) */
  viewedAt: string;
  /** Version number of the item when last viewed */
  version?: number;
}

function safeGetStorage(key: string): Record<string, ViewRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function safeSetStorage(key: string, data: Record<string, ViewRecord>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota or disabled storage
  }
}

/** Record that an employee opened/read a procedure */
export function recordProcedureViewed(
  idOrSlug: string,
  version?: number,
): void {
  if (!idOrSlug) return;
  const records = safeGetStorage(PROCEDURE_VIEWS_KEY);
  const now = new Date().toISOString();
  records[idOrSlug] = { viewedAt: now, version };
  safeSetStorage(PROCEDURE_VIEWS_KEY, records);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("lms_views_updated", {
        detail: { type: "procedure", id: idOrSlug },
      }),
    );
  }
}

/** Record that an employee opened/viewed a course */
export function recordCourseViewed(courseId: string, version?: number): void {
  if (!courseId) return;
  const records = safeGetStorage(COURSE_VIEWS_KEY);
  const now = new Date().toISOString();
  records[courseId] = { viewedAt: now, version };
  safeSetStorage(COURSE_VIEWS_KEY, records);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("lms_views_updated", {
        detail: { type: "course", id: courseId },
      }),
    );
  }
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Checks if a procedure should show the "Updated" badge.
 * Criteria:
 * - Has a new version (> 1) OR changelog note (`changeSummary`),
 *   OR was modified after initial creation/publish (updatedAt > createdAt + 1s)
 *   within the last 7 days
 * - AND has NOT been viewed by the employee since the last update timestamp
 *   (or viewed at an older version).
 * Brand new procedures (version 1, no changeSummary, updatedAt === createdAt)
 * never trigger the "Updated" badge.
 */
export function isProcedureUpdatedUnread(params: {
  id: string;
  slug?: string;
  version?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  changeSummary?: string | null;
}): boolean {
  if (typeof window === "undefined") return false;
  const { id, slug, version, createdAt, updatedAt, changeSummary } = params;

  const createdTime = createdAt ? new Date(createdAt).getTime() : 0;
  const updatedTime = updatedAt ? new Date(updatedAt).getTime() : 0;
  const isModifiedAfterCreate =
    updatedTime > 0 && createdTime > 0 && updatedTime - createdTime > 1000;
  const isRecentUpdate =
    isModifiedAfterCreate && Date.now() - updatedTime < SEVEN_DAYS_MS;
  const hasVersionUpdate = Boolean(
    (version && version > 1) || changeSummary?.trim(),
  );

  if (!isRecentUpdate && !hasVersionUpdate) {
    return false;
  }

  const records = safeGetStorage(PROCEDURE_VIEWS_KEY);
  const viewRecord = records[id] || (slug ? records[slug] : undefined);

  if (!viewRecord) {
    // Never viewed, and has actual post-creation updates
    return true;
  }

  // If viewed, check if the view was before the latest update timestamp
  if (updatedTime > 0) {
    const viewedTime = new Date(viewRecord.viewedAt).getTime();
    if (viewedTime < updatedTime) {
      return true;
    }
  }

  // Or if current version is newer than viewed version
  if (version && viewRecord.version && version > viewRecord.version) {
    return true;
  }

  return false;
}

/**
 * Checks if a course should show the "Updated" badge.
 */
export function isCourseUpdatedUnread(params: {
  courseId: string;
  version?: number | null;
  updatedAt?: string | null;
  reassignedAt?: string | null;
  changeSummary?: string | null;
}): boolean {
  if (typeof window === "undefined") return false;
  const { courseId, version, updatedAt, reassignedAt, changeSummary } = params;

  const relevantTime = reassignedAt || updatedAt;
  const updatedTime = relevantTime ? new Date(relevantTime).getTime() : 0;
  const isRecent = updatedTime > 0 && Date.now() - updatedTime < SEVEN_DAYS_MS;
  const hasVersionUpdate = Boolean((version && version > 1) || changeSummary);

  if (!isRecent && !hasVersionUpdate && !reassignedAt) {
    return false;
  }

  const records = safeGetStorage(COURSE_VIEWS_KEY);
  const viewRecord = records[courseId];

  if (!viewRecord) {
    return true;
  }

  if (updatedTime > 0) {
    const viewedTime = new Date(viewRecord.viewedAt).getTime();
    if (viewedTime < updatedTime) {
      return true;
    }
  }

  if (version && viewRecord.version && version > viewRecord.version) {
    return true;
  }

  return false;
}
