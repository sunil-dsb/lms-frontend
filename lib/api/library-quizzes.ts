import type { ApiError, Procedure, ProcedureQuizMode } from "../types";
import { ApiException } from "../errors";
import { SEED_QUIZZES, type Quiz } from "../quizzes";
import { getStored, setStored } from "../api-storage";
import { http } from "../http";

let mockQuizzes: Quiz[] = getStored("quizzes", SEED_QUIZZES);

export function getQuizzesStore(): Quiz[] {
  if (typeof window !== "undefined")
    mockQuizzes = getStored("quizzes", SEED_QUIZZES);
  return mockQuizzes;
}

function normalizeQuiz(raw: any): Quiz {
  const rawQuestions = Array.isArray(raw?.questions) ? raw.questions : [];
  const questions = rawQuestions.map((q: any) => {
    const promptText = q.prompt ?? q.question ?? { en: "", es: "" };
    const isSeq =
      q.type === "sequence" ||
      (q.type !== "multiple_choice" &&
        Array.isArray(q.sequenceItems) &&
        q.sequenceItems.length > 0);
    return {
      id: q.id || `q-${Math.random().toString(36).slice(2, 7)}`,
      type: isSeq ? ("sequence" as const) : ("multiple_choice" as const),
      prompt: promptText,
      question: promptText,
      choices: isSeq
        ? []
        : (q.choices ?? []).map((c: any) => ({
            id: c.id,
            label: c.label ?? { en: "", es: "" },
          })),
      correctChoiceId: isSeq ? "" : (q.correctChoiceId ?? ""),
      sequenceItems: isSeq
        ? Array.isArray(q.sequenceItems)
          ? q.sequenceItems.map((s: any) => ({
              id: s.id,
              label: s.label ?? { en: "", es: "" },
            }))
          : undefined
        : undefined,
    };
  });

  return {
    id: raw.id || raw._id || `quiz-${Date.now()}`,
    nameEn: raw.nameEn || "",
    nameEs: raw.nameEs || "",
    quizType: raw.quizType || "procedure",
    questions,
    attached: raw.attached ?? true,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    ...(raw.answersHidden
      ? { answersHidden: true, practiceLocked: Boolean(raw.practiceLocked) }
      : {}),
  };
}

/** Quizzes the server sent without answers, for people who take them. They stay
 *  out of the stored quizzes: the editors read those, and would save a quiz with
 *  no correct answers and its steps in the wrong order. */
const practiceQuizzes = new Map<string, Quiz>();

/** The quiz to show on a procedure page for whoever is signed in. */
export function getPracticeQuiz(id: string | null): Quiz | null {
  if (!id) return null;
  return practiceQuizzes.get(id) ?? getQuizById(id);
}

/** Look up every quiz in the centralised store / backend API.
 *  Uses GET /api/v1/quizzes and keeps local cache in sync. */
export async function listQuizzes(): Promise<{ quizzes: Quiz[] }> {
  try {
    const res = await http.get<any>("/api/v1/quizzes");
    const raw = res.data?.data ?? res.data;
    const items = Array.isArray(raw) ? raw : (raw?.quizzes ?? []);
    if (Array.isArray(items) && items.length > 0) {
      const normalized = items.map(normalizeQuiz);
      normalized.forEach((q) => {
        const store = getQuizzesStore();
        const existingIdx = store.findIndex((s) => s.id === q.id);
        if (existingIdx !== -1) {
          store[existingIdx] = q;
        } else {
          store.unshift(q);
        }
        setStored("quizzes", store);
      });
      return { quizzes: normalized };
    }
  } catch (err) {
    console.warn("listQuizzes API call failed, using store fallback:", err);
  }
  return { quizzes: [...getQuizzesStore()] };
}

export interface QuizRef {
  id: string;
  nameEn: string;
  nameEs: string;
  /** Short labels for each question (prompt + choices), used by audit diffs. */
  questions: string[];
}

/** Lightweight id → name/question lookup for audit-log references (GET
 *  /api/v1/quizzes/refs). Avoids downloading full quiz question bodies. */
export async function listQuizRefs(): Promise<QuizRef[]> {
  try {
    const res = await http.get<any>("/api/v1/quizzes/refs");
    const raw = res.data?.data ?? res.data;
    const items = Array.isArray(raw) ? raw : (raw?.quizzes ?? []);
    if (Array.isArray(items)) {
      return items
        .filter((q: any) => q?.id)
        .map((q: any) => ({
          id: q.id,
          nameEn: q.nameEn || "",
          nameEs: q.nameEs || "",
          questions: Array.isArray(q.questions)
            ? q.questions.map((question: unknown) => String(question))
            : [],
        }));
    }
  } catch (err) {
    console.warn("listQuizRefs API call failed, using store fallback:", err);
  }
  return getQuizzesStore().map((q) => ({
    id: q.id,
    nameEn: q.nameEn || "",
    nameEs: q.nameEs || "",
    questions: [],
  }));
}

const quizInFlight = new Map<string, Promise<Quiz | null>>();

/** Fetch a single quiz from GET /api/v1/quizzes/:id — no result cache, so
 *  every call hits the API (in-flight requests only are coalesced); falls
 *  back to the local store when the API is unreachable. */
export async function fetchQuizById(id: string): Promise<Quiz | null> {
  if (!id) return null;
  if (quizInFlight.has(id)) {
    return quizInFlight.get(id)!;
  }

  const promise = (async () => {
    try {
      const res = await http.get<any>(`/api/v1/quizzes/${id}`);
      const raw = res.data?.data?.quiz ?? res.data?.data ?? res.data;
      if (raw && (raw.id || raw.questions)) {
        const q = normalizeQuiz(raw);
        const store = getQuizzesStore();
        if (q.answersHidden) {
          practiceQuizzes.set(q.id, q);
          setStored(
            "quizzes",
            store.filter((s) => s.id !== q.id),
          );
          return q;
        }
        practiceQuizzes.delete(q.id);
        const idx = store.findIndex((s) => s.id === q.id);
        if (idx !== -1) {
          store[idx] = q;
        } else {
          store.unshift(q);
        }
        setStored("quizzes", store);
        return q;
      }
    } catch (err) {
      console.warn(
        `fetchQuizById(${id}) API call failed, using local-store fallback:`,
        err,
      );
    } finally {
      quizInFlight.delete(id);
    }
    return getQuizById(id);
  })();

  quizInFlight.set(id, promise);
  return promise;
}

/** Sync lookup for a single quiz by id from the cached store. */
export function getQuizById(id: string | null): Quiz | null {
  if (!id) return null;
  const store = getQuizzesStore();
  const found = store.find((q) => q.id === id);
  if (found) return found;
  return SEED_QUIZZES.find((q) => q.id === id) ?? null;
}

/** Backend question ids are UUIDs; the editor stamps new rows with `q-…` /
 *  `id-…` handles. Only UUIDs travel as `id` — anything else omits it so
 *  the backend generates one (PUT semantics: id present = edit in place,
 *  absent = add new, missing existing = delete). */
function isUuidLike(v: string | undefined): boolean {
  return Boolean(
    v &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      v,
    ),
  );
}

/** A question the manager actually wrote — prompt or any choice has text.
 *  Blank seeded rows never travel to the backend. */
export function isQuizQuestionAuthored(
  q: Quiz["questions"][number] | any,
): boolean {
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

  const sequenceItems = q.sequenceItems;
  const hasSequenceItems =
    Array.isArray(sequenceItems) &&
    sequenceItems.some((s: any) => {
      if (!s) return false;
      const lbl = s.label ?? s.text;
      if (typeof lbl === "string") return lbl.trim().length > 0;
      return Boolean(
        String(lbl?.en ?? "").trim() || String(lbl?.es ?? "").trim(),
      );
    });

  return Boolean(promptText || hasChoices || hasSequenceItems);
}

/** Editor questions → backend payload. New rows drop their client `id`;
 *  existing UUID rows keep it; blank rows are dropped. */
function mapQuestionsForBackend(
  questions: Quiz["questions"],
): Record<string, any>[] {
  return questions.filter(isQuizQuestionAuthored).map((q) => {
    const isSeq = q.type === "sequence";
    const prompt = q.prompt ?? q.question ?? { en: "", es: "" };
    const rawEn =
      typeof prompt === "string" ? prompt : prompt.en || prompt.es || "";
    const rawEs =
      typeof prompt === "string" ? prompt : prompt.es || prompt.en || "";

    const defaultSeqEn = "Arrange the following steps in the correct order:";
    const defaultSeqEs = "Organiza los siguientes pasos en el orden correcto:";

    const promptEn = rawEn.trim() || (isSeq ? defaultSeqEn : "");
    const promptEs = rawEs.trim() || (isSeq ? defaultSeqEs : "");

    if (isSeq) {
      return {
        ...(isUuidLike(q.id) ? { id: q.id } : {}),
        type: "sequence",
        question: { en: promptEn, es: promptEs },
        prompt: { en: promptEn, es: promptEs },
        sequenceItems: (q.sequenceItems ?? []).map((s: any) => {
          const lbl = s.label ?? { en: "", es: "" };
          const en = typeof lbl === "string" ? lbl : lbl.en || lbl.es || "";
          const es = typeof lbl === "string" ? lbl : lbl.es || lbl.en || "";
          return {
            id: s.id,
            label: { en: en || es, es: es || en },
          };
        }),
      };
    }

    return {
      ...(isUuidLike(q.id) ? { id: q.id } : {}),
      type: "multiple_choice",
      question: { en: promptEn, es: promptEs },
      prompt: { en: promptEn, es: promptEs },
      choices: (q.choices ?? []).map((c: any) => {
        const lbl = c.label ?? { en: "", es: "" };
        const en = typeof lbl === "string" ? lbl : lbl.en || lbl.es || "";
        const es = typeof lbl === "string" ? lbl : lbl.es || lbl.en || "";
        return {
          ...(c.id ? { id: c.id } : {}),
          label: { en: en || es, es: es || en },
        };
      }),
      correctChoiceId: q.correctChoiceId,
    };
  });
}

/** Create a quiz via POST /api/v1/quizzes.
 *  Payload matches: { nameEn, nameEs, quizType, questions: [...] } */
export async function createQuiz(input: {
  nameEn?: string;
  nameEs?: string;
  quizType?: string;
  questions: Quiz["questions"];
  attached?: boolean;
}): Promise<{ quiz: Quiz }> {
  const payload = {
    nameEn: input.nameEn || "Procedure Quiz",
    nameEs: input.nameEs || "Cuestionario de Procedimiento",
    quizType: input.quizType || "procedure",
    questions: mapQuestionsForBackend(input.questions),
  };

  try {
    const res = await http.post<any>("/api/v1/quizzes", payload);
    const raw = res.data?.data?.quiz ?? res.data?.data ?? res.data;
    if (raw && (raw.id || raw.questions)) {
      const created = normalizeQuiz({
        ...raw,
        attached: input.attached ?? true,
      });
      const store = getQuizzesStore();
      store.unshift(created);
      setStored("quizzes", store);
      return { quiz: created };
    }
  } catch (err) {
    console.error("createQuiz API call failed:", err);
    if (err instanceof ApiException) throw err;
  }

  const now = new Date().toISOString();
  const fallbackQuiz: Quiz = {
    id: `quiz-${Date.now()}`,
    nameEn: payload.nameEn,
    nameEs: payload.nameEs,
    quizType: payload.quizType,
    questions: input.questions,
    attached: input.attached ?? true,
    createdAt: now,
    updatedAt: now,
  };
  mockQuizzes = [fallbackQuiz, ...getQuizzesStore()];
  setStored("quizzes", mockQuizzes);
  return { quiz: fallbackQuiz };
}

/** Update a quiz via PUT /api/v1/quizzes/:id (single-payload edit).
 *  Question `id` present (UUID) = edit in place; absent = add new (backend
 *  generates a UUID); an existing question omitted from the array = delete.
 *  Falls back to the local store when the API is unreachable. */
export async function updateQuiz(
  id: string,
  patch: Partial<Pick<Quiz, "attached" | "questions" | "nameEn" | "nameEs">> & {
    quizType?: string;
    procedureId?: string;
  },
): Promise<{ quiz: Quiz }> {
  try {
    const putPayload: Record<string, any> = {
      quizType: patch.quizType || "procedure",
    };
    if (patch.nameEn) putPayload.nameEn = patch.nameEn;
    if (patch.nameEs) putPayload.nameEs = patch.nameEs;
    if (patch.procedureId && isUuidLike(patch.procedureId)) {
      putPayload.procedureId = patch.procedureId;
    }
    if (patch.questions) {
      putPayload.questions = mapQuestionsForBackend(patch.questions);
    }
    const res = await http.patch<any>(`/api/v1/quizzes/${id}`, putPayload);
    const raw = res.data?.data?.quiz ?? res.data?.data ?? res.data;
    if (raw && (raw.id || raw.questions)) {
      const updated = normalizeQuiz({
        ...raw,
        attached: patch.attached ?? true,
      });
      const store = getQuizzesStore();
      const idx = store.findIndex((s) => s.id === id);
      if (idx !== -1) store[idx] = updated;
      else store.unshift(updated);
      setStored("quizzes", store);
      return { quiz: updated };
    }
  } catch (err) {
    console.error(`updateQuiz(${id}) API call failed:`, err);
    if (err instanceof ApiException) throw err;
  }

  const store = getQuizzesStore();
  const idx = store.findIndex((q) => q.id === id);
  if (idx === -1) {
    throw new ApiException(404, "NOT_FOUND", `Quiz ${id} not found`);
  }
  const updated: Quiz = {
    ...store[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  const next = [...store];
  next[idx] = updated;
  mockQuizzes = next;
  setStored("quizzes", mockQuizzes);
  return { quiz: updated };
}

/** Delete a quiz via DELETE /api/v1/quizzes/:id and evict it locally.
 *  The backend nulls `quizId` on procedures referencing it. A 404 (already
 *  gone) still counts as success; demo/local ids skip the network call. */
export async function deleteQuiz(id: string): Promise<{ ok: true }> {
  if (isUuidLike(id)) {
    try {
      await http.delete(`/api/v1/quizzes/${id}`);
    } catch (err) {
      // Already deleted server-side — local eviction below still applies.
      if (!(err instanceof ApiException) || err.status !== 404) throw err;
    }
  }
  const store = getQuizzesStore().filter((q) => q.id !== id);
  mockQuizzes = store;
  setStored("quizzes", store);
  return { ok: true };
}

/** Check one practice answer via POST /api/v1/quizzes/:id/check-answer. Refused
 *  with `QUIZ_PRACTICE_LOCKED` while a course still has to be passed with it. */
export async function checkQuizAnswerApi(
  quizId: string,
  input: { questionId: string; sequenceOrder?: string[]; choiceId?: string },
): Promise<{ questionId: string; isCorrect: boolean; type: string }> {
  const res = await http.post<any>(
    `/api/v1/quizzes/${quizId}/check-answer`,
    input,
  );
  const data = res.data?.data ?? res.data;
  return data;
}
