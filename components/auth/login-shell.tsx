"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { LuPlay, LuShieldCheck } from "react-icons/lu";
import { LocaleSwitch } from "@/components/ui/locale-switch";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface LoginShellProps {
  locale: string;
  children: React.ReactNode;
}

/** Photos behind the restaurant side, shown one after another. */
const SLIDES = [
  { src: "/img/login-table.jpg", altKey: "slideTable" },
  { src: "/img/login-dining-room.jpg", altKey: "slideDiningRoom" },
  { src: "/img/promo2.jpg", altKey: "slideFish" },
  { src: "/img/c7.jpg", altKey: "slideShrimp" },
] as const;

const SLIDE_MS = 5000;

/**
 * Sign-in layout from the Baysics design canvas, artboard
 * "Sign in · B · stronger left side (bilingual headline)": the restaurant on
 * the left (photos cross-fading, bilingual headline, three promises, a review), the
 * form on the right. Below `lg` the restaurant side becomes
 * a short band above the form with only the brand and the headline, so the
 * form is still near the top on a phone.
 *
 * Only used by /login. Forgot / reset / set password keep AuthShell.
 */
export function LoginShell({
  locale,
  children,
}: LoginShellProps): React.ReactElement {
  const tApp = useTranslations("app");
  const t = useTranslations("login");
  const [active, setActive] = useState(0);

  useEffect(() => {
    // Respect reduced motion: keep the first photo still.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setActive((i) => (i + 1) % SLIDES.length),
      SLIDE_MS,
    );
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-dvh w-full bg-surface text-ink lg:grid lg:grid-cols-2">
      {/* Restaurant side */}
      <section
        aria-label="Baysics"
        className="relative flex flex-col overflow-hidden text-white lg:min-h-dvh"
      >
        {SLIDES.map((slide, i) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={i === active ? t(slide.altKey) : ""}
            aria-hidden={i === active ? undefined : true}
            data-active={i === active}
            className="login-slide absolute inset-0 size-full object-cover"
          />
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-b from-scrim via-transparent to-scrim"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-scrim-strong via-scrim-strong/75 via-55% to-transparent"
        />

        {/* Brand */}
        <div className="relative flex items-center gap-3 px-6 pt-6 sm:px-12 sm:pt-8">
          <img
            src="/baysics-icon.svg"
            alt=""
            className="size-10 shrink-0 rounded-lg shadow-e2"
          />
          <span className="flex flex-col leading-heading">
            <b className="font-brand text-lg font-normal leading-display">
              baysics.
            </b>
            <span className="text-sm text-white/85">{t("brandTagline")}</span>
          </span>
        </div>

        <div className="relative mt-auto flex w-full max-w-doc flex-col gap-6 px-6 pb-6 pt-8 sm:px-12 sm:pb-10 lg:pt-16">
          {/* Bilingual headline */}
          <div className="flex flex-col gap-2 text-shadow-photo">
            <h2 className="font-display text-xl font-bold leading-display tracking-tight lg:text-2xl">
              {t("heroTitle")}
            </h2>
            <p
              lang={locale === "es" ? "en" : "es"}
              className="text-base leading-heading text-on-photo-accent lg:text-md"
            >
              {t("heroSecond")}
            </p>
          </div>

          {/* Promises: desktop only */}
          <ul className="hidden flex-col gap-2 text-sm text-white/90 text-shadow-photo lg:flex">
            <li className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-white/15 text-xs">
                <LuPlay aria-hidden="true" />
              </span>
              {t("promiseVideo")}
            </li>
            <li className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-white/15 text-xs">
                <LuShieldCheck aria-hidden="true" />
              </span>
              {t("promiseSafety")}
            </li>
            <li className="flex items-center gap-2">
              <span
                className="notranslate flex size-6 shrink-0 items-center justify-center rounded-sm bg-white/15 text-xs font-bold"
                translate="no"
                aria-hidden="true"
              >
                {locale === "es" ? "EN" : "ES"}
              </span>
              {t("promiseLanguage")}
            </li>
          </ul>

          {/* Review: desktop only */}
          <figure className="hidden items-center gap-4 border-t border-white/25 pt-5 lg:flex">
            <img
              src="/img/login-chef.svg"
              alt=""
              className="size-12 shrink-0 rounded-full"
            />
            <figcaption className="flex flex-col gap-1">
              <span className="text-base italic">{t("chefQuote")}</span>
              <span className="text-sm text-white/85">{t("chefName")}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Sign-in side */}
      <section className="flex flex-col bg-surface px-6 py-6 sm:px-12 lg:min-h-dvh">
        <div className="flex items-center justify-end gap-3">
          <ThemeToggle
            labels={{
              toDark: tApp("themeToDark"),
              toLight: tApp("themeToLight"),
            }}
          />
          <LocaleSwitch locale={locale} label={tApp("langLabel")} />
        </div>

        <main className="login-rise mx-auto my-auto w-full max-w-card py-8">
          {children}
        </main>
      </section>
    </div>
  );
}
