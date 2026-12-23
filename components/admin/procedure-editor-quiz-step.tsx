"use client";

import * as React from "react";

import { LuSparkles } from "react-icons/lu";

import { FormSection } from "@/components/admin/form-section";
import { QuizEditor } from "@/components/admin/quiz-editor";

import type { ProcedureEditorModel } from "./procedure-editor-model";

export function ProcedureEditorQuizStep({
  model,
}: {
  model: ProcedureEditorModel;
}): React.ReactElement {
  const {
    t,
    tQuizDesc,
    quiz,
    setQuiz,
    edit,
    initial,
    importedId,
    title,
    purpose,
    blocks,
    ingredients,
  } = model;

  return (
    <FormSection
      id="proc-quiz"
      icon={LuSparkles}
      title={t("quizTitle")}
      subtitle={tQuizDesc("description")}
    >
      {/* Start with a blank question ready to edit. On first edit the
          parent state catches up through `edit(setQuiz)`. */}
      <QuizEditor
        value={quiz}
        hideHeader
        showPassingScore={false}
        procedureId={initial?.id || importedId || null}
        procedureContext={{
          titleEn: title.en,
          titleEs: title.es,
          purposeEn: purpose.en,
          purposeEs: purpose.es,
          blocks,
          ingredients: (ingredients || []).map((ing) => ({
            name: ing.name,
            amount: ing.quantity,
            unit: ing.unit,
          })),
        }}
        onChange={(next) => {
          if (!quiz) setQuiz(next);
          else edit(setQuiz)(next);
        }}
      />
    </FormSection>
  );
}
