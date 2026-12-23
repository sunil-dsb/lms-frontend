"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { QuizAiModalDialog } from "./quiz-ai-modal-dialog";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { ProcedureQuizQuestion, ProcedureBlock } from "@/lib/types";
import {
  generateQuizFromProcedure,
  generateQuizFromChapter,
  type GenerateQuizApiInput,
  type GenerateChapterQuizApiInput,
} from "@/services/library/api";
import {
  LuSparkles,
  LuPlus,
  LuMinus,
  LuListOrdered,
  LuSquareCheck,
  LuCircleAlert,
  LuLoader,
  LuLayers,
  LuCheck,
} from "react-icons/lu";

export interface QuizAiModalProcedureContext {
  titleEn?: string;
  titleEs?: string;
  purposeEn?: string;
  purposeEs?: string;
  blocks?: ProcedureBlock[] | Array<Record<string, unknown>>;
  ingredients?: Array<Record<string, unknown>>;
}

export interface QuizAiModalChapterContext {
  courseId?: string;
  courseName?: string;
  chapterNumber?: number;
  titleEn?: string;
  titleEs?: string;
  purposeEn?: string;
  purposeEs?: string;
  blocks?: ProcedureBlock[] | Array<Record<string, unknown>>;
}

interface QuizAiModalProps {
  open: boolean;
  onClose: () => void;
  sourceType?: "procedure" | "chapter";
  procedureId?: string | null;
  procedureContext?: QuizAiModalProcedureContext | null;
  chapterId?: string | null;
  chapterContext?: QuizAiModalChapterContext | null;
  existingQuestionsCount?: number;
  /** Questions already in the quiz (prompt plus answer or steps), sent so
   *  the AI does not generate them again. */
  existingQuestions?: string[];
  onApplyQuestions: (
    questions: ProcedureQuizQuestion[],
    applyMode: "replace" | "append",
  ) => void;
}

const GENERATION_STEPS = [
  {
    en: "Scanning procedure content & recipe blocks...",
    es: "Escaneando contenido y recetas del procedimiento...",
  },
  {
    en: "Analyzing preparation steps, allergens & safety rules...",
    es: "Analizando pasos de cocci�n, al�rgenos y seguridad...",
  },
  {
    en: "Drafting bilingual question prompts (English & Spanish)...",
    es: "Redactando preguntas biling�es (ingl�s y espa�ol)...",
  },
  {
    en: "Formulating realistic answer choices & sequence order...",
    es: "Formulando opciones de respuesta y orden de secuencia...",
  },
  {
    en: "Validating answer keys & assembling quiz...",
    es: "Validando respuestas correctas y armando el quiz...",
  },
];

function extractBilingualText(raw: unknown): { en: string; es: string } {
  if (!raw) return { en: "", es: "" };
  if (typeof raw === "string") {
    const s = raw.trim();
    return { en: s, es: s };
  }
  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    // 1. Nested in label or text
    if (obj.label && typeof obj.label === "object") {
      const l = obj.label as Record<string, unknown>;
      const en = typeof l.en === "string" ? l.en.trim() : "";
      const es = typeof l.es === "string" ? l.es.trim() : "";
      if (en || es) return { en: en || es, es: es || en };
    }
    if (typeof obj.label === "string" && obj.label.trim()) {
      const s = obj.label.trim();
      return { en: s, es: s };
    }
    if (obj.text && typeof obj.text === "object") {
      const t = obj.text as Record<string, unknown>;
      const en = typeof t.en === "string" ? t.en.trim() : "";
      const es = typeof t.es === "string" ? t.es.trim() : "";
      if (en || es) return { en: en || es, es: es || en };
    }
    if (typeof obj.text === "string" && obj.text.trim()) {
      const s = obj.text.trim();
      return { en: s, es: s };
    }
    // 2. Direct en / es
    const en = typeof obj.en === "string" ? obj.en.trim() : "";
    const es = typeof obj.es === "string" ? obj.es.trim() : "";
    if (en || es) return { en: en || es, es: es || en };
  }
  return { en: "", es: "" };
}

export function QuizAiModal({
  open,
  onClose,
  sourceType = "procedure",
  procedureId,
  procedureContext,
  chapterId,
  chapterContext,
  existingQuestionsCount = 0,
  existingQuestions,
  onApplyQuestions,
}: QuizAiModalProps): React.ReactElement | null {
  const locale = useLocale();
  const isEs = locale === "es";

  // Mode: "auto" (AI decides mix) vs "custom" (User specifies counts)
  const [mode, setMode] = React.useState<"auto" | "custom">("auto");
  const [autoCount, setAutoCount] = React.useState<number>(3);
  const [mcqCount, setMcqCount] = React.useState<number>(2);
  const [seqCount, setSeqCount] = React.useState<number>(1);
  const [applyMode, setApplyMode] = React.useState<"replace" | "append">(
    "replace",
  );

  const [isGenerating, setIsGenerating] = React.useState(false);
  const [loadingStep, setLoadingStep] = React.useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(0);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const abortCtrlRef = React.useRef<AbortController | null>(null);

  // Live timer and step progression during generation
  React.useEffect(() => {
    if (!isGenerating) {
      setLoadingStep(0);
      setElapsedSeconds(0);
      return;
    }

    const timerInterval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    const stepInterval = setInterval(() => {
      setLoadingStep((prev) =>
        prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev,
      );
    }, 1800);

    return () => {
      clearInterval(timerInterval);
      clearInterval(stepInterval);
    };
  }, [isGenerating]);

  // Reset modal state when opening
  React.useEffect(() => {
    if (open) {
      setErrorMessage(null);
      setIsGenerating(false);
      setLoadingStep(0);
      setElapsedSeconds(0);
      setMode("auto");
      setAutoCount(3);
      setMcqCount(2);
      setSeqCount(1);
      setApplyMode("replace");
    } else {
      abortCtrlRef.current?.abort();
      abortCtrlRef.current = null;
    }
  }, [open, existingQuestionsCount]);

  const customTotal = mcqCount + seqCount;
  const isCustomValid = customTotal >= 2 && customTotal <= 10;
  const activeTotal = mode === "auto" ? autoCount : customTotal;

  // Active blocks based on source type
  const activeBlocks = React.useMemo(() => {
    if (sourceType === "chapter") {
      return chapterContext?.blocks || [];
    }
    return procedureContext?.blocks || [];
  }, [sourceType, chapterContext, procedureContext]);

  // Method steps count helper
  const methodStepsCount = React.useMemo(() => {
    let count = 0;
    for (const b of activeBlocks) {
      if (
        b &&
        typeof b === "object" &&
        (b as Record<string, unknown>).kind === "method"
      ) {
        const steps = (b as Record<string, unknown>).steps;
        if (Array.isArray(steps)) count += steps.length;
      }
    }
    return count;
  }, [activeBlocks]);

  // Attachment check (e.g. PDF)
  const pdfAttachmentName = React.useMemo(() => {
    for (const b of activeBlocks) {
      if (
        b &&
        typeof b === "object" &&
        (b as Record<string, unknown>).kind === "attachment"
      ) {
        const att = b as Record<string, unknown>;
        const href = typeof att.href === "string" ? att.href : "";
        const title = typeof att.title === "string" ? att.title : "";
        const meta = typeof att.meta === "string" ? att.meta : "";
        if (
          href.toLowerCase().endsWith(".pdf") ||
          meta.toLowerCase().includes("pdf")
        ) {
          return title || href.split("/").pop() || "sample.pdf";
        }
      }
    }
    return null;
  }, [activeBlocks]);

  const hasMethodSteps = methodStepsCount >= 2;

  const handleGenerate = async (): Promise<void> => {
    if (isGenerating) return;
    setErrorMessage(null);
    setIsGenerating(true);
    setLoadingStep(0);
    setElapsedSeconds(0);

    const ctrl = new AbortController();
    abortCtrlRef.current = ctrl;

    try {
      let response;
      if (sourceType === "chapter") {
        const payload: GenerateChapterQuizApiInput = {
          chapterId: chapterId || undefined,
          chapter:
            !chapterId && chapterContext
              ? {
                  courseName: chapterContext.courseName,
                  chapterNumber: chapterContext.chapterNumber,
                  titleEn: chapterContext.titleEn,
                  titleEs: chapterContext.titleEs,
                  purposeEn: chapterContext.purposeEn,
                  purposeEs: chapterContext.purposeEs,
                  blocks: chapterContext.blocks as Array<
                    Record<string, unknown>
                  >,
                }
              : undefined,
          config:
            mode === "auto"
              ? { totalQuestions: autoCount }
              : {
                  totalQuestions: customTotal,
                  mcqCount,
                  sequenceCount: seqCount,
                },
          existingQuestions: existingQuestions?.length
            ? existingQuestions.slice(0, 30)
            : undefined,
        };
        response = await generateQuizFromChapter(payload, {
          signal: ctrl.signal,
        });
      } else {
        const payload: GenerateQuizApiInput = {
          procedureId: procedureId || undefined,
          procedure:
            !procedureId && procedureContext
              ? {
                  titleEn: procedureContext.titleEn,
                  titleEs: procedureContext.titleEs,
                  purposeEn: procedureContext.purposeEn,
                  purposeEs: procedureContext.purposeEs,
                  blocks: procedureContext.blocks as Array<
                    Record<string, unknown>
                  >,
                  ingredients: procedureContext.ingredients,
                }
              : undefined,
          config:
            mode === "auto"
              ? { totalQuestions: autoCount }
              : {
                  totalQuestions: customTotal,
                  mcqCount,
                  sequenceCount: seqCount,
                },
          existingQuestions: existingQuestions?.length
            ? existingQuestions.slice(0, 30)
            : undefined,
        };
        response = await generateQuizFromProcedure(payload, {
          signal: ctrl.signal,
        });
      }

      if (!response.questions || response.questions.length === 0) {
        throw new Error(
          isEs
            ? "No se generaron preguntas v�lidas."
            : "No valid questions were generated.",
        );
      }

      // Convert questions: robustly extract choices and sequence labels
      const formattedQuestions: ProcedureQuizQuestion[] = [];

      for (const q of response.questions) {
        const prompt = {
          en: (q.prompt?.en || q.question?.en || "").trim(),
          es: (q.prompt?.es || q.question?.es || "").trim(),
        };
        if (!prompt.en && !prompt.es) continue;

        const isPromptSequence = Boolean(
          (prompt.en &&
            /arrange.*(step|order)|chronological|sequence/i.test(prompt.en)) ||
          (prompt.es &&
            /organiza.*(paso|orden)|cronol[o�]gico|secuencia/i.test(prompt.es)),
        );
        const hasSequenceItems =
          Array.isArray(q.sequenceItems) && q.sequenceItems.length >= 2;

        const isSeq =
          q.type === "sequence" || isPromptSequence || hasSequenceItems;

        if (isSeq) {
          const rawItems =
            Array.isArray(q.sequenceItems) && q.sequenceItems.length > 0
              ? q.sequenceItems
              : Array.isArray(q.choices)
                ? q.choices
                : [];
          const validItems: Array<{
            id: string;
            label: { en: string; es: string };
          }> = [];
          for (let i = 0; i < rawItems.length; i++) {
            const parsed = extractBilingualText(rawItems[i]);
            if (parsed.en || parsed.es) {
              validItems.push({
                id: (rawItems[i] as { id?: string })?.id || `s-${i + 1}`,
                label: {
                  en: parsed.en || parsed.es,
                  es: parsed.es || parsed.en,
                },
              });
            }
          }

          // STRICT CHECK: Sequence questions MUST have at least 2 steps
          if (validItems.length >= 2) {
            formattedQuestions.push({
              id:
                q.id || `q-seq-${Date.now()}-${formattedQuestions.length + 1}`,
              type: "sequence",
              prompt: {
                en: prompt.en || prompt.es,
                es: prompt.es || prompt.en,
              },
              sequenceItems: validItems,
              choices: [],
              correctChoiceId: "",
            });
          }
        } else {
          // Multiple Choice
          const rawChoices = Array.isArray(q.choices) ? q.choices : [];
          const validChoices: Array<{
            id: string;
            label: { en: string; es: string };
          }> = [];
          for (let i = 0; i < rawChoices.length; i++) {
            const parsed = extractBilingualText(rawChoices[i]);
            if (parsed.en || parsed.es) {
              validChoices.push({
                id: (rawChoices[i] as { id?: string })?.id || `c-${i + 1}`,
                label: {
                  en: parsed.en || parsed.es,
                  es: parsed.es || parsed.en,
                },
              });
            }
          }

          // STRICT CHECK: Without at least 2 non-empty options, there should be NO MCQ
          if (validChoices.length >= 2) {
            let correctChoiceId = q.correctChoiceId || "";
            if (!validChoices.some((c) => c.id === correctChoiceId)) {
              correctChoiceId = validChoices[0].id;
            }

            formattedQuestions.push({
              id:
                q.id || `q-mcq-${Date.now()}-${formattedQuestions.length + 1}`,
              type: "multiple_choice",
              prompt: {
                en: prompt.en || prompt.es,
                es: prompt.es || prompt.en,
              },
              choices: validChoices,
              correctChoiceId,
              sequenceItems: undefined,
            });
          }
        }
      }

      if (formattedQuestions.length === 0) {
        throw new Error(
          isEs
            ? "No se pudieron generar preguntas con opciones v�lidas. Por favor intenta de nuevo."
            : "Could not generate questions with valid options. Please try again.",
        );
      }

      // Directly apply to QuizEditor
      onApplyQuestions(formattedQuestions, applyMode);

      if (response.advisory) {
        toast.info(response.advisory);
      } else {
        toast.success(
          isEs
            ? `�Quiz generado con �xito! (${formattedQuestions.length} preguntas)`
            : `Quiz generated successfully! (${formattedQuestions.length} questions)`,
        );
      }

      onClose();
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "CanceledError") return;
      if (ctrl.signal.aborted) return;

      const message =
        err instanceof Error
          ? err.message
          : isEs
            ? "Error al generar el quiz con IA."
            : "Failed to generate quiz with AI.";
      setErrorMessage(message);
    } finally {
      setIsGenerating(false);
      abortCtrlRef.current = null;
    }
  };

  const handleModalClose = (): void => {
    if (isGenerating) return; // Disallow closing while generating
    onClose();
  };

  return (
    <QuizAiModalDialog
      open={open}
      handleModalClose={handleModalClose}
      isEs={isEs}
      sourceType={sourceType}
      procedureContext={procedureContext}
      chapterContext={chapterContext}
      pdfAttachmentName={pdfAttachmentName}
      hasMethodSteps={hasMethodSteps}
      methodStepsCount={methodStepsCount}
      existingQuestionsCount={existingQuestionsCount}
      isGenerating={isGenerating}
      applyMode={applyMode}
      setApplyMode={setApplyMode}
      mode={mode}
      setMode={setMode}
      autoCount={autoCount}
      setAutoCount={setAutoCount}
      mcqCount={mcqCount}
      setMcqCount={setMcqCount}
      seqCount={seqCount}
      setSeqCount={setSeqCount}
      activeTotal={activeTotal}
      customTotal={customTotal}
      isCustomValid={isCustomValid}
      errorMessage={errorMessage}
      loadingStep={loadingStep}
      elapsedSeconds={elapsedSeconds}
      generationSteps={GENERATION_STEPS}
      handleGenerate={handleGenerate}
    />
  );
}
