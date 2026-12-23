import type { ProcedureQuiz, ProcedureQuizQuestion } from "@/lib/types";

export const MIN_CHOICES = 2;
export const MAX_CHOICES = 6;
export const LANGS: Array<"en" | "es"> = ["en", "es"];

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return `id-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyQuestion(
  type: "multiple_choice" | "sequence" = "multiple_choice",
): ProcedureQuizQuestion {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `q-${Math.random().toString(36).slice(2, 10)}`,
    type,
    prompt: { en: "", es: "" },
    choices: Array.from({ length: 4 }, () => ({
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `c-${Math.random().toString(36).slice(2, 10)}`,
      label: { en: "", es: "" },
    })),
    correctChoiceId: "",
    sequenceItems: Array.from({ length: 3 }, () => ({
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `s-${Math.random().toString(36).slice(2, 10)}`,
      label: { en: "", es: "" },
    })),
  };
}

export function makeBlankQuiz(): ProcedureQuiz {
  return { questions: [emptyQuestion()], attached: true };
}

export function cleanQuestionForEditor(
  q: ProcedureQuizQuestion,
): ProcedureQuizQuestion {
  const isSeq = q.type === "sequence";
  const choices = (q.choices || []).map((c) => ({
    id: c.id || makeId(),
    label: {
      en: typeof c.label === "string" ? c.label : (c.label?.en ?? ""),
      es: typeof c.label === "string" ? c.label : (c.label?.es ?? ""),
    },
  }));
  const sequenceItems = (
    q.sequenceItems && q.sequenceItems.length > 0
      ? q.sequenceItems
      : Array.from({ length: 3 }, () => ({
          id: makeId(),
          label: { en: "", es: "" },
        }))
  ).map((s) => ({
    id: s.id || makeId(),
    label: {
      en: typeof s.label === "string" ? s.label : (s.label?.en ?? ""),
      es: typeof s.label === "string" ? s.label : (s.label?.es ?? ""),
    },
  }));

  // Prevent cross-contamination: if question is multiple_choice and sequenceItems was copied from choices
  if (!isSeq && choices.length > 0 && choices.length === sequenceItems.length) {
    const isDupe = choices.every(
      (c, i) =>
        (c.label.en || "").trim() ===
          (sequenceItems[i]?.label.en || "").trim() &&
        (c.label.es || "").trim() ===
          (sequenceItems[i]?.label.es || "").trim() &&
        Boolean((c.label.en || "").trim() || (c.label.es || "").trim()),
    );
    if (isDupe) {
      sequenceItems.splice(
        0,
        sequenceItems.length,
        ...Array.from({ length: 3 }, () => ({
          id: makeId(),
          label: { en: "", es: "" },
        })),
      );
    }
  }

  // Prevent cross-contamination: if question is sequence and choices was copied from sequenceItems
  if (
    isSeq &&
    sequenceItems.length > 0 &&
    sequenceItems.length === choices.length
  ) {
    const isDupe = sequenceItems.every(
      (s, i) =>
        (s.label.en || "").trim() === (choices[i]?.label.en || "").trim() &&
        (s.label.es || "").trim() === (choices[i]?.label.es || "").trim() &&
        Boolean((s.label.en || "").trim() || (s.label.es || "").trim()),
    );
    if (isDupe) {
      choices.splice(
        0,
        choices.length,
        ...Array.from({ length: 3 }, () => ({
          id: makeId(),
          label: { en: "", es: "" },
        })),
      );
    }
  }

  return {
    id: q.id || makeId(),
    type: isSeq ? ("sequence" as const) : ("multiple_choice" as const),
    sourceProcedureId: q.sourceProcedureId,
    sourceProcedureTitle: q.sourceProcedureTitle,
    prompt: {
      en:
        typeof q.prompt === "string"
          ? q.prompt
          : (q.prompt?.en ?? q.question?.en ?? ""),
      es:
        typeof q.prompt === "string"
          ? q.prompt
          : (q.prompt?.es ?? q.question?.es ?? ""),
    },
    choices:
      choices.length >= 2
        ? choices
        : Array.from({ length: 3 }, () => ({
            id: makeId(),
            label: { en: "", es: "" },
          })),
    correctChoiceId:
      q.correctChoiceId && choices.some((c) => c.id === q.correctChoiceId)
        ? q.correctChoiceId
        : choices[0]?.id || "",
    sequenceItems:
      sequenceItems.length >= 2
        ? sequenceItems
        : Array.from({ length: 3 }, () => ({
            id: makeId(),
            label: { en: "", es: "" },
          })),
  };
}

/** One line per question for the AI generator: the prompt plus its correct
 *  answer, or its steps for a sequence (sequence prompts are nearly all
 *  "Arrange the steps in order"). Matches questionFingerprint in the backend. */
export function describeQuestion(q: ProcedureQuizQuestion): string {
  const prompt = (q.prompt?.en || q.prompt?.es || "").trim();
  if (!prompt) return "";
  if (q.type === "sequence") {
    const steps = (q.sequenceItems ?? [])
      .map((s) => (s.label?.en || s.label?.es || "").trim())
      .filter(Boolean);
    return `${prompt} Steps: ${steps.join("; ")}`.slice(0, 1000);
  }
  const correct = q.choices.find((c) => c.id === q.correctChoiceId);
  const answer = (correct?.label?.en || correct?.label?.es || "").trim();
  return (answer ? `${prompt} Answer: ${answer}` : prompt).slice(0, 1000);
}
