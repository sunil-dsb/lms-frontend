import * as React from "react";
import type { ProcedureBlock } from "@/lib/types";
import { Allergen } from "../index";
import { RecipeBody } from "../recipe-body";
import { IngredientsSection, LABELS, toMethodStep } from "./method-step-helper";
type Labels = (typeof LABELS)[keyof typeof LABELS];

export function renderIngredientsBlock(input: {
  block: Extract<ProcedureBlock, { kind: "ingredients" }>;
  key: string;
  locale: "en" | "es";
  hoistedAllergenId?: string;
  t: Labels;
  previous?: ProcedureBlock;
  hasHistory: boolean;
  hasSameBlockContent: (a: ProcedureBlock, b: ProcedureBlock) => boolean;
  wrapChanged: (key: string, content: React.ReactNode) => React.ReactNode;
}): React.ReactNode {
  const {
    block,
    key,
    locale,
    hoistedAllergenId,
    t,
    previous,
    hasHistory,
    hasSameBlockContent,
    wrapChanged,
  } = input;
  const renderIngredients = (
    source: Extract<ProcedureBlock, { kind: "ingredients" }>,
  ): React.ReactElement => {
    const factors =
      source.factors && source.factors.length > 0 ? source.factors : [1];
    return (
      <>
        {source.allergen && source.id !== hoistedAllergenId ? (
          <Allergen
            summary={source.allergen.summary}
            detail={source.allergen.detail}
            selectedAllergens={source.allergen.selectedAllergens}
            locale={locale}
          />
        ) : null}
        <IngredientsSection
          factors={factors}
          yieldItems={source.yieldItems ?? []}
          ingredients={(source.ingredients ?? []).map((ing) => ({
            name: ing.name,
            form: ing.form,
            allergen: ing.allergen,
            amounts: ing.amounts,
          }))}
          batchLabel={t.batch}
          yieldTitle={t.yieldTitle}
        />
      </>
    );
  };
  const changed =
    hasHistory && (!previous || !hasSameBlockContent(block, previous));
  if (changed && previous?.kind === "ingredients")
    return (
      <div key={key} data-procedure-change="true" className="my-3 space-y-3">
        <div>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-700)]">
            {locale === "es" ? "Antes" : "Before"}
          </div>
          <div className="rounded-md bg-[var(--color-brand-50)] p-2">
            {renderIngredients(previous)}
          </div>
        </div>
        <div>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--color-ok)]">
            {locale === "es" ? "Ahora" : "Now"}
          </div>
          <div className="rounded-md bg-[var(--color-ok-tint)] p-2">
            {renderIngredients(block)}
          </div>
        </div>
      </div>
    );
  return wrapChanged(key, renderIngredients(block));
}

export function renderRecipeBlock(input: {
  block: Extract<ProcedureBlock, { kind: "recipe" }>;
  key: string;
  locale: "en" | "es";
  hoistedAllergenId?: string;
  t: Labels;
  previous?: ProcedureBlock;
  hasHistory: boolean;
  hasSameBlockContent: (a: ProcedureBlock, b: ProcedureBlock) => boolean;
  wrapChanged: (key: string, content: React.ReactNode) => React.ReactNode;
  compareLayouts: (
    before: React.ReactNode,
    now: React.ReactNode,
  ) => React.ReactElement;
}): React.ReactNode {
  const {
    block,
    key,
    locale,
    hoistedAllergenId,
    t,
    previous,
    hasHistory,
    hasSameBlockContent,
    wrapChanged,
    compareLayouts,
  } = input;
  const renderRecipe = (
    source: Extract<ProcedureBlock, { kind: "recipe" }>,
  ): React.ReactElement => {
    const steps = source.steps.map((step) =>
      toMethodStep(step, locale, t.notes),
    );
    return (
      <React.Fragment>
        {source.allergen && source.id !== hoistedAllergenId ? (
          <Allergen
            summary={source.allergen.summary}
            detail={source.allergen.detail}
            selectedAllergens={source.allergen.selectedAllergens}
            locale={locale}
          />
        ) : null}
        <RecipeBody
          factors={source.factors ?? []}
          yieldItems={source.yieldItems ?? []}
          ingredients={(source.ingredients ?? []).map((ing) => ({
            name: ing.name,
            form: ing.form,
            allergen: ing.allergen,
            amounts: ing.amounts,
          }))}
          steps={steps}
          batchLabel={t.batch}
          yieldTitle={t.yieldTitle}
          methodTitle={t.method}
          stepsCount={t.steps(steps.length)}
        />
      </React.Fragment>
    );
  };
  if (
    previous?.kind === "recipe" &&
    hasHistory &&
    !hasSameBlockContent(block, previous)
  )
    return (
      <React.Fragment key={key}>
        {compareLayouts(renderRecipe(previous), renderRecipe(block))}
      </React.Fragment>
    );
  return (
    <React.Fragment key={key}>
      {wrapChanged(key, renderRecipe(block))}
    </React.Fragment>
  );
}
