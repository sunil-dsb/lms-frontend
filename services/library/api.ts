/**
 * Library data layer — integrates with backend /api/v1/procedures endpoints.
 *
 * Endpoints:
 * - GET  /api/v1/procedures       (List Procedures, Bearer auth)
 * - GET  /api/v1/procedures/:slug  (Get Procedure by slug)
 * - POST /api/v1/procedures       (Create Procedure, Bearer auth)
 */

import http from "@/lib/http";
import { LIBRARY_ENDPOINTS } from "./endpoints";
import type { Procedure, CreateProcedureInput, Category } from "@/lib/types";
import type {
  ProcedureFilterOptions,
  AssignedProceduresFilterOptions,
} from "./types";
import { normalizeBackendProcedure, normalizeBlocks } from "./normalization";
export { normalizeBackendProcedure } from "./normalization";

function makeHeaders(cookieHeader?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (cookieHeader) {
    headers["Cookie"] = cookieHeader;
    const tokenMatch = cookieHeader.match(/(?:^|;\s*)lms_token=([^;]+)/);
    if (tokenMatch) {
      headers["Authorization"] = `Bearer ${decodeURIComponent(tokenMatch[1])}`;
    }
  }
  return headers;
}

export function isUuid(val: string | null | undefined): boolean {
  if (!val) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val,
  );
}
//here chnages needed

/** POST /api/v1/procedures/import — upload a doc/pdf/txt file and get back
 *  a generated draft procedure. Multipart `file` field; the server creates
 *  the draft (status: draft) and returns it. AI generation is slow, so
 *  callers should pass a long timeout + AbortSignal. */
export async function importProcedure(
  file: File,
  opts?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<Procedure> {
  const form = new FormData();
  form.append("file", file, file.name);
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.IMPORT, form, {
    signal: opts?.signal,
    timeout: opts?.timeoutMs ?? 120_000,
  });
  if (!data.data?.procedure) {
    throw new Error("Backend did not return imported procedure");
  }
  return normalizeBackendProcedure(data.data.procedure);
}

/** Default page size for full-list reads (counts, client filters). The backend
 *  defaults to `limit=10` when omitted — restaurant scale (50–100 docs) fits
 *  comfortably in one page, so one bounded request replaces paging logic. */
export const PROCEDURES_LIST_LIMIT = 200;

export async function fetchProcedures(
  options: ProcedureFilterOptions = {},
  _isAdmin = false,
  cookieHeader?: string,
  categoriesPromise?: Promise<Category[]>,
): Promise<{ procedures: Procedure[]; total?: number }> {
  const headers = makeHeaders(cookieHeader);
  const limit = options.limit ?? PROCEDURES_LIST_LIMIT;
  const page = options.page ?? 1;
  const search = options.search ?? options.q ?? undefined;

  const validCategoryIds = options.categoryIds?.filter((id) => isUuid(id));
  const validSubcategoryIds = options.subcategoryIds?.filter((id) =>
    isUuid(id),
  );
  const validStationIds = options.stationIds?.filter((id) => isUuid(id));
  const validStatus =
    options.status &&
    ["draft", "published", "archived"].includes(options.status)
      ? options.status
      : undefined;
  const isPromo = options.isPromo;

  // ID-list filters and status filters live on GET /procedures/filter; plain search/page
  // stay on GET /procedures. Both return { procedures, meta }.
  const useFilter =
    (validCategoryIds?.length ?? 0) > 0 ||
    (validSubcategoryIds?.length ?? 0) > 0 ||
    (validStationIds?.length ?? 0) > 0 ||
    Boolean(validStatus) ||
    isPromo !== undefined;

  const params: Record<string, any> = { page, limit };
  if (validStatus) params.status = validStatus;
  if (isPromo !== undefined) params.isPromo = String(isPromo);
  if (search) params.search = search;
  if (useFilter) {
    if (validCategoryIds?.length)
      params.categoryIds = validCategoryIds.join(",");
    if (validSubcategoryIds?.length)
      params.subcategoryIds = validSubcategoryIds.join(",");
    if (validStationIds?.length) params.stationIds = validStationIds.join(",");
  }

  const { data } = await http.get<{
    success: boolean;
    data: {
      procedures: Procedure[];
      meta?: { total: number; totalPages: number };
    };
  }>(useFilter ? LIBRARY_ENDPOINTS.FILTER : LIBRARY_ENDPOINTS.LIST, {
    headers: Object.keys(headers).length ? headers : undefined,
    params,
  });

  const rawList = Array.isArray(data.data?.procedures)
    ? data.data.procedures
    : [];
  const procedures = rawList.map(normalizeBackendProcedure);
  await resolveBackendCategories(procedures, cookieHeader, categoriesPromise);
  const total = data.data?.meta?.total ?? procedures.length;
  return { procedures, total };
}

/** Resolves each row's category from backend category list. When the caller
 *  already fetches the list (the page's own useBackendCategories query), it
 *  passes that promise so this reuses the same single GET /categories instead
 *  of firing a second, sequential one. */
async function resolveBackendCategories(
  procedures: Procedure[],
  cookieHeader?: string,
  categoriesPromise?: Promise<Category[]>,
): Promise<void> {
  const needsResolution = procedures.some(
    (p) => !p.category && p.subcategoryId,
  );
  if (!needsResolution) return;
  try {
    const { fetchBackendCategories, backendSlug } =
      await import("@/services/categories/api");
    const cats = categoriesPromise
      ? await categoriesPromise
      : await fetchBackendCategories({}, cookieHeader);
    const byId = new Map(cats.map((c) => [c.id, c]));
    const subSeen = new Set<string>();
    for (const p of procedures) {
      const sub = (
        p as unknown as {
          subcategory?: {
            id: string;
            categoryId: string;
            nameEn: string;
            nameEs: string;
          } | null;
        }
      ).subcategory;
      if (!sub) continue;
      const cat = byId.get(sub.categoryId);
      if (!cat) continue;
      if (!p.category) p.category = cat;
      if (!subSeen.has(sub.id)) {
        subSeen.add(sub.id);
        cat.subcategories = [
          ...(cat.subcategories ?? []),
          {
            id: sub.id,
            slug: backendSlug(sub.nameEn),
            nameEn: sub.nameEn,
            nameEs: sub.nameEs,
            categoryId: sub.categoryId,
          },
        ];
      }
    }
  } catch {}
}

export async function fetchAssignedProcedures(
  options: AssignedProceduresFilterOptions = {},
  cookieHeader?: string,
  categoriesPromise?: Promise<Category[]>,
): Promise<{
  procedures: Procedure[];
  total: number;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}> {
  const headers = makeHeaders(cookieHeader);
  const params: Record<string, any> = {};

  if (
    options.scope === "mine" ||
    options.scope === "all" ||
    options.scope === "promos"
  ) {
    params.scope = options.scope;
  }
  if (options.isPromo !== undefined) {
    params.isPromo = options.isPromo;
  }
  if (options.categoryId && isUuid(options.categoryId)) {
    params.categoryId = options.categoryId;
  }
  if (options.page != null) {
    params.page = options.page;
  }
  if (options.limit != null) {
    params.limit = options.limit;
  }
  if (options.search && options.search.trim()) {
    params.search = options.search.trim();
  }

  const { data } = await http.get<{
    success: boolean;
    data: {
      procedures: any[];
      meta?: { page: number; limit: number; total: number; totalPages: number };
    };
  }>(LIBRARY_ENDPOINTS.ASSIGNED, {
    headers: Object.keys(headers).length ? headers : undefined,
    params,
  });

  const rawList = Array.isArray(data.data?.procedures)
    ? data.data.procedures
    : [];
  const procedures = rawList.map(normalizeBackendProcedure);
  await resolveBackendCategories(procedures, cookieHeader, categoriesPromise);
  const total = data.data?.meta?.total ?? procedures.length;
  return { procedures, total, meta: data.data?.meta };
}

const procedureInFlight = new Map<string, Promise<Procedure>>();

/** Result cache removed — always returns undefined so callers fall through
 *  to fetchProcedureById; kept because components still call it. */
export function getCachedProcedure(_idOrSlug: string): Procedure | undefined {
  return undefined;
}

export async function fetchProcedureById(
  slugOrId: string,
  _isAdmin = false,
  cookieHeader?: string,
  trainingCourseId?: string,
): Promise<Procedure> {
  if (!slugOrId) throw new Error("Missing procedure id or slug");
  if (!cookieHeader && procedureInFlight.has(slugOrId)) {
    return procedureInFlight.get(slugOrId)!;
  }

  const promise = (async () => {
    const headers = makeHeaders(cookieHeader);
    try {
      const { data } = await http.get<{
        success: boolean;
        data: { procedure: Procedure };
      }>(LIBRARY_ENDPOINTS.GET(slugOrId), {
        headers: Object.keys(headers).length ? headers : undefined,
        params: trainingCourseId ? { trainingCourseId } : undefined,
      });

      if (data.data?.procedure) {
        const proc = normalizeBackendProcedure(data.data.procedure);
        (proc as any)._isDetail = true;
        await resolveBackendCategories([proc], cookieHeader);
        return proc;
      }
    } catch (err) {
      try {
        const { listAvailableSops } = await import("@/lib/mock-training");
        const mockMatch = listAvailableSops().find(
          (p) => p.id === slugOrId || p.slug === slugOrId,
        );
        if (mockMatch) return mockMatch;
      } catch {
        // ignore
      }
      throw err;
    } finally {
      if (!cookieHeader) procedureInFlight.delete(slugOrId);
    }
    throw new Error(`Procedure not found: ${slugOrId}`);
  })();

  if (!cookieHeader) procedureInFlight.set(slugOrId, promise);
  return promise;
}

/** Persist the employee's review of the procedure's current content revision. */
export async function markProcedureReviewed(
  idOrSlug: string,
  revision: number,
): Promise<void> {
  await http.post(`${LIBRARY_ENDPOINTS.GET(idOrSlug)}/review`, { revision });
}

export async function fetchProcedureVersions(
  idOrSlug: string,
  cookieHeader?: string,
): Promise<Procedure[]> {
  const headers = makeHeaders(cookieHeader);
  const { data } = await http.get<{
    success: boolean;
    data: { versions: Procedure[] };
  }>(LIBRARY_ENDPOINTS.VERSIONS(idOrSlug), {
    headers: Object.keys(headers).length ? headers : undefined,
  });

  const rawVersions = data.data?.versions ?? [];
  const normalized = rawVersions.map((v) => normalizeBackendProcedure(v));
  await resolveBackendCategories(normalized, cookieHeader);
  return normalized;
}

/** Backend PUT/POST validate against the full create schema, so every
 *  write must ship the complete payload. Shared between create and
 *  update: titles/purposes fall back across languages, blocks get
 *  normalised, and mock-only ids are mapped to their real UUIDs. */
function buildProcedurePayload(
  input: Partial<CreateProcedureInput>,
): Record<string, any> {
  let titleEn = (input.titleEn || input.titleEs || "Untitled Procedure").trim();
  let titleEs = (
    input.titleEs ||
    input.titleEn ||
    "Procedimiento sin título"
  ).trim();
  if (titleEn.length > 200) titleEn = titleEn.slice(0, 200);
  if (titleEs.length > 200) titleEs = titleEs.slice(0, 200);

  const purposeEn =
    (input.purposeEn || input.purposeEs || titleEn).trim() || titleEn;
  const purposeEs =
    (input.purposeEs || input.purposeEn || titleEs).trim() || titleEs;

  const blocksEn = normalizeBlocks(input.bodyEn?.blocks ?? []);
  const blocksEs = normalizeBlocks(input.bodyEs?.blocks ?? []);

  const finalBlocksEn =
    blocksEn.length > 0
      ? blocksEn
      : [
          {
            id: "b-init-1",
            kind: "text",
            body: { en: purposeEn, es: purposeEs },
          },
        ];
  const finalBlocksEs =
    blocksEs.length > 0
      ? blocksEs
      : [
          {
            id: "b-init-1",
            kind: "text",
            body: { en: purposeEn, es: purposeEs },
          },
        ];

  // Only live UUIDs go out — the wizard resolves mock picks to live ids
  // before calling. Anything else becomes null (backend-valid: a
  // procedure may live without a subcategory) instead of a dead UUID
  // that dies with SUBCATEGORY_NOT_FOUND.
  const subcategoryId = isUuid(input.subcategoryId)
    ? input.subcategoryId
    : null;
  const stationId = isUuid(input.stationId)
    ? input.stationId
    : input.stationScope?.stationIds?.[0] &&
        isUuid(input.stationScope.stationIds[0])
      ? input.stationScope.stationIds[0]
      : input.audience?.stationIds?.[0] && isUuid(input.audience.stationIds[0])
        ? input.audience.stationIds[0]
        : null;
  const quizId = isUuid(input.quizId) ? input.quizId : null;
  const procedureImage =
    typeof input.procedureImage === "string" && input.procedureImage.length > 0
      ? input.procedureImage
      : typeof input.iconImageUrl === "string" && input.iconImageUrl.length > 0
        ? input.iconImageUrl
        : null;

  // An explicit empty list means clear the assignment. Only fall back to the
  // audience when assignUsers was not supplied at all.
  const rawAssignUsers = Array.isArray(input.assignUsers)
    ? input.assignUsers
    : (input.audience?.employeeIds ?? []);
  const validUsers = rawAssignUsers.filter(isUuid);

  const payload: Record<string, any> = {
    titleEn,
    titleEs,
    purposeEn,
    purposeEs,
    status: input.status === "published" ? "published" : "draft",
    bodyEn: { blocks: finalBlocksEn },
    bodyEs: { blocks: finalBlocksEs },
  };

  if (subcategoryId) payload.subcategoryId = subcategoryId;
  // Always explicit: a UUID for station-specific, or null for general
  // categories (applies to all stations). Backend also defaults omission
  // to null, but sending it states the intent.
  payload.stationId = stationId;
  // Full station allocation. General categories send every station id;
  // station-specific ones the single pick. Resolution chain: explicit
  // `stationIds` → stationScope → audience. The live backend is
  // non-strict zod, so the array is stripped today and applied the
  // moment the API accepts multi-station.
  const stationIds = (
    Array.isArray(input.stationIds) && input.stationIds.length > 0
      ? input.stationIds
      : input.stationScope?.stationIds?.length
        ? input.stationScope.stationIds
        : (input.audience?.stationIds ?? [])
  ).filter(isUuid);
  if (stationIds.length > 0) payload.stationIds = stationIds;
  if (quizId) payload.quizId = quizId;
  if (procedureImage) {
    payload.procedureImage = procedureImage;
  } else if (input.procedureImage === null || input.iconImageUrl === null) {
    payload.procedureImage = null;
  }
  if (Array.isArray(input.assignUsers) || input.audience?.employeeIds) {
    payload.assignUsers = validUsers;
  }

  if (typeof input.isPromo === "boolean") {
    payload.isPromo = input.isPromo;
    payload.promoExpiresAt =
      input.isPromo && input.promoExpiresAt ? input.promoExpiresAt : null;
    payload.promoStartsAt =
      input.isPromo && input.promoStartsAt ? input.promoStartsAt : null;
    payload.promoAudience = input.promoAudience ?? "station";
  }

  if (input.createNewVersion !== undefined) {
    payload.createNewVersion = input.createNewVersion;
  }
  if (input.bumpLinkedCourses !== undefined) {
    payload.bumpLinkedCourses = input.bumpLinkedCourses;
  }
  if (input.changeSummaryEn !== undefined) {
    payload.changeSummaryEn = input.changeSummaryEn;
  }
  if (input.changeSummaryEs !== undefined) {
    payload.changeSummaryEs = input.changeSummaryEs;
  }
  if (input.showInListing !== undefined) {
    payload.showInListing = input.showInListing;
  }

  return payload;
}

/** The backend's returned row, merged back onto the caller's intent so
 *  fields the API doesn't echo (stationScope, audience, …) survive. */
function normalizeWrittenProcedure(
  apiProcedure: Procedure,
  input: Partial<CreateProcedureInput>,
): Procedure {
  return {
    ...apiProcedure,
    subcategoryId:
      "subcategoryId" in input
        ? (input.subcategoryId ?? null)
        : apiProcedure.subcategoryId,
    stationScope: input.stationScope ?? null,
    iconImageUrl:
      input.iconImageUrl ??
      apiProcedure.iconImageUrl ??
      (apiProcedure as { procedureImage?: string | null }).procedureImage ??
      null,
    version: apiProcedure.version ?? input.version ?? 1,
    isArchived: apiProcedure.isArchived ?? false,
    audience: input.audience ?? null,
    protection: input.protection ?? "standard",
    quizId: input.quizId ?? null,
    linkedTrainingId: input.linkedTrainingId ?? null,
    quizMode: input.quizMode ?? "training",
    isPromo:
      "isPromo" in input
        ? (input.isPromo ?? false)
        : (apiProcedure.isPromo ?? false),
    promoExpiresAt:
      "promoExpiresAt" in input
        ? (input.promoExpiresAt ?? null)
        : (apiProcedure.promoExpiresAt ?? null),
    promoStartsAt:
      "promoStartsAt" in input
        ? (input.promoStartsAt ?? null)
        : (apiProcedure.promoStartsAt ?? null),
    promoEmployeeIds:
      "promoEmployeeIds" in input
        ? (input.promoEmployeeIds ?? [])
        : (apiProcedure.assignUsers?.map((u) =>
            typeof u === "string" ? u : (u as { id: string }).id,
          ) ?? []),
    promoAudience:
      input.promoAudience ?? apiProcedure.promoAudience ?? "station",
  };
}

export async function createProcedure(
  input: CreateProcedureInput,
  cookieHeader?: string,
): Promise<Procedure> {
  const payload = buildProcedurePayload(input);
  const headers = makeHeaders(cookieHeader);

  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.CREATE, payload, {
    headers: Object.keys(headers).length ? headers : undefined,
  });

  if (data.data?.procedure) {
    return normalizeWrittenProcedure(data.data.procedure, input);
  }

  throw new Error("Backend did not return created procedure");
}

/** PUT /api/v1/procedures/:id — the backend validates with the same
 *  full create schema, so this ships a complete payload, not a patch. */
export async function updateProcedure(
  id: string,
  input: Partial<CreateProcedureInput>,
  cookieHeader?: string,
): Promise<Procedure> {
  const payload = buildProcedurePayload(input);
  const headers = makeHeaders(cookieHeader);

  const { data } = await http.patch<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.UPDATE(id), payload, {
    headers: Object.keys(headers).length ? headers : undefined,
  });

  if (data.data?.procedure) {
    return normalizeWrittenProcedure(data.data.procedure, input);
  }

  throw new Error("Backend did not return updated procedure");
}

/** PATCH /api/v1/procedures/:id/station — replace the station allocation.
 *  Sends the array form (`stationIds`) the multi-station backend expects;
 *  `null` / empty clears the allocation (general = every station). The
 *  backend also still accepts a single `stationId` for older clients.
 *  Super_admin only. Returns the updated row. */
export async function updateProcedureStation(
  id: string,
  stationIdOrIds: string | string[] | null,
): Promise<Procedure> {
  const ids = Array.isArray(stationIdOrIds)
    ? stationIdOrIds
    : stationIdOrIds
      ? [stationIdOrIds]
      : null;

  const { data } = await http.patch<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.UPDATE_STATION(id), {
    stationIds: ids && ids.length > 0 ? ids : null,
  });

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return updated procedure");
}

export const updateProcedureStations = updateProcedureStation;

export interface UpdateProcedurePromoInput {
  isPromo: boolean;
  promoStartsAt?: string | null;
  promoExpiresAt?: string | null;
  promoAudience?: "station" | "everyone";
  assignUsers?: string[];
  stationIds?: string[];
}

export async function updateProcedurePromo(
  id: string,
  input: UpdateProcedurePromoInput,
): Promise<Procedure> {
  const { data } = await http.patch<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.UPDATE_PROMO(id), input);

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return updated procedure");
}

/** POST /api/v1/procedures/:id/publish — one-click draft → published.
 *  409 when already published or archived. */
export async function publishProcedure(id: string): Promise<Procedure> {
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.PUBLISH(id));

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return published procedure");
}

/** POST /api/v1/procedures/:id/archive — soft delete (recoverable via
 *  unarchive). For permanent removal see `deleteProcedure` (DELETE). */
export async function archiveProcedure(id: string): Promise<Procedure> {
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.ARCHIVE(id));

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return archived procedure");
}

/** POST /api/v1/procedures/:id/unarchive — restores an archived procedure. */
export async function unarchiveProcedure(id: string): Promise<Procedure> {
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.UNARCHIVE(id));

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return unarchived procedure");
}

/** DELETE /api/v1/procedures/:id — permanent removal (super_admin).
 *  404 when the row doesn't exist. */
export async function deleteProcedure(id: string): Promise<{ ok: true }> {
  await http.delete(LIBRARY_ENDPOINTS.DELETE(id));
  return { ok: true };
}

/** Fields a partial update may carry. The backend PATCH (when it lands)
 *  validates only present fields — same rules as the full schema, applied
 *  per field. `isArchived` is NOT sent here: archiving stays on the
 *  dedicated archive/unarchive routes (zod strips unknown keys, so sending
 *  it via PATCH would silently no-op). */
export interface ProcedurePatchInput {
  titleEn?: string;
  titleEs?: string;
  purposeEn?: string;
  purposeEs?: string;
  subcategoryId?: string | null;
  stationId?: string | null;
  stationIds?: string[] | null;
  quizId?: string | null;
  procedureImage?: string | null;
  assignUsers?: string[] | null;
  status?: Procedure["status"];
  isPromo?: boolean;
  promoStartsAt?: string | null;
  promoExpiresAt?: string | null;
  promoAudience?: "station" | "everyone";
}

/** PATCH /api/v1/procedures/:id — partial update: only changed fields.
 *  Throws the backend's ApiException on real failures (400 validation,
 *  401/403 auth). A 404 with an empty/HTML body (`code 'UNKNOWN'`) or 405
 *  means the route doesn't exist yet — callers fall back while waiting. */
export async function patchProcedure(
  id: string,
  patch: ProcedurePatchInput,
): Promise<Procedure> {
  const { data } = await http.patch<{
    success: boolean;
    message: string;
    data: { procedure: Procedure };
  }>(LIBRARY_ENDPOINTS.UPDATE(id), patch);

  if (data.data?.procedure) {
    return normalizeBackendProcedure(data.data.procedure);
  }

  throw new Error("Backend did not return patched procedure");
}

export interface GenerateQuizApiInput {
  procedureId?: string;
  procedure?: {
    titleEn?: string;
    titleEs?: string;
    purposeEn?: string;
    purposeEs?: string;
    blocks?: Array<Record<string, unknown>>;
    ingredients?: Array<Record<string, unknown>>;
  };
  config?: {
    totalQuestions?: number;
    mcqCount?: number;
    sequenceCount?: number;
  };
}

export interface GeneratedQuizApiResponse {
  nameEn: string;
  nameEs: string;
  questions: Array<{
    id: string;
    type?: "multiple_choice" | "sequence";
    prompt?: { en: string; es: string };
    question?: { en: string; es: string };
    choices?: Array<{ id: string; label: { en: string; es: string } }>;
    correctChoiceId?: string;
    sequenceItems?: Array<{ id: string; label: { en: string; es: string } }>;
  }>;
  advisory?: string | null;
}

export interface GenerateChapterQuizApiInput {
  chapterId?: string;
  chapter?: {
    courseId?: string;
    courseName?: string;
    chapterNumber?: number;
    titleEn?: string;
    titleEs?: string;
    purposeEn?: string;
    purposeEs?: string;
    blocks?: Array<Record<string, unknown>>;
  };
  config?: {
    totalQuestions?: number;
    mcqCount?: number;
    sequenceCount?: number;
  };
}

/** POST /api/v1/quizzes/generate-from-procedure — generate a bilingual quiz with AI.
 *  Accepts either in-memory draft procedure content or a saved procedureId. */
export async function generateQuizFromProcedure(
  payload: GenerateQuizApiInput,
  opts?: { signal?: AbortSignal },
): Promise<GeneratedQuizApiResponse> {
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: GeneratedQuizApiResponse;
  }>("/api/v1/quizzes/generate-from-procedure", payload, {
    timeout: 60_000,
    signal: opts?.signal,
  });

  if (data.data?.questions) {
    return data.data;
  }

  throw new Error("Backend did not return generated quiz questions");
}

/** POST /api/v1/quizzes/generate-from-chapter — generate a bilingual quiz with AI from a course chapter.
 *  Accepts either in-memory draft chapter content or a saved chapterId. */
export async function generateQuizFromChapter(
  payload: GenerateChapterQuizApiInput,
  opts?: { signal?: AbortSignal },
): Promise<GeneratedQuizApiResponse> {
  const { data } = await http.post<{
    success: boolean;
    message: string;
    data: GeneratedQuizApiResponse;
  }>("/api/v1/quizzes/generate-from-chapter", payload, {
    timeout: 60_000,
    signal: opts?.signal,
  });

  if (data.data?.questions) {
    return data.data;
  }

  throw new Error("Backend did not return generated quiz questions");
}
