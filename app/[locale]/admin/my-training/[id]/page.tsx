import type * as React from "react";
import { renderTrainingCoursePage } from "../../../employee/training/[id]/page";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ chapter?: string; mode?: string }>;
}

export default async function SupervisorMyTrainingCoursePage(
  props: PageProps,
): Promise<React.ReactElement> {
  return renderTrainingCoursePage({ ...props, routeBase: "admin" });
}
