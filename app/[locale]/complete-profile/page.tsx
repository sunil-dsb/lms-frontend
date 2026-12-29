"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { LuCircleAlert, LuLoader } from "react-icons/lu";
import { LoadingButton } from "@/components/ui/loading-button";
import { ErrorState } from "@/components/ui/error-state";
import { StatusPill } from "@/components/ui/status-pill";
import { http } from "@/lib/http";
import { ApiException } from "@/lib/errors";

interface MeEmployee {
  id: string;
  name: string;
  email: string;
  role: string;
  stations?: Array<{ id: string; name: string }>;
  jobs?: Array<{ id: string; name: string }>;
}

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
] as const;

const RELATIONSHIPS = [
  "Parent",
  "Spouse or partner",
  "Sibling",
  "Child",
  "Friend",
  "Other",
];

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function formatSin(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 9);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

function maskSin(sin: string): string {
  const digits = sin.replace(/\D/g, "");
  if (digits.length < 3) return "••• ••• •••";
  return `••• ••• ${digits.slice(-3)}`;
}

export default function CompleteProfilePage() {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale || "en";
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [relOpen, setRelOpen] = useState(false);
  const [me, setMe] = useState<MeEmployee | null>(null);
  const [showSin, setShowSin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [navPending, startNavTransition] = useTransition();

  const [form, setForm] = useState({
    dateOfBirth: "",
    phoneNumber: "",
    gender: "",
    fathersName: "",
    address: "",
    sinNumber: "",
    emergencyContactName: "",
    emergencyContactRelation: "",
    emergencyContactPhone: "",
  });

  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    http
      .get<{ data?: { employee?: MeEmployee } }>("/api/v1/auth/me")
      .then((res) => {
        if (res.data?.data?.employee) {
          setMe(res.data.data.employee);
        }
      })
      .catch(() => {});
  }, []);

  function focusFirstError(newErrors: Record<string, string>) {
    const firstKey = Object.keys(newErrors)[0];
    if (firstKey && fieldRefs.current[firstKey]) {
      fieldRefs.current[firstKey]?.focus();
    }
  }

  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    if (!form.dateOfBirth) {
      next.dateOfBirth = "Enter your date of birth";
    } else {
      const dob = new Date(form.dateOfBirth);
      const today = new Date();
      if (dob > today) {
        next.dateOfBirth = "Date of birth cannot be in the future";
      } else {
        const age =
          today.getFullYear() -
          dob.getFullYear() -
          (today < new Date(today.getFullYear(), dob.getMonth(), dob.getDate())
            ? 1
            : 0);
        if (age < 16) {
          next.dateOfBirth = "You must be at least 16 years old";
        }
      }
    }

    const phoneDigits = form.phoneNumber.replace(/\D/g, "");
    if (phoneDigits.length !== 10) {
      next.phoneNumber = "Enter all 10 digits of your phone number";
    }

    if (!form.gender) {
      next.gender = "Select your gender";
    }
    if (!form.address.trim()) {
      next.address = "Enter your home address";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusFirstError(next);
      return false;
    }
    return true;
  }

  function validateStep2(): boolean {
    const next: Record<string, string> = {};
    if (!form.address.trim()) {
      next.address = "Enter your home address";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusFirstError(next);
      return false;
    }
    return true;
  }

  function validateStep3(): boolean {
    const next: Record<string, string> = {};
    if (!form.emergencyContactName.trim()) {
      next.emergencyContactName = "Enter a contact name";
    }
    if (!form.emergencyContactRelation) {
      next.emergencyContactRelation = "Select a relationship";
    }
    const emDigits = form.emergencyContactPhone.replace(/\D/g, "");
    if (emDigits.length !== 10) {
      next.emergencyContactPhone = "Enter all 10 digits";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      focusFirstError(next);
      return false;
    }
    return true;
  }

  async function handleSubmit() {
    if (!validateStep1()) return;
    setServerError("");
    setSubmitting(true);

    try {
      await http.post("/api/v1/auth/complete-profile", {
        dateOfBirth: form.dateOfBirth,
        phoneNumber: form.phoneNumber,
        gender: form.gender,
        fathersName: form.fathersName.trim() || undefined,
        address: form.address,
      });
      setStep(4);
    } catch (err: unknown) {
      if (err instanceof ApiException) {
        const apiErrors = err.details;
        if (apiErrors.length > 0) {
          const fieldMap: Record<string, string> = {};
          for (const item of apiErrors) {
            if (item.path && item.message) {
              fieldMap[item.path] = item.message;
            }
          }
          setErrors(fieldMap);
          const firstField = apiErrors[0]?.path ?? "";
          if (
            ["dateOfBirth", "phoneNumber", "gender", "fathersName"].includes(
              firstField,
            )
          ) {
            setStep(1);
          } else if (["address", "sinNumber"].includes(firstField)) {
            setStep(2);
          }
          // Field validation belongs beside the field, as with client-side
          // validation. Reserve the page-level alert for request failures.
          setServerError("");
        } else {
          const msg =
            err.message || "Failed to save profile. Please check your details.";
          setServerError(msg);
          toast.error(msg);
        }
      } else {
        setServerError("Failed to save profile.");
        toast.error("Failed to save profile.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const stepLabels: Record<1 | 2 | 3, string> = {
    1: "STEP 1 OF 2 · ABOUT YOU",
    2: "STEP 2 OF 2 · HOME ADDRESS",
    3: "",
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-8 text-[var(--color-ink)]">
      <div style={{ width: "100%", maxWidth: "480px", margin: "0 auto" }}>
        {/* Existing Employee Info Card */}
        {me && step !== 4 && (
          <div className="mb-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">
                    {me.name}
                  </p>
                  <p className="text-xs text-[var(--color-ink-2)]">
                    {me.email}
                  </p>
                </div>
                {me.role && (
                  <StatusPill
                    tone="neutral"
                    className="bg-[var(--color-brand-tint)] text-[var(--color-brand-700)] capitalize"
                  >
                    {me.role.replace("_", " ")}
                  </StatusPill>
                )}
              </div>
              {((me.jobs && me.jobs.length > 0) ||
                (me.stations && me.stations.length > 0)) && (
                <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
                  {me.jobs && me.jobs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[var(--color-ink-3)]">
                        Roles:
                      </span>
                      {me.jobs.map((j) => (
                        <StatusPill key={j.id} tone="neutral">
                          {j.name}
                        </StatusPill>
                      ))}
                    </div>
                  )}
                  {me.stations && me.stations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[var(--color-ink-3)]">
                        Stations:
                      </span>
                      {me.stations.map((s) => (
                        <StatusPill key={s.id} tone="neutral">
                          {s.name}
                        </StatusPill>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-6 sm:p-8">
          {step !== 4 ? (
            <>
              <h1 className="text-xl font-semibold text-[var(--color-ink)]">
                Complete your profile
              </h1>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                A few details to finish onboarding. It takes about 1 minute.
              </p>

              {serverError && (
                <ErrorState
                  title="Could not save profile"
                  message={serverError}
                  retryLabel="Try again"
                  onRetry={handleSubmit}
                  compact
                />
              )}

              {/* STEP 1: ABOUT YOU */}
              {step === 1 && (
                <div className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                        Date of birth *
                      </label>
                      <input
                        ref={(el) => {
                          fieldRefs.current.dateOfBirth = el;
                        }}
                        type="date"
                        value={form.dateOfBirth}
                        onChange={(e) => {
                          setForm({ ...form, dateOfBirth: e.target.value });
                          setErrors((prev) => ({ ...prev, dateOfBirth: "" }));
                        }}
                        aria-invalid={Boolean(errors.dateOfBirth)}
                        aria-describedby={
                          errors.dateOfBirth ? "date-of-birth-error" : undefined
                        }
                        className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                          errors.dateOfBirth
                            ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                            : "border-[var(--color-line)]"
                        }`}
                      />
                      {errors.dateOfBirth && (
                        <p
                          id="date-of-birth-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                        >
                          {errors.dateOfBirth}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                        Phone number *
                      </label>
                      <input
                        ref={(el) => {
                          fieldRefs.current.phoneNumber = el;
                        }}
                        type="tel"
                        placeholder="(000) 000-0000"
                        value={form.phoneNumber}
                        onChange={(e) => {
                          setForm({
                            ...form,
                            phoneNumber: formatPhone(e.target.value),
                          });
                          setErrors((prev) => ({ ...prev, phoneNumber: "" }));
                        }}
                        aria-invalid={Boolean(errors.phoneNumber)}
                        aria-describedby={
                          errors.phoneNumber ? "phone-number-error" : undefined
                        }
                        className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                          errors.phoneNumber
                            ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                            : "border-[var(--color-line)]"
                        }`}
                      />
                      {errors.phoneNumber && (
                        <p
                          id="phone-number-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                        >
                          {errors.phoneNumber}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                      Gender *
                    </label>
                    <div
                      ref={(el) => {
                        fieldRefs.current.gender = el;
                      }}
                      tabIndex={-1}
                      aria-invalid={Boolean(errors.gender)}
                      className={`grid grid-cols-2 gap-2 sm:grid-cols-4 ${
                        errors.gender
                          ? "rounded-lg ring-1 ring-[var(--color-bad)]"
                          : ""
                      }`}
                    >
                      {GENDERS.map((g) => {
                        const active = form.gender === g.value;
                        return (
                          <button
                            key={g.value}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, gender: g.value });
                              setErrors((prev) => ({ ...prev, gender: "" }));
                            }}
                            className={`h-12 rounded-lg border px-3 text-sm font-medium transition ${
                              active
                                ? "border-[#d4472a] bg-[#d4472a]/10 text-[#d4472a]"
                                : "border-[var(--color-line)] bg-[var(--color-bg)] text-[var(--color-ink)] hover:bg-[var(--color-panel)]"
                            }`}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                    {errors.gender && (
                      <p
                        id="gender-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                      >
                        {errors.gender}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                      Father&apos;s name (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={form.fathersName}
                      onChange={(e) => {
                        setForm({ ...form, fathersName: e.target.value });
                        setErrors((prev) => ({ ...prev, fathersName: "" }));
                      }}
                      aria-invalid={Boolean(errors.fathersName)}
                      aria-describedby={
                        errors.fathersName ? "fathers-name-error" : undefined
                      }
                      className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                        errors.fathersName
                          ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                          : "border-[var(--color-line)]"
                      }`}
                    />
                    {errors.fathersName && (
                      <p
                        id="fathers-name-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                      >
                        {errors.fathersName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                      Home address *
                    </label>
                    <input
                      ref={(el) => {
                        fieldRefs.current.address = el;
                      }}
                      type="text"
                      value={form.address}
                      onChange={(e) => {
                        setForm({ ...form, address: e.target.value });
                        setErrors((prev) => ({ ...prev, address: "" }));
                      }}
                      aria-invalid={Boolean(errors.address)}
                      aria-describedby={
                        errors.address ? "address-error" : undefined
                      }
                      className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                        errors.address
                          ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                          : "border-[var(--color-line)]"
                      }`}
                    />
                    {errors.address && (
                      <p
                        id="address-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                      >
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <LoadingButton
                    type="button"
                    size="lg"
                    loading={submitting}
                    loadingLabel="Saving..."
                    onClick={handleSubmit}
                    className="w-full"
                  >
                    Complete profile
                  </LoadingButton>
                </div>
              )}

              {/* STEP 2 REMOVED (SINGLE-STEP ONBOARDING) */}
              {false && step === 2 && (
                <div className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                      Home address *
                    </label>
                    <input
                      ref={(el) => {
                        fieldRefs.current.address = el;
                      }}
                      type="text"
                      value={form.address}
                      onChange={(e) => {
                        setForm({ ...form, address: e.target.value });
                        setErrors((prev) => ({ ...prev, address: "" }));
                      }}
                      aria-invalid={Boolean(errors.address)}
                      aria-describedby={
                        errors.address ? "address-error" : undefined
                      }
                      className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                        errors.address
                          ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                          : "border-[var(--color-line)]"
                      }`}
                    />
                    {errors.address && (
                      <p
                        id="address-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                      >
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setErrors({});
                        setStep(1);
                      }}
                      className="h-12 rounded-full border border-[var(--color-line)] px-6 text-sm font-medium text-[var(--color-ink)]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      aria-busy={submitting || undefined}
                      onClick={handleSubmit}
                      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#d4472a] text-sm font-medium text-white hover:bg-[#b83b21] disabled:opacity-50"
                    >
                      {submitting ? (
                        <LuLoader
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : null}
                      {submitting ? "Saving…" : "Complete profile"}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: EMERGENCY CONTACT */}
              {step === 3 && (
                <div className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                        Contact name *
                      </label>
                      <input
                        ref={(el) => {
                          fieldRefs.current.emergencyContactName = el;
                        }}
                        type="text"
                        value={form.emergencyContactName}
                        onChange={(e) => {
                          setForm({
                            ...form,
                            emergencyContactName: e.target.value,
                          });
                          setErrors((prev) => ({
                            ...prev,
                            emergencyContactName: "",
                          }));
                        }}
                        aria-invalid={Boolean(errors.emergencyContactName)}
                        aria-describedby={
                          errors.emergencyContactName
                            ? "emergency-contact-name-error"
                            : undefined
                        }
                        className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                          errors.emergencyContactName
                            ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                            : "border-[var(--color-line)]"
                        }`}
                      />
                      {errors.emergencyContactName && (
                        <p
                          id="emergency-contact-name-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                        >
                          {errors.emergencyContactName}
                        </p>
                      )}
                    </div>

                    <div className="relative">
                      <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                        Relationship *
                      </label>
                      <button
                        ref={(el) => {
                          fieldRefs.current.emergencyContactRelation = el;
                        }}
                        type="button"
                        onClick={() => setRelOpen((prev) => !prev)}
                        aria-invalid={Boolean(errors.emergencyContactRelation)}
                        aria-describedby={
                          errors.emergencyContactRelation
                            ? "emergency-contact-relation-error"
                            : undefined
                        }
                        className={`flex h-12 w-full items-center justify-between rounded-lg border bg-[var(--color-bg)] px-3 text-left text-sm text-[var(--color-ink)] ${
                          errors.emergencyContactRelation
                            ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                            : "border-[var(--color-line)]"
                        }`}
                      >
                        <span
                          className={
                            form.emergencyContactRelation
                              ? ""
                              : "text-[var(--color-ink-2)]"
                          }
                        >
                          {form.emergencyContactRelation || "Select..."}
                        </span>
                        <span className="text-xs text-[var(--color-ink-2)]">
                          ▾
                        </span>
                      </button>
                      {relOpen && (
                        <div className="absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] shadow-lg">
                          {RELATIONSHIPS.map((rel) => (
                            <button
                              key={rel}
                              type="button"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  emergencyContactRelation: rel,
                                });
                                setErrors((prev) => ({
                                  ...prev,
                                  emergencyContactRelation: "",
                                }));
                                setRelOpen(false);
                              }}
                              className={`block w-full px-3 py-2 text-left text-sm transition hover:bg-[var(--color-panel)] ${
                                form.emergencyContactRelation === rel
                                  ? "font-semibold text-[#d4472a]"
                                  : "text-[var(--color-ink)]"
                              }`}
                            >
                              {rel}
                            </button>
                          ))}
                        </div>
                      )}
                      {errors.emergencyContactRelation && (
                        <p
                          id="emergency-contact-relation-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                        >
                          {errors.emergencyContactRelation}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[var(--color-ink)]">
                      Contact phone *
                    </label>
                    <input
                      ref={(el) => {
                        fieldRefs.current.emergencyContactPhone = el;
                      }}
                      type="tel"
                      placeholder="(000) 000-0000"
                      value={form.emergencyContactPhone}
                      onChange={(e) => {
                        setForm({
                          ...form,
                          emergencyContactPhone: formatPhone(e.target.value),
                        });
                        setErrors((prev) => ({
                          ...prev,
                          emergencyContactPhone: "",
                        }));
                      }}
                      aria-invalid={Boolean(errors.emergencyContactPhone)}
                      aria-describedby={
                        errors.emergencyContactPhone
                          ? "emergency-contact-phone-error"
                          : undefined
                      }
                      className={`h-12 w-full rounded-lg border bg-[var(--color-bg)] px-3 text-sm text-[var(--color-ink)] ${
                        errors.emergencyContactPhone
                          ? "border-[var(--color-bad)] focus-visible:ring-2 focus-visible:ring-[var(--color-bad)]"
                          : "border-[var(--color-line)]"
                      }`}
                    />
                    <p className="mt-1 text-xs text-[var(--color-ink-2)]">
                      We call this person only in an emergency.
                    </p>
                    {errors.emergencyContactPhone && (
                      <p
                        id="emergency-contact-phone-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[var(--color-bad)]"
                      >
                        {errors.emergencyContactPhone}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setErrors({});
                        setStep(2);
                      }}
                      className="h-12 rounded-full border border-[var(--color-line)] px-6 text-sm font-medium text-[var(--color-ink)]"
                    >
                      Back
                    </button>
                    <LoadingButton
                      type="button"
                      loading={submitting}
                      loadingLabel="Saving…"
                      onClick={handleSubmit}
                      variant="primary"
                      size="lg"
                      className="h-12 flex-1"
                    >
                      Complete profile
                    </LoadingButton>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* STEP 4: SUCCESS SUMMARY */
            <div className="py-4 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-ok-fill)] text-xl text-white">
                ✓
              </div>
              <h1 className="text-2xl font-semibold text-[var(--color-ink)]">
                You&apos;re all set!
              </h1>
              <p className="mt-1 text-sm text-[var(--color-ink-2)]">
                Your profile is complete. You can now open your training.
              </p>

              <div className="mt-6 divide-y divide-[var(--color-line)] rounded-xl border border-[var(--color-line)] bg-[var(--color-bg)] text-left text-sm">
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[var(--color-ink-2)]">
                    Date of birth
                  </span>
                  <span className="font-medium text-[var(--color-ink)]">
                    {form.dateOfBirth}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[var(--color-ink-2)]">
                    Phone number
                  </span>
                  <span className="font-medium text-[var(--color-ink)]">
                    {form.phoneNumber}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[var(--color-ink-2)]">
                    Home address
                  </span>
                  <span className="font-medium text-[var(--color-ink)]">
                    {form.address}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 rounded-full border border-[var(--color-line)] px-6 text-sm font-medium text-[var(--color-ink)]"
                >
                  Edit details
                </button>
                <LoadingButton
                  type="button"
                  size="lg"
                  loading={navPending}
                  loadingLabel="Opening..."
                  onClick={() => {
                    const isAdminRole =
                      me?.role === "manager" ||
                      me?.role === "supervisor" ||
                      me?.role === "super_admin";
                    startNavTransition(() => {
                      router.push(
                        isAdminRole
                          ? `/${locale}/admin`
                          : `/${locale}/employee/home`,
                      );
                    });
                  }}
                  className="flex-1"
                >
                  {me?.role === "manager" ||
                  me?.role === "supervisor" ||
                  me?.role === "super_admin"
                    ? "Go to dashboard"
                    : "Go to training"}
                </LoadingButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
