export * from "./library-quizzes";
import type {
  ClearanceLevel,
  CreateProcedureInput,
  Employee,
  Procedure,
} from "../types";
import { http } from "../http";
import { ApiException } from "../errors";
import { getStored, setStored } from "../api-storage";
import { fetchMe } from "./account";
import { isPromoExpired } from "../promos";

let mockProcedures: Procedure[] = getStored("procedures_v2", []);
function getProceduresStore(): Procedure[] {
  if (typeof window !== "undefined") {
    mockProcedures = getStored("procedures_v2", []);
  }
  return mockProcedures;
}
// Centralised quizzes table. The wizard authors quizzes locally in form
// state and on save calls `createQuiz()` to materialise a row here and
// stamp its id onto the procedure. Stage 3 (course creation) writes to
// the same store — that is the whole point of having one table.
// ----------------------------------------------------------------------------
// Typed endpoints (Zero Backend Demo Mode)
// ----------------------------------------------------------------------------

function uniqueSlug(title: string, exceptId?: string): string {
  const base =
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `procedure-${Date.now()}`;
  const taken = new Set(
    getProceduresStore()
      .filter((p) => p.id !== exceptId)
      .map((p) => p.slug),
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function createProcedure(
  input: CreateProcedureInput,
): Promise<{ procedure: Procedure }> {
  // Always live data — no mock fallback. The backend validates the full
  // payload; failures propagate so the editor shows them.
  const { createProcedure: apiCreate } = await import("@/services/library/api");
  const proc = await apiCreate(input);
  if (!proc) {
    throw new Error("Backend did not return created procedure");
  }
  mockProcedures = [
    proc,
    ...getProceduresStore().filter(
      (p) => p.id !== proc.id && p.slug !== proc.slug,
    ),
  ];
  setStored("procedures_v2", mockProcedures);
  clearLibraryListCache();
  return { procedure: proc };
}

export type UpdateProcedureInput = Partial<
  Omit<CreateProcedureInput, "titleEn">
> & {
  titleEn?: string;
};

export async function updateProcedure(
  id: string,
  patch: UpdateProcedureInput,
): Promise<{ procedure: Procedure }> {
  // Always live data — PUT /:id with the whole body (the route validates
  // against the full create schema — partial bodies 400). Failures
  // propagate so the editor shows them instead of pretending the save
  // landed; no local-store fallback.
  const { updateProcedure: apiUpdate } = await import("@/services/library/api");
  const proc = await apiUpdate(id, patch);
  if (!proc) {
    throw new Error("Backend did not return updated procedure");
  }
  mockProcedures = [
    proc,
    ...getProceduresStore().filter(
      (p) => p.id !== proc.id && p.slug !== proc.slug,
    ),
  ];
  setStored("procedures_v2", mockProcedures);
  clearLibraryListCache();
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("lms_procedures_updated"));
  return { procedure: proc };
}

export interface AccessLogEntry {
  procedureId: string;
  employeeId: string;
  employeeName: string;
  at: string;
  device: string;
}

/** Every open of a confidential or master recipe, admins included
 *  (PROJECT_OVERVIEW §04: "opening one is recorded in the same way as for any
 *  other user"). Called by the reading page once it is on screen, since the
 *  page itself is often rendered on the server. Mock: kept in the browser,
 *  newest first, capped. */
export function logRestrictedView(p: Procedure, viewer: Employee): void {
  if (typeof window === "undefined") return;
  const log = getStored<AccessLogEntry[]>("access_log", []);
  const entry: AccessLogEntry = {
    procedureId: p.id,
    employeeId: viewer.id,
    employeeName: viewer.name,
    at: new Date().toISOString(),
    device: navigator.userAgent,
  };
  setStored("access_log", [entry, ...log].slice(0, 500));
}

export async function listAccessLog(): Promise<{ entries: AccessLogEntry[] }> {
  return { entries: getStored<AccessLogEntry[]>("access_log", []) };
}

const CLEARANCE_RANK: Record<ClearanceLevel, number> = {
  general: 0,
  station: 1,
  confidential: 2,
  master: 3,
};

/**
 * Can this person open this procedure? The backend enforces the same rule in
 * the database (PROJECT_OVERVIEW §04: "a mistake in the interface cannot
 * expose the wrong data"); the mock enforces it where the backend would, in
 * the list and in the single lookup, so no screen has to remember to.
 *
 * Admins and managers read everything. Anyone else reads what is published,
 * not archived, meant for them (everyone, a promo dish, or one of the
 * procedure's stations), and within their clearance: a confidential recipe
 * needs confidential clearance, a master recipe needs master.
 *
 * Linked-course completion is enforced by the backend list/direct endpoints;
 * the viewer object here does not carry completion state. */
export function canRead(p: Procedure, viewer: Employee): boolean {
  if (
    viewer.role === "admin" ||
    viewer.role === "super_admin" ||
    viewer.role === "manager" ||
    viewer.accessLevel === "manager"
  )
    return true;
  if (p.status !== "published" || p.isArchived || isPromoExpired(p))
    return false;
  if (!p.isPromo) {
    const assigned =
      (p as { assignUsers?: unknown[] | null }).assignUsers ??
      p.audience?.employeeIds;
    const isAssigned =
      Boolean(
        (p as { isAssigned?: boolean; assignedToMe?: boolean }).isAssigned,
      ) ||
      Boolean(
        (p as { isAssigned?: boolean; assignedToMe?: boolean }).assignedToMe,
      ) ||
      (Array.isArray(assigned) &&
        assigned.some((entry) =>
          typeof entry === "string"
            ? entry === viewer.id
            : Boolean(
                entry &&
                typeof entry === "object" &&
                (entry as { id?: string }).id === viewer.id,
              ),
        ));
    const stationIds = p.stationIds ?? [];
    const viewerStations = Array.isArray(viewer.stationIds)
      ? viewer.stationIds
      : [];
    if (
      !isAssigned &&
      stationIds.length > 0 &&
      !stationIds.some((id) => viewerStations.includes(id))
    ) {
      return false;
    }
  }
  const needs: ClearanceLevel =
    p.protection === "master"
      ? "master"
      : p.protection === "confidential"
        ? "confidential"
        : "general";
  return (
    CLEARANCE_RANK[viewer.roleClearance ?? "general"] >= CLEARANCE_RANK[needs]
  );
}

// ----------------------------------------------------------------------------
// Server-side list reads (procedures & categories)
// ----------------------------------------------------------------------------
// No result cache: every server page (library, procedures browse, edit
// wizard, …) re-calls listProcedures and hits the API on each request.
// Concurrent identical reads are deduped through proceduresListInFlight —
// a promise merge that never serves stale data. Client calls (no
// cookieHeader) pass straight through: TanStack Query already caches there,
// and caching here would also break the storage-event cross-tab freshness.
// Every mutation below clears the in-flight map — a saved change must never
// be joined to a read that started before it.

const proceduresListInFlight = new Map<string, Promise<Procedure[]>>();

/** Drop every in-flight list read. Called by each mutation so a saved
 *  change is refetched rather than joined to a read that started before it. */
export function clearLibraryListCache(): void {
  proceduresListInFlight.clear();
}

export async function listProcedures(
  filter: { status?: Procedure["status"] } = {},
  cookieHeader?: string,
): Promise<{ procedures: Procedure[] }> {
  // Client-side or cookieless: no shared in-flight map.
  if (!cookieHeader)
    return { procedures: await loadProceduresList(filter, cookieHeader) };

  const cacheKey = `${cookieHeader}::${filter.status ?? "*"}`;
  const inFlight = proceduresListInFlight.get(cacheKey);
  if (inFlight) return { procedures: await inFlight };

  const promise = loadProceduresList(filter, cookieHeader).finally(() =>
    proceduresListInFlight.delete(cacheKey),
  );
  proceduresListInFlight.set(cacheKey, promise);
  return { procedures: await promise };
}

async function loadProceduresList(
  filter: { status?: Procedure["status"] },
  cookieHeader?: string,
): Promise<Procedure[]> {
  // Always live data — no mock fallback and no demo-row merge. The rows
  // and the viewer resolve together: canRead filtering is local, so
  // awaiting fetchMe after fetchProcedures wastes a full backend
  // round-trip on every procedure list.
  const { fetchProcedures } = await import("@/services/library/api");
  const [apiRes, { employee: viewer }] = await Promise.all([
    fetchProcedures({ status: filter.status }, false, cookieHeader),
    fetchMe(cookieHeader),
  ]);
  const dbProcs = apiRes.procedures || [];

  if (typeof window !== "undefined") {
    // Persist what the API handed us so detail pages can paint instantly
    // via getCachedProcedure (and a fresh tab keeps it). Server truth
    // wins: rows the API didn't return are dropped from the mirror.
    mockProcedures = [...dbProcs];
    setStored("procedures_v2", mockProcedures);
  }
  const visible = dbProcs.filter((p) => canRead(p, viewer));
  const filtered = filter.status
    ? visible.filter((p) => p.status === filter.status)
    : visible;
  return filtered;
}

/** One procedure by id, for the editor. Always live — no mock fallback. */
export async function getProcedureById(
  id: string,
): Promise<{ procedure: Procedure }> {
  const { fetchProcedureById } = await import("@/services/library/api");
  const apiProc = await fetchProcedureById(id);
  if (!apiProc) throw new ApiException(404, "NOT_FOUND", "Procedure not found");
  return { procedure: apiProc };
}

/** Publishing rule (per-procedure scope): general procedures (no stations),
 *  station-specific procedures with at least one station, OR procedures with
 *  explicitly assigned users can go live. */
export function canPublishProcedure(p: Procedure): boolean {
  const assigned =
    (p as { assignUsers?: unknown[] | null }).assignUsers ??
    p.audience?.employeeIds;
  if (Array.isArray(assigned) && assigned.length > 0) return true;
  const ids = (p as { stationIds?: string[] | null }).stationIds;
  if (Array.isArray(ids)) {
    if (ids.length > 0) return true;
    return p.showInListing !== false;
  }
  const scope = p.stationScope;
  if (scope && scope.mode === "specific") return scope.stationIds.length > 0;
  if (scope && scope.mode === "all") return p.showInListing !== false;
  const stationId = (p as { stationId?: string | null }).stationId;
  return Boolean(stationId) || p.showInListing !== false;
}

/** Move a procedure through its states: draft -> published -> archived, and
 *  back. Publishing bumps the version, which the printed QR code points at.
 *
 *  Backend-backed rows go through the dedicated routes (POST /:id/publish,
 *  /:id/archive, /:id/unarchive); failures propagate so the UI can show
 *  them. Demo-only rows (non-UUID, never existed server-side) flip in the
 *  local mirror instead. */
export async function setProcedureState(
  id: string,
  change: { status?: Procedure["status"]; isArchived?: boolean },
  context?: { row?: Procedure },
): Promise<Procedure> {
  if (change.status === "published") {
    // Gate on the row the caller just showed the user when it has one: list
    // and detail screens hold freshly fetched data, while the mirrored store
    // copy can lag behind — a stale mirror would block publishes the UI just
    // verified, or wave unplaced rows through. The store stays as the
    // fallback for callers with no row in hand (demo/mock ids).
    const existing =
      context?.row ??
      getProceduresStore().find((p) => p.id === id || p.slug === id);
    if (existing && !canPublishProcedure(existing)) {
      throw new ApiException(
        400,
        "PUBLISH_BLOCKED",
        "Only procedures with stations, or General procedures, can be published",
      );
    }
  }

  const { isUuid } = await import("@/services/library/api");
  if (!isUuid(id)) {
    // Demo-only row (never existed server-side): flip it in the local
    // mirror. Backend-backed rows always go through the API below.
    const now = new Date().toISOString();
    mockProcedures = getProceduresStore().map((p) =>
      p.id === id
        ? {
            ...p,
            ...change,
            updatedAt: now,
            version:
              change.status === "published" && p.status !== "published"
                ? (p.version ?? 0) + 1
                : p.version,
          }
        : p,
    );
    setStored("procedures_v2", mockProcedures);
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event("lms_procedures_updated"));
    clearLibraryListCache();
    const updated = mockProcedures.find((p) => p.id === id);
    if (!updated)
      throw new ApiException(404, "NOT_FOUND", "Procedure not found");
    return updated;
  }

  // Backend-backed row: dedicated routes, failures propagate (no silent
  // local flip — a failed archive must never render as archived).
  const { archiveProcedure, unarchiveProcedure, publishProcedure } =
    await import("@/services/library/api");
  let updated: Procedure;
  if (change.isArchived !== undefined) {
    updated = change.isArchived
      ? await archiveProcedure(id)
      : await unarchiveProcedure(id);
  } else if (change.status === "published") {
    updated = await publishProcedure(id);
  } else {
    throw new ApiException(400, "INVALID_INPUT", "Nothing to update");
  }
  mockProcedures = getProceduresStore().map((p) =>
    p.id === id || p.slug === id ? { ...updated, id: p.id } : p,
  );
  setStored("procedures_v2", mockProcedures);
  clearLibraryListCache();
  return { ...updated, id };
}

export async function deleteProcedure(id: string): Promise<{ ok: true }> {
  // Live backend first: DELETE /api/v1/procedures/:id (super_admin,
  // permanent). A backend 404 means the row is already gone server-side,
  // so the local mirror is still dropped to converge with that truth.
  // Rows that live only on this device (non-UUID demo ids the backend
  // will never know) are removed locally instead.
  const { isUuid, deleteProcedure: apiDelete } =
    await import("@/services/library/api");
  if (isUuid(id)) {
    try {
      await apiDelete(id);
    } catch (err) {
      if (!(err instanceof ApiException) || err.status !== 404) throw err;
    }
  }
  const procs = getProceduresStore();
  mockProcedures = procs.filter((p) => p.id !== id && p.slug !== id);
  setStored("procedures_v2", mockProcedures);
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("lms_procedures_updated"));
  clearLibraryListCache();
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Library — quizzes (centralised table)
// ----------------------------------------------------------------------------

export async function getProcedureBySlug(
  slug: string,
  cookieHeader?: string,
): Promise<{ procedure: Procedure }> {
  // Always live data — no mock fallback. A miss is a real 404.
  const { fetchProcedureById } = await import("@/services/library/api");
  const apiProc = await fetchProcedureById(slug, false, cookieHeader);
  if (!apiProc) {
    throw new ApiException(
      404,
      "PROCEDURE_NOT_FOUND",
      `Procedure ${slug} not found`,
    );
  }
  // Backend GET /api/v1/procedures/:slug is the single source of truth for
  // station, linked-course completion, and assignUsers visibility — do not
  // re-block a 200 OK response with the partial client-side `canRead` check.
  return { procedure: apiProc };
}

/** The procedure as cached on this device (the procedures list keeps
 *  every fetched procedure in localStorage), matched by slug or id.
 *  Returns null when absent — callers must still apply `canRead` and
 *  refresh from the API; this is a first paint, not the source of
 *  truth. */
export function getCachedProcedure(slugOrId: string): Procedure | null {
  const norm = slugOrId.toLowerCase();
  return (
    getProceduresStore().find(
      (p) => p.slug.toLowerCase() === norm || p.id.toLowerCase() === norm,
    ) ?? null
  );
}

// ----------------------------------------------------------------------------
// Library — categories: live backend only.
// Reads go through `services/categories/api.ts → fetchBackendCategories`
// (GET /api/v1/categories) and writes through the category hooks
// (create → POST /, rename → PATCH /:id, archive → POST /:id/archive,
// unarchive → POST /:id/unarchive). No mock store on this path.
// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------
// Uploads & AI Import (Mock Presigned Uploads)
// ----------------------------------------------------------------------------
