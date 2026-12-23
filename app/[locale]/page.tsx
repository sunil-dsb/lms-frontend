import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { fetchMe } from "@/lib/api";
import { canAccessAdminPortal } from "@/lib/rbac";

// Root locale page: if signed in, send to /employee/home or /admin/library; otherwise to /login.
export default async function LocaleRootPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<never> {
  // Stop static prerendering: auth must run against the real request cookies.
  // Keep this outside any catch so the bailout error is never swallowed.
  await connection();
  const { locale } = await params;

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c: { name: string; value: string }) => `${c.name}=${c.value}`)
    .join("; ");

  const me = await fetchMe(cookieHeader).catch(() => null);
  if (!me) {
    redirect(`/${locale}/login`);
  }

  if (canAccessAdminPortal(me.employee.role)) {
    redirect(`/${locale}/admin`);
  }

  if (me.employee.status === "pending") {
    redirect(`/${me.employee.languagePref || locale}/set-password`);
  }

  // An employee's interface is in their own language (PROJECT_OVERVIEW §02:
  // "the interface, training, quizzes and AI answers all follow it").
  redirect(`/${me.employee.languagePref || locale}/employee/home`);
}
