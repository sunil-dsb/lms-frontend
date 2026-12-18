"use client";

import * as React from "react";
import Link from "next/link";
import { BackLink } from "@/components/admin/back-link";
import {
  LuCheck,
  LuFileText,
  LuPencil,
  LuPlus,
  LuTriangleAlert,
  LuUserPlus,
} from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import {
  BilingualInput,
  type BilingualValue,
} from "@/components/ui/bilingual-input";
import type { Procedure, ProcedureBlock } from "@/lib/types";
import type { EditorChapter } from "./course-editor";
import { CourseChapterItem } from "./course-chapter-item";
import { CourseCoverPicker } from "./course-cover-picker";
import { CourseAssignmentModal } from "./course-assignment-modal";
import { toast } from "@/components/ui/toast";
import { validateCourseForm, scrollToTarget } from "./course-editor-validation";

interface CourseChaptersStepProps {
  locale: string;
  isEs: boolean;
  courseId?: string;
  propCourseId?: string;
  initialCourseId?: string;
  initialCourse?: Procedure | null;
  courseTitle: BilingualValue;
  coursePurpose: BilingualValue;
  courseCoverImage: string | null;
  chapters: EditorChapter[];
  proceduresMap: Map<string, Procedure>;
  fetchedProcedures: Record<string, Procedure>;
  isDirty: boolean;
  isSaving: boolean;
  saveSuccess: boolean;
  isReordering: boolean;
  isDeleting: boolean;
  onSaveDetails: (
    nextTitle: BilingualValue,
    nextPurpose: BilingualValue,
    nextCoverImage: string | null,
  ) => Promise<void>;
  handleSaveCourse: (opts?: {
    redirectAfter?: boolean;
  }) => Promise<string | null>;
  handleMoveChapter: (index: number, direction: "up" | "down") => Promise<void>;
  handleRemoveChapter: (id: string) => Promise<void>;
  onAddChapter: () => void;
  onSelectChapter: (chapter: EditorChapter) => void;
  onEditChapterQuiz?: (chapter: EditorChapter) => void;
}

export function CourseChaptersStep({
  locale,
  isEs,
  courseId,
  propCourseId,
  initialCourseId,
  initialCourse,
  courseTitle,
  coursePurpose,
  courseCoverImage,
  chapters,
  proceduresMap,
  fetchedProcedures,
  isDirty,
  isSaving,
  saveSuccess,
  isReordering,
  isDeleting,
  onSaveDetails,
  handleSaveCourse,
  handleMoveChapter,
  handleRemoveChapter,
  onAddChapter,
  onSelectChapter,
  onEditChapterQuiz,
}: CourseChaptersStepProps): React.ReactElement {
  const [isEditingDetails, setIsEditingDetails] = React.useState(false);
  const [editTitleDraft, setEditTitleDraft] =
    React.useState<BilingualValue>(courseTitle);
  const [editPurposeDraft, setEditPurposeDraft] =
    React.useState<BilingualValue>(coursePurpose);
  const [editCoverDraft, setEditCoverDraft] = React.useState<string | null>(
    courseCoverImage,
  );
  const [editTitleError, setEditTitleError] = React.useState<string | null>(
    null,
  );
  const [editPurposeError, setEditPurposeError] = React.useState<string | null>(
    null,
  );

  const courseName =
    (isEs ? courseTitle.es : courseTitle.en) ||
    courseTitle.en ||
    courseTitle.es ||
    "";
  const coursePurposeText =
    (isEs ? coursePurpose.es : coursePurpose.en) ||
    coursePurpose.en ||
    coursePurpose.es ||
    "";

  // Check if any chapter has a linked procedure whose version > 1 and was updated after the course
  const updatedProceduresAlerts = React.useMemo(() => {
    if (!initialCourse?.updatedAt) return [];
    const courseTime = new Date(initialCourse.updatedAt).getTime();
    const alerts: {
      chapterNumber: number;
      chapterTitle: string;
      procedureTitle: string;
      procedureVersion: number;
    }[] = [];

    chapters.forEach((ch, idx) => {
      const procIds = [
        ...(ch.procedureId ? [ch.procedureId] : []),
        ...(ch.blocks ?? [])
          .filter(
            (b): b is Extract<ProcedureBlock, { kind: "linked_procedures" }> =>
              b.kind === "linked_procedures" && Array.isArray(b.procedureIds),
          )
          .flatMap((b) => b.procedureIds || []),
      ];

      const seen = new Set<string>();
      procIds.forEach((pid) => {
        if (!pid || seen.has(pid)) return;
        seen.add(pid);
        const sop = proceduresMap.get(pid) || fetchedProcedures[pid];
        if (sop && (sop.version || 1) > 1 && sop.updatedAt) {
          if (new Date(sop.updatedAt).getTime() > courseTime) {
            const title = isEs
              ? sop.titleEs || sop.titleEn
              : sop.titleEn || sop.titleEs;
            alerts.push({
              chapterNumber: idx + 1,
              chapterTitle: ch.title,
              procedureTitle: title || (isEs ? "Procedimiento" : "Procedure"),
              procedureVersion: sop.version || 2,
            });
          }
        }
      });
    });

    return alerts;
  }, [
    chapters,
    initialCourse?.updatedAt,
    proceduresMap,
    fetchedProcedures,
    isEs,
  ]);

  const [chapterToDelete, setChapterToDelete] = React.useState<{
    id: string;
    title: string;
  } | null>(null);
  const [isDeletingLocal, setIsDeletingLocal] = React.useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = React.useState(false);

  const effectiveCourseId = courseId || propCourseId || initialCourseId;
  const assignmentCourse = effectiveCourseId
    ? ({
        id: effectiveCourseId,
        slug: effectiveCourseId,
        titleEn: courseTitle.en || courseTitle.es,
        titleEs: courseTitle.es || courseTitle.en,
        purposeEn: coursePurpose.en || coursePurpose.es,
        purposeEs: coursePurpose.es || coursePurpose.en,
      } as Procedure)
    : null;

  const handleOpenEditDetails = () => {
    setEditTitleDraft({ ...courseTitle });
    setEditPurposeDraft({ ...coursePurpose });
    setEditCoverDraft(courseCoverImage);
    setEditTitleError(null);
    setEditPurposeError(null);
    setIsEditingDetails(true);
  };

  const handleSaveDetailsEdit = async () => {
    const valErr = validateCourseForm({
      scope: "details",
      title: editTitleDraft,
      purpose: editPurposeDraft,
      isEs,
    });
    if (valErr) {
      if (valErr.field === "title") setEditTitleError(valErr.message);
      if (valErr.field === "purpose") setEditPurposeError(valErr.message);
      toast.error(valErr.message);
      scrollToTarget(valErr.target);
      return;
    }
    setEditTitleError(null);
    setEditPurposeError(null);
    await onSaveDetails(editTitleDraft, editPurposeDraft, editCoverDraft);
    setIsEditingDetails(false);
  };
  return (
    <>
      <div
        aria-busy={isSaving || undefined}
        className="mx-auto max-w-4xl space-y-6 pb-16 animate-in fade-in duration-200"
      >
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink-2)]"
        >
          <BackLink href={`/${locale}/admin/training`}>
            {isEs ? "Capacitación" : "Training"}
          </BackLink>
          {(courseId || propCourseId || initialCourseId) && (
            <>
              <span className="text-[var(--color-ink-3)] font-normal">/</span>
              <Link
                href={`/${locale}/admin/training/${courseId || propCourseId || initialCourseId}`}
                className="hover:text-[var(--color-ink)] transition-colors max-w-[220px] truncate"
              >
                {courseName || (isEs ? "Curso" : "Course")}
              </Link>
            </>
          )}
          <span className="text-[var(--color-ink-3)] font-normal">/</span>
          <span className="text-[var(--color-ink)] font-semibold">
            {isEs ? "Editar" : "Edit"}
          </span>
        </nav>

        {/* Course Header Banner */}
        {isEditingDetails ? (
          <div className="rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] p-5 sm:p-6 shadow-xs space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line-2)]">
              <div className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-lg bg-[var(--color-brand-600)]/10 text-[var(--color-brand-600)]">
                  <LuFileText className="size-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-base text-[var(--color-ink)]">
                    {isEs ? "Detalles del curso" : "Course details"}
                  </h3>
                  <p className="text-xs text-[var(--color-ink-2)]">
                    {isEs
                      ? "Modifica el título y propósito del curso"
                      : "Update course title and purpose"}
                  </p>
                </div>
              </div>
            </div>

            {/* Field 1: Course Name */}
            <div
              id="field-edit-course-title"
              className="rounded-[var(--radius-md)]"
            >
              <BilingualInput
                label={isEs ? "Nombre del curso" : "Course name"}
                value={editTitleDraft}
                onChange={(val) => {
                  setEditTitleDraft(val);
                  if (editTitleError) setEditTitleError(null);
                }}
                defaultLang={isEs ? "es" : "en"}
                required
                maxLength={200}
                placeholder={{
                  en: "e.g. Tacos al Pastor",
                  es: "ej. Tacos al Pastor",
                }}
              />
              {editTitleError && (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
                >
                  <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                  <span>{editTitleError}</span>
                </p>
              )}
            </div>

            {/* Field 2: Course Purpose */}
            <div
              id="field-edit-course-purpose"
              className="rounded-[var(--radius-md)]"
            >
              <BilingualInput
                label={isEs ? "Para qué sirve" : "What it is for"}
                value={editPurposeDraft}
                onChange={(val) => {
                  setEditPurposeDraft(val);
                  if (editPurposeError) setEditPurposeError(null);
                }}
                defaultLang={isEs ? "es" : "en"}
                multiline
                required
                maxLength={1000}
                placeholder={{
                  en: "Describe the objective and what employees will learn...",
                  es: "Describe el objetivo y lo que aprenderán los empleados...",
                }}
              />
              {editPurposeError && (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-2 text-xs font-normal text-[var(--color-warn-ink)] animate-in fade-in"
                >
                  <LuTriangleAlert className="size-[13px] shrink-0 text-[var(--color-warn)]" />
                  <span>{editPurposeError}</span>
                </p>
              )}
            </div>

            {/* Field 3: Optional cover image */}
            <div id="field-edit-course-cover" className="space-y-2">
              <p className="text-sm font-semibold text-[var(--color-ink)]">
                {isEs ? "Imagen del curso" : "Course image"}{" "}
                <span className="font-normal text-[var(--color-ink-3)]">
                  ({isEs ? "opcional" : "optional"})
                </span>
              </p>
              <CourseCoverPicker
                imageUrl={editCoverDraft}
                onChange={setEditCoverDraft}
                isEs={isEs}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--color-line-2)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={() => setIsEditingDetails(false)}
              >
                {isEs ? "Cancelar" : "Cancel"}
              </Button>
              <LoadingButton
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSaveDetailsEdit}
                loading={isSaving}
                loadingLabel={isEs ? "Guardando…" : "Saving…"}
                className={
                  saveSuccess
                    ? "!bg-[var(--color-ok)] !text-white !border-[var(--color-ok)] hover:!bg-[var(--color-ok-700)] shadow-sm transition-all duration-200 !opacity-100 font-semibold"
                    : undefined
                }
              >
                {isEs ? "Guardar cambios" : "Save changes"}
              </LoadingButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-4">
                    <h1 className="font-[family-name:var(--font-display)] text-xl sm:text-2xl font-bold leading-snug sm:leading-display tracking-tight text-[var(--color-ink)]">
                      {courseName ||
                        (isEs ? "Curso sin título" : "Untitled Course")}
                    </h1>
                    {isDirty && (
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[var(--radius-sm)] text-xs font-semibold bg-[var(--color-warn-tint)] text-[var(--color-warn-ink)] border border-[var(--color-warn-tint-2)] shrink-0 shadow-xs">
                        <span className="size-2 rounded-full bg-[var(--color-warn)] animate-pulse" />
                        {initialCourse?.status === "published"
                          ? isEs
                            ? "Sin publicar"
                            : "Not published"
                          : isEs
                            ? "Cambios sin guardar"
                            : "Unsaved changes"}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm sm:text-base leading-body text-[var(--color-ink-2)] max-w-prose">
                    {coursePurposeText ||
                      (isEs ? "Sin propósito asignado" : "No purpose provided")}
                  </p>
                  {isDirty && initialCourse?.status === "published" ? (
                    <p className="mt-1 text-xs text-[var(--color-warn-ink)]">
                      {isEs
                        ? "Los empleados siguen viendo la última versión publicada. Publica los cambios para actualizarla."
                        : "Employees still see the last published version. Publish changes to update it."}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="surface"
                  icon={LuPencil}
                  disabled={isSaving}
                  onClick={handleOpenEditDetails}
                  className="shrink-0 text-xs font-semibold shadow-xs"
                >
                  {isEs ? "Editar detalles" : "Edit details"}
                </Button>
              </div>
            </div>

            {/* Top Right Action - Preview & Save */}
            <div className="flex items-center gap-2 self-start shrink-0">
              <Button
                type="button"
                variant="surface"
                icon={LuUserPlus}
                disabled={!assignmentCourse || isSaving}
                onClick={() => setIsAssignModalOpen(true)}
              >
                {isEs ? "Asignar" : "Assign"}
              </Button>

              {(isDirty || initialCourse?.status === "published") && (
                <LoadingButton
                  type="button"
                  variant={isDirty ? "primary" : "surface"}
                  icon={saveSuccess ? LuCheck : undefined}
                  onClick={() => handleSaveCourse({ redirectAfter: true })}
                  loading={isSaving}
                  loadingLabel={isEs ? "Guardando…" : "Saving…"}
                  disabled={!courseName.trim() || !coursePurposeText.trim()}
                  className={
                    saveSuccess
                      ? "!bg-[var(--color-ok)] !text-white !border-[var(--color-ok)] hover:!bg-[var(--color-ok-700)] shadow-sm transition-all duration-200 !opacity-100 font-semibold"
                      : undefined
                  }
                >
                  {saveSuccess
                    ? isEs
                      ? "Guardado"
                      : "Saved"
                    : isEs
                      ? initialCourse?.status === "published"
                        ? "Publicar cambios"
                        : "Guardar cambios"
                      : initialCourse?.status === "published"
                        ? "Publish changes"
                        : "Save changes"}
                </LoadingButton>
              )}
            </div>
          </div>
        )}

        {/* Subtle Alert if any linked procedure was updated to a newer version */}
        {updatedProceduresAlerts.length > 0 && (
          <div className="rounded-xl border border-[var(--color-warn)] bg-[var(--color-warn-tint)] p-4 text-xs text-[var(--color-warn-ink)] flex items-start gap-3 shadow-xs">
            <LuTriangleAlert className="size-5 shrink-0 text-[var(--color-warn)] mt-1" />
            <div className="space-y-1 min-w-0 flex-1">
              <span className="font-semibold text-sm text-[var(--color-ink)] block">
                {isEs
                  ? "Procedimientos vinculados actualizados"
                  : "Linked procedures updated"}
              </span>
              {updatedProceduresAlerts.map((alert, i) => (
                <p key={i} className="leading-relaxed">
                  {isEs
                    ? `El procedimiento vinculado del Capítulo ${alert.chapterNumber} ("${alert.procedureTitle}") se actualizó a v${alert.procedureVersion}. Publica una nueva versión del curso si es necesario.`
                    : `Chapter ${alert.chapterNumber}'s linked procedure "${alert.procedureTitle}" was updated to v${alert.procedureVersion}. Publish a new course version if needed.`}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Chapters Container matching Screenshot 2 */}
        <div
          id="course-chapters-container"
          className="rounded-2xl border border-[var(--color-line-2)] bg-[var(--color-surface)] shadow-xs overflow-hidden"
        >
          {/* Card Header */}
          <div className="border-b border-[var(--color-line-2)] px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--color-ink)]">
              {isEs ? "Capítulos" : "Chapters"}
            </h2>
            {chapters.length > 0 && (
              <span className="text-xs font-medium text-[var(--color-ink-2)]">
                {chapters.length}{" "}
                {chapters.length === 1 ? "chapter" : "chapters"}
              </span>
            )}
          </div>

          {/* Card Body */}
          {chapters.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                {isEs ? "Aún no hay capítulos" : "No chapters yet"}
              </h3>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                {isEs
                  ? "Un capítulo es una lección. Agrega todos los que necesites."
                  : "A chapter is one lesson. Add as many as you need."}
              </p>
              <p className="text-sm text-[var(--color-ink-2)]">
                {isEs
                  ? "Los empleados los completan en orden."
                  : "Employees take them in order."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="primary"
                  disabled={isSaving}
                  onClick={onAddChapter}
                >
                  {isEs ? "Agregar capítulo +" : "Add chapter +"}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <ul
                className={
                  isSaving
                    ? "divide-y divide-[var(--color-line-2)] pointer-events-none select-none opacity-60 transition-opacity"
                    : "divide-y divide-[var(--color-line-2)] transition-opacity"
                }
              >
                {chapters.map((ch, idx) => (
                  <CourseChapterItem
                    key={ch.id}
                    chapter={ch}
                    index={idx}
                    totalCount={chapters.length}
                    isEs={isEs}
                    proceduresMap={proceduresMap}
                    fetchedProcedures={fetchedProcedures}
                    courseUpdatedAt={initialCourse?.updatedAt}
                    isReordering={isReordering}
                    isDeleting={isDeleting}
                    onSelect={onSelectChapter}
                    onMoveUp={(i) => handleMoveChapter(i, "up")}
                    onMoveDown={(i) => handleMoveChapter(i, "down")}
                    onRequestDelete={(chapterItem) =>
                      setChapterToDelete({
                        id: chapterItem.id,
                        title:
                          chapterItem.title ||
                          (isEs ? "este capítulo" : "this chapter"),
                      })
                    }
                  />
                ))}
              </ul>

              {/* Bottom Action Bar inside Card */}
              <div className="border-t border-[var(--color-line-2)] bg-[var(--color-wash)]/40 px-6 py-4 flex items-center justify-start">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  icon={LuPlus}
                  disabled={isSaving}
                  onClick={onAddChapter}
                >
                  {isEs ? "Agregar capítulo" : "Add chapter"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Delete Chapter Confirmation Dialog using standard small Modal */}
        <Modal
          open={Boolean(chapterToDelete)}
          onClose={() => {
            if (!isDeletingLocal) setChapterToDelete(null);
          }}
          size="sm"
        >
          <ModalHeader
            title={isEs ? "Confirmar" : "Confirm"}
            onClose={() => {
              if (!isDeletingLocal) setChapterToDelete(null);
            }}
            closeLabel={isEs ? "Cerrar" : "Close"}
          />
          <ModalBody className="space-y-2">
            <p className="text-sm text-[var(--color-ink-2)] leading-relaxed">
              {isEs
                ? `"${chapterToDelete?.title || ""}" y su contenido se eliminarán permanentemente. Esto no se puede deshacer.`
                : `"${chapterToDelete?.title || ""}" and its contents will be permanently removed. This can't be undone.`}
            </p>
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              variant="neutral"
              size="sm"
              onClick={() => setChapterToDelete(null)}
              disabled={isDeletingLocal}
            >
              {isEs ? "Cancelar" : "Cancel"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeletingLocal}
              onClick={async () => {
                if (!chapterToDelete) return;
                setIsDeletingLocal(true);
                try {
                  await handleRemoveChapter(chapterToDelete.id);
                } finally {
                  setIsDeletingLocal(false);
                  setChapterToDelete(null);
                }
              }}
            >
              {isDeletingLocal
                ? isEs
                  ? "Eliminando..."
                  : "Deleting..."
                : isEs
                  ? "¿Eliminar este capítulo?"
                  : "Delete this chapter?"}
            </Button>
          </ModalFooter>
        </Modal>
      </div>
      {assignmentCourse && (
        <CourseAssignmentModal
          open={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          locale={locale}
          course={assignmentCourse}
          onEditMissingChapter={
            onEditChapterQuiz
              ? (chapterNumber) => {
                  const targetChapter =
                    chapters[chapterNumber - 1] || chapters[0];
                  if (targetChapter) {
                    setIsAssignModalOpen(false);
                    onEditChapterQuiz(targetChapter);
                  }
                }
              : undefined
          }
        />
      )}
    </>
  );
}
