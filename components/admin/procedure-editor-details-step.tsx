"use client";

import * as React from "react";

import { LuFileText, LuLayoutGrid, LuTriangleAlert } from "react-icons/lu";

import { BilingualInput } from "@/components/ui/bilingual-input";
import { FormSection } from "@/components/admin/form-section";
import { NotionBlockList } from "@/app/[locale]/admin/library/new/notion-block-list";

import type { ProcedureEditorModel } from "./procedure-editor-model";

export function ProcedureEditorDetailsStep({
  model,
}: {
  model: ProcedureEditorModel;
}): React.ReactElement {
  const {
    t,
    isRecipe,
    title,
    setTitle,
    purpose,
    setPurpose,
    titleError,
    setTitleError,
    purposeError,
    setPurposeError,
    blocks,
    setBlocks,
    blockErrors,
    setBlockErrors,
    edit,
  } = model;

  return (
    <>
      <FormSection
        id="proc-details"
        icon={LuFileText}
        title={t("detailsTitle")}
      >
        <div className="space-y-5">
          <div id="field-title" className="rounded-[var(--radius-md)]">
            <BilingualInput
              label={t("fieldTitle")}
              required
              maxLength={100}
              value={title}
              onChange={(next) => {
                setTitleError(null);
                edit(setTitle)(next);
              }}
              placeholder={{
                en: "Enter the procedure title...",
                es: "Ingresa el título del procedimiento...",
              }}
            />
            {titleError ? (
              <p
                role="alert"
                className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
              >
                <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                <span>{titleError}</span>
              </p>
            ) : null}
          </div>

          <div id="field-purpose" className="rounded-[var(--radius-md)]">
            <BilingualInput
              label={t("fieldPurpose")}
              required
              multiline
              maxLength={500}
              value={purpose}
              onChange={(next) => {
                setPurposeError(null);
                edit(setPurpose)(next);
              }}
              placeholder={{
                en: "Enter the purpose of this procedure...",
                es: "Ingresa el propósito de este procedimiento...",
              }}
            />
            {purposeError ? (
              <p
                role="alert"
                className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
              >
                <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                <span>{purposeError}</span>
              </p>
            ) : null}
          </div>
        </div>
      </FormSection>

      {/* ── What it says ─────────────────────────────────────────── */}
      <FormSection
        id="proc-content"
        icon={LuLayoutGrid}
        title={t("contentTitle")}
        subtitle={isRecipe ? t("contentSubtitleRecipe") : t("contentSubtitle")}
        headerAction={
          <span className="inline-flex items-center rounded-full border border-[var(--color-line-2)] bg-[var(--color-wash)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-2)]">
            {t("contentBlocksCount", { count: blocks.length })}
          </span>
        }
      >
        <NotionBlockList
          blocks={blocks}
          errors={blockErrors}
          onChange={(next) => {
            setBlockErrors({});
            edit(setBlocks)(next);
          }}
        />
      </FormSection>
    </>
  );
}
