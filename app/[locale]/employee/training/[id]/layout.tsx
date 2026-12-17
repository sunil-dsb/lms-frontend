import type * as React from "react";
import { PendingNavProvider } from "../components/pending-nav";

export default function TrainingCourseLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <PendingNavProvider showDestinationSkeleton>{children}</PendingNavProvider>
  );
}
