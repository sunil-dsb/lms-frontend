/**
 * Course view tracking remains local to this browser. Procedure review state is
 * server-side and employee-specific; it must not use this device cache.
 */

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
