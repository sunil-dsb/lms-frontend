/**
 * Shared translation types and error class.
 *
 * All live translation calls go through the backend API (`lib/translate-api.ts`);
 * no Gemini API key is ever exposed to the browser bundle.
 */

export type TranslationLang = "en" | "es";

/** 'not-configured' → the caller stays silent (translation simply off). */
export type TranslationErrorCode =
  "not-configured" | "network" | "api" | "empty-response";

export class TranslationError extends Error {
  readonly code: TranslationErrorCode;

  constructor(code: TranslationErrorCode, message: string) {
    super(message);
    this.name = "TranslationError";
    this.code = code;
  }
}
