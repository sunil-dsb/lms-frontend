"use client";

import * as React from "react";
import { LuGraduationCap, LuTrash2, LuUpload } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { uploadMedia } from "@/lib/api";

/**
 * Optional cover image picker for a training course. The uploaded URL is
 * stored on the course (`coverImage`) and shown on the home page recents,
 * the course lists and the employee course screens. Falls back to the
 * graduation-cap glyph when no image is set.
 */
export function CourseCoverPicker({
  imageUrl,
  onChange,
  isEs,
}: {
  imageUrl: string | null;
  onChange: (next: string | null) => void;
  isEs: boolean;
}): React.ReactElement {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);

  const displayFileName = React.useMemo(() => {
    if (fileName) return fileName;
    if (imageUrl) {
      const clean = imageUrl.split("/").pop()?.split("?")[0];
      if (clean) return clean;
    }
    return isEs ? "Sin imagen" : "No image";
  }, [fileName, imageUrl, isEs]);

  function pick(): void {
    if (uploading) return;
    setError(null);
    inputRef.current?.click();
  }

  async function onFile(
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const isImage =
      (file.type && file.type.startsWith("image/")) ||
      /\.(jpe?g|png|webp|gif|svg|avif|bmp|jfif|pjpeg)$/i.test(file.name);
    if (!isImage) {
      setError(
        isEs
          ? "Elige un archivo de imagen (JPG, PNG, WebP…)."
          : "Choose an image file (JPG, PNG, WebP…).",
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError(
        isEs
          ? "La imagen es demasiado grande (máx. 10 MB)."
          : "Image too large (max 10 MB).",
      );
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const uploadedUrl = await uploadMedia(file);
      if (!uploadedUrl) throw new Error("No URL returned from upload");
      setFileName(file.name);
      onChange(uploadedUrl);
      toast.success(isEs ? "Imagen subida" : "Image uploaded");
    } catch (err) {
      console.error("Failed to upload course cover:", err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : isEs
            ? "No se pudo subir la imagen."
            : "Upload failed. Please try again.";
      setError(message);
      toast.error(isEs ? "Error al subir la imagen" : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  }

  function clear(): void {
    if (uploading) return;
    setFileName(null);
    onChange(null);
    setError(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={pick}
          disabled={uploading}
          aria-label={
            imageUrl
              ? isEs
                ? "Cambiar imagen"
                : "Change image"
              : isEs
                ? "Subir imagen"
                : "Upload image"
          }
          className={`relative h-[72px] w-[128px] shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-panel)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-600)] ${
            imageUrl
              ? "border border-[var(--color-line-2)]"
              : "border border-dashed border-[var(--color-line-2)] hover:border-[var(--color-brand-600)] hover:bg-[var(--color-brand-tint)]"
          }`}
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={displayFileName}
              className="size-full object-cover object-center"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-[var(--color-ink-3)]">
              <LuGraduationCap className="text-2xl" aria-hidden="true" />
            </span>
          )}
          {uploading ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
              <span className="spinner text-white" aria-hidden="true" />
            </span>
          ) : null}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-semibold leading-tight text-[var(--color-ink)]">
            {imageUrl
              ? displayFileName
              : isEs
                ? "Añade una imagen de portada"
                : "Add a cover image"}
          </p>
          <p className="text-xs text-[var(--color-ink-3)]">
            {isEs
              ? "Se muestra en la página de inicio y en las tarjetas del curso. JPG, PNG o WebP, máx. 10 MB."
              : "Shown on the home page and course cards. JPG, PNG or WebP, max 10 MB."}
          </p>
          {uploading ? (
            <p className="flex items-center gap-2 text-xs font-medium text-[var(--color-brand-600)]">
              <span className="spinner size-3" aria-hidden="true" />
              {isEs ? "Subiendo imagen…" : "Uploading image…"}
            </p>
          ) : error ? (
            <p className="text-xs font-semibold text-[var(--color-bad)]">
              {error}
            </p>
          ) : null}
        </div>

        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={LuUpload}
            disabled={uploading}
            onClick={pick}
          >
            {uploading
              ? isEs
                ? "Subiendo…"
                : "Uploading…"
              : imageUrl
                ? isEs
                  ? "Cambiar imagen"
                  : "Change image"
                : isEs
                  ? "Subir imagen"
                  : "Upload image"}
          </Button>
          {imageUrl && !uploading ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={LuTrash2}
              onClick={clear}
            >
              {isEs ? "Quitar" : "Remove"}
            </Button>
          ) : null}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.avif"
          className="hidden"
          onChange={(e) => void onFile(e)}
        />
      </div>
    </div>
  );
}
