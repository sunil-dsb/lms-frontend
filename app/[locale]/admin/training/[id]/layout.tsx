import type * as React from "react";
import { PendingNavProvider } from "@/app/[locale]/employee/training/components/pending-nav";

export default function AdminTrainingCourseLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return <PendingNavProvider>{children}</PendingNavProvider>;
}
