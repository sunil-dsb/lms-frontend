"use client";

import * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  LuEye,
  LuEyeOff,
  LuCircleAlert,
  LuLoader,
  LuCheck,
  LuArrowRight,
} from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, ApiException } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";
import { cn } from "@/lib/utils";

interface LoginFormProps {
  locale: string;
  initialEmail?: string;
  status?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  locale,
  initialEmail,
  status,
}: LoginFormProps): React.ReactElement {
  const t = useTranslations("login");
  const router = useRouter();
  const isEs = locale === "es";

  const [email, setEmail] = useState(initialEmail || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    status === "password_set" ? t("passwordSetSuccess") : null,
  );
  const [isPending, startTransition] = useTransition();

  function handleLogin(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError(
        isEs
          ? "Por favor ingresa tu correo electrónico."
          : "Email address is required.",
      );
      return;
    }

    // Client-side email validation to avoid unnecessary backend calls
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError(
        isEs
          ? "Dirección de correo electrónico inválida."
          : "Invalid email address.",
      );
      return;
    }

    if (!password) {
      setError(
        isEs ? "Por favor ingresa tu contraseña." : "Password is required.",
      );
      return;
    }

    startTransition(async () => {
      try {
        const res = await login({ email: trimmedEmail, password });
        if (
          res.employee &&
          (res.employee as { profileCompleted?: boolean }).profileCompleted === false
        ) {
          router.replace(`/${locale}/complete-profile`);
        } else if (canAccessAdminPortal(res.employee?.role)) {
          router.replace(`/${locale}/admin`);
        } else {
          router.replace(`/${locale}/employee/home`);
        }
        router.refresh();
      } catch (err) {
        if (err instanceof ApiException) {
          if (err.code === "ACCOUNT_LOCKED") {
            setError(t("errorLocked"));
          } else if (err.code === "INVALID_CREDENTIALS") {
            setError(t("errorInvalid"));
          } else if (err.details && err.details.length > 0) {
            // Surface specific readable field validation messages from the backend
            const specific = err.details
              .map((d) => d.message)
              .filter(Boolean)
              .join(". ");
            setError(specific || err.message);
          } else if (err.status >= 500 || err.status === 0) {
            setError(t("errorGeneric"));
          } else {
            setError(err.message);
          }
        } else {
          setError(t("errorGeneric"));
        }
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-xl font-bold leading-heading tracking-tight text-ink">
          {t("welcomeHeading")}
        </h1>
        <p className="text-base text-ink-2">{t("welcomeLead")}</p>
      </header>

      <form onSubmit={handleLogin} noValidate className="flex flex-col gap-5">
        {successMessage ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-md border border-ok-line bg-ok-tint px-3 py-2 text-sm font-medium text-ok-700 animate-in fade-in duration-150"
          >
            <LuCheck aria-hidden="true" className="shrink-0 text-ok" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-bad-line bg-bad-tint px-3 py-2 text-sm font-medium text-bad-hover animate-in fade-in duration-150"
          >
            <LuCircleAlert aria-hidden="true" className="shrink-0 text-bad" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Email field */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{t("signInEmailLabel")}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t("signInEmailPlaceholder")}
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            disabled={isPending}
            className={cn(
              "h-tap border-line-3 text-base",
              error &&
                /email/i.test(error) &&
                "border-bad focus:border-bad focus-visible:border-bad",
            )}
          />
        </div>

        {/* Password field */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="password">{t("passwordLabel")}</Label>
            <Link
              href={`/${locale}/forgot-password`}
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              {t("forgotPassword")}
            </Link>
          </div>

          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={t("signInPasswordPlaceholder")}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              disabled={isPending}
              className="h-tap border-line-3 pr-12 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-ink-2 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? (
                <LuEyeOff aria-hidden="true" className="text-md" />
              ) : (
                <LuEye aria-hidden="true" className="text-md" />
              )}
            </button>
          </div>
        </div>

        {/* Hide native browser password reveal icon in Edge/IE */}
        <style>{`
            input[type="password"]::-ms-reveal,
            input[type="password"]::-ms-clear {
              display: none !important;
              width: 0 !important;
              height: 0 !important;
            }
          `}</style>

        {/* Remember me checkbox */}
        <label
          htmlFor="remember"
          className="flex min-h-tap-admin cursor-pointer select-none items-center gap-3 text-base text-ink"
        >
          <input
            id="remember"
            name="remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            disabled={isPending}
            className="size-5 cursor-pointer accent-brand-600"
          />
          {t("keepSignedIn")}
        </label>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full font-semibold"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <LuLoader aria-hidden="true" className="animate-spin" />
              <span>{t("submitting")}</span>
            </>
          ) : (
            <>
              <span>{t("signIn")}</span>
              <LuArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-2">
        {t.rich("cantSignIn", {
          email: (chunks) => (
            <a
              href="mailto:support@baysics.app"
              className="font-semibold text-brand-700 hover:underline"
            >
              {chunks}
            </a>
          ),
        })}
      </p>
    </div>
  );
}
