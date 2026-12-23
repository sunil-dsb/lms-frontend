"use client";

import * as React from "react";

import { LuTriangleAlert } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";

import { MAX_LINEAGE_VERSIONS } from "@/lib/version-limit";
import type { Procedure } from "@/lib/types";

export function ProcedureEditorRepublishModal({
  open,
  onClose,
  isEs,
  createNewVersion,
  onChangeCreateNewVersion,
  changeSummary,
  onChangeChangeSummary,
  changeSummaryError,
  bumpLinkedCourses,
  onChangeBumpLinkedCourses,
  versionLimitReached,
  nextVersion,
  oldestArchivedVersion,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  isEs: boolean;
  createNewVersion: boolean;
  onChangeCreateNewVersion: (value: boolean) => void;
  changeSummary: string;
  onChangeChangeSummary: (value: string) => void;
  changeSummaryError: boolean;
  bumpLinkedCourses: boolean;
  onChangeBumpLinkedCourses: (value: boolean) => void;
  versionLimitReached: boolean;
  nextVersion: number;
  oldestArchivedVersion: Procedure | null;
  onConfirm: () => void;
}): React.ReactElement {
  return (
    <Modal open={open} onClose={onClose} size="lg">
      <ModalHeader
        title={
          isEs
            ? "Publicar cambios del procedimiento"
            : "Publish Procedure Updates"
        }
        description={
          isEs
            ? "Agrega una nota breve antes de publicar esta actualización."
            : "Add a short note before publishing this procedure update."
        }
        onClose={onClose}
        closeLabel={isEs ? "Cerrar" : "Close"}
      />
      <ModalBody className="space-y-4">
        <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 text-xs">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              name="versionChoice"
              checked={createNewVersion}
              onChange={() => onChangeCreateNewVersion(true)}
              className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
            />
            <div className="space-y-1">
              <span className="font-semibold text-sm text-[var(--color-ink)]">
                {isEs
                  ? `Crear nueva versión (v${nextVersion}) `
                  : `Create New Version (v${nextVersion}) `}
              </span>
              <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                {isEs
                  ? "Archiva la versión anterior en el historial de auditoría y publica la nueva versión con nota de cambios."
                  : "Keeps the previous version in audit history and increments the version with a changelog note."}
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer pt-3 border-t border-[var(--color-line)]">
            <input
              type="radio"
              name="versionChoice"
              checked={!createNewVersion}
              onChange={() => onChangeCreateNewVersion(false)}
              className="mt-1 text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
            />
            <div className="space-y-1">
              <span className="font-semibold text-sm text-[var(--color-ink)]">
                {isEs
                  ? "Sobrescribir versión actual (Corrección menor)"
                  : "Overwrite current version (Minor fix)"}
              </span>
              <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                {isEs
                  ? "Ideal para corregir erratas o texto sin generar un nuevo número de versión."
                  : "Ideal for fixing typos or minor wording without creating a new version number."}
              </p>
            </div>
          </label>
        </div>

        {versionLimitReached && (
          <div className="flex items-start gap-3 rounded-xl border border-[var(--color-warn)] bg-[var(--color-warn-tint)] p-4 text-xs text-[var(--color-warn-ink)]">
            <LuTriangleAlert className="mt-0_5 size-5 shrink-0 text-[var(--color-warn)]" />
            <div className="min-w-0 flex-1 space-y-1">
              <span className="block text-sm font-semibold text-[var(--color-ink)]">
                {isEs
                  ? `Límite de versiones alcanzado (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`
                  : `Version limit reached (${MAX_LINEAGE_VERSIONS}/${MAX_LINEAGE_VERSIONS})`}
              </span>
              <p className="leading-relaxed">
                {isEs
                  ? `Al crear v${nextVersion} se eliminará permanentemente ${
                      oldestArchivedVersion
                        ? `la versión v${oldestArchivedVersion.version}`
                        : "la versión más antigua"
                    } para mantener un máximo de ${MAX_LINEAGE_VERSIONS}. Las versiones eliminadas no se pueden recuperar.`
                  : `Creating v${nextVersion} will permanently delete ${
                      oldestArchivedVersion
                        ? `version v${oldestArchivedVersion.version}`
                        : "the oldest version"
                    } to keep the ${MAX_LINEAGE_VERSIONS}-version maximum. Deleted versions cannot be restored.`}
              </p>
              {bumpLinkedCourses ? (
                <p className="leading-relaxed">
                  {isEs
                    ? `Los cursos vinculados que ya tengan ${MAX_LINEAGE_VERSIONS} versiones también eliminarán su versión más antigua.`
                    : `Linked courses that already have ${MAX_LINEAGE_VERSIONS} versions will also lose their oldest version.`}
                </p>
              ) : null}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[var(--color-ink)]">
            {isEs
              ? "¿Qué cambió? (Nota para el personal)"
              : "What changed? (Staff Changelog Note)"}{" "}
            {createNewVersion ? (
              <span className="text-[var(--color-danger)]">*</span>
            ) : (
              <span className="font-normal text-[var(--color-ink-3)]">
                ({isEs ? "Opcional" : "Optional"})
              </span>
            )}
          </label>
          <input
            type="text"
            value={changeSummary}
            onChange={(e) => onChangeChangeSummary(e.target.value)}
            placeholder={
              isEs
                ? "Ej: Se actualizó la temperatura del aceite en el paso 3..."
                : "e.g. Updated oil cooking temperature in step 3..."
            }
            className={`w-full rounded-md border ${
              changeSummaryError
                ? "border-[var(--color-danger)]"
                : "border-[var(--color-line)]"
            } bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand)]`}
          />
          {changeSummaryError && (
            <p className="text-xs text-[var(--color-danger)]" role="alert">
              {isEs
                ? "Describe brevemente qué cambió."
                : "Add a short note describing what changed."}
            </p>
          )}
        </div>

        {createNewVersion && (
          <div className="pt-3 border-t border-[var(--color-line)]">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={bumpLinkedCourses}
                onChange={(e) => onChangeBumpLinkedCourses(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[var(--color-line-2)] text-[var(--color-brand)] focus:ring-[var(--color-brand-tint)]"
              />
              <div className="space-y-1">
                <span className="font-semibold text-sm text-[var(--color-ink)] block">
                  {isEs
                    ? "¿Publicar también nueva versión de los cursos vinculados?"
                    : "Also release a new version of linked course(s)?"}
                </span>
                <p className="text-[var(--color-ink-3)] text-xs leading-relaxed">
                  {isEs
                    ? "Si este procedimiento está incluido en cursos de capacitación, genera automáticamente una nueva versión para esos cursos."
                    : "If this procedure is used in any training courses, automatically releases an updated version for those courses too."}
                </p>
              </div>
            </label>
          </div>
        )}
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="neutral" size="sm" onClick={onClose}>
          {isEs ? "Cancelar" : "Cancel"}
        </Button>
        <Button type="button" variant="primary" size="sm" onClick={onConfirm}>
          {isEs ? "Guardar y Publicar" : "Save & Publish"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
