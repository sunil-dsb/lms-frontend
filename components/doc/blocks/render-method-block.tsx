import * as React from "react";
import type { ProcedureBlock } from "@/lib/types";
import { MethodSteps, Section, type MethodStep } from "../index";
import { LABELS, toMethodStep } from "./method-step-helper";
import { summarizeOldBlock } from "./block-renderer-utils";

export function renderMethodBlock(input: {
  block: Extract<ProcedureBlock, { kind: "method" }>;
  key: string;
  locale: "en" | "es";
  section: {
    key: string;
    title?: React.ReactNode;
    nodes: React.ReactNode[];
  } | null;
  methodBlockCount: number;
  currentMethodIndex: number;
  runningStepOffset: number;
  doneMap: Record<number, boolean>;
  setDoneMap: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  previousForCurrent: Map<string, ProcedureBlock>;
  previousBlocks?: ProcedureBlock[];
  wrapChanged: (key: string, content: React.ReactNode) => React.ReactNode;
}): {
  currentMethodIndex: number;
  runningStepOffset: number;
  node: React.ReactNode;
} {
  const {
    block,
    key,
    locale,
    section,
    methodBlockCount,
    doneMap,
    setDoneMap,
    previousForCurrent,
    previousBlocks,
    wrapChanged,
  } = input;
  let { currentMethodIndex, runningStepOffset } = input;
  const t = LABELS[locale];

  const sectionTitle =
    block.title?.[locale]?.trim() || section?.title || t.method;
  const sectionKey = section?.key ?? key;
  const extraNodes = section?.nodes ?? [];
  currentMethodIndex++;
  const startIndex = runningStepOffset + 1;
  runningStepOffset += block.steps.length;
  const partLabel =
    methodBlockCount > 1
      ? locale === "es"
        ? `Parte ${currentMethodIndex} de ${methodBlockCount}`
        : `Part ${currentMethodIndex} of ${methodBlockCount}`
      : undefined;

  const steps = block.steps.map((s, idx) => {
    const stepNum = startIndex + idx;
    const ms = toMethodStep(s, locale, t.notes);
    return {
      ...ms,
      thumbLabel:
        ms.thumbLabel ??
        (locale === "es"
          ? `Paso ${stepNum}: abrir en modo cocina`
          : `Step ${stepNum}: open in cook mode`),
      onThumbOpen: () => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("cook-mode:open", {
              detail: { at: stepNum },
            }),
          );
        }
      },
    };
  });

  const doneForBlock = block.steps.map((_, si) =>
    Boolean(doneMap[startIndex + si]),
  );
  const doneInPart = doneForBlock.filter(Boolean).length;
  const allDoneInPart =
    doneInPart === block.steps.length && block.steps.length > 0;
  const partCount = allDoneInPart
    ? locale === "es"
      ? "todos listos"
      : "all done"
    : doneInPart > 0
      ? locale === "es"
        ? `${doneInPart} de ${block.steps.length} listos`
        : `${doneInPart} of ${block.steps.length} done`
      : t.steps(steps.length);

  const previousMethod = previousForCurrent.get(key);
  const previousStepsById =
    previousMethod?.kind === "method"
      ? new Map(previousMethod.steps.map((step) => [step.id, step]))
      : null;
  const beforeByIndex: Record<number, string> = {};
  const addedIndices = new Set<number>();
  if (previousStepsById) {
    block.steps.forEach((step, index) => {
      const previousStep =
        previousStepsById.get(step.id) ??
        (previousMethod?.kind === "method" &&
        previousMethod.steps.length === block.steps.length
          ? previousMethod.steps[index]
          : undefined);
      if (!previousStep) {
        addedIndices.add(index);
      } else if (JSON.stringify(step) !== JSON.stringify(previousStep)) {
        beforeByIndex[index] = summarizeOldBlock(previousStep, locale);
      }
    });
  } else if (previousBlocks !== undefined) {
    block.steps.forEach((_, index) => addedIndices.add(index));
  }
  const hasStepLevelHistory = previousBlocks !== undefined;

  const node = hasStepLevelHistory ? (
    <Section
      key={sectionKey}
      title={sectionTitle}
      part={partLabel}
      count={partCount}
    >
      {extraNodes}
      <MethodSteps
        steps={steps}
        startIndex={startIndex}
        done={doneForBlock}
        beforeByIndex={beforeByIndex}
        addedIndices={addedIndices}
        changeLabels={{
          before: locale === "es" ? "Antes" : "Before",
          now: locale === "es" ? "Ahora" : "Now",
          new: locale === "es" ? "Nuevo" : "New",
        }}
        onToggleStep={(si) => {
          const stepNo = startIndex + si;
          setDoneMap((prev) => ({ ...prev, [stepNo]: !prev[stepNo] }));
        }}
      />
    </Section>
  ) : (
    wrapChanged(
      key,
      <Section
        key={sectionKey}
        title={sectionTitle}
        part={partLabel}
        count={partCount}
      >
        {extraNodes}
        <MethodSteps
          steps={steps}
          startIndex={startIndex}
          done={doneForBlock}
          beforeByIndex={beforeByIndex}
          addedIndices={addedIndices}
          changeLabels={{
            before: locale === "es" ? "Antes" : "Before",
            now: locale === "es" ? "Ahora" : "Now",
            new: locale === "es" ? "Nuevo" : "New",
          }}
          onToggleStep={(si) => {
            const stepNo = startIndex + si;
            setDoneMap((prev) => ({
              ...prev,
              [stepNo]: !prev[stepNo],
            }));
          }}
        />
      </Section>,
    )
  );
  return { currentMethodIndex, runningStepOffset, node };
}
