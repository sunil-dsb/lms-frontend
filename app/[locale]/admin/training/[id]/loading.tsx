import * as React from "react";
import { CourseDetailSkeleton } from "@/components/admin/training-courses-skeleton";

export default function AdminCourseDetailLoading(): React.ReactElement {
  return <CourseDetailSkeleton sidebarOffsetPx={280} />;
}
