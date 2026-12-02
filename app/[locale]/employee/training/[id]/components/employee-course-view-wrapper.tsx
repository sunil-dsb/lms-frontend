"use client";

import * as React from "react";
import { CourseChaptersView } from "./course-chapters-view";
import type { CourseChaptersViewData } from "@/lib/course-chapters-data";
import type { Employee } from "@/lib/types";

interface EmployeeCourseViewWrapperProps {
  initialData: CourseChaptersViewData;
  locale: string;
  employee?: Employee;
}

export function EmployeeCourseViewWrapper({
  initialData,
  locale,
  employee,
}: EmployeeCourseViewWrapperProps): React.ReactElement {
  return (
    <CourseChaptersView
      data={initialData}
      locale={locale}
      employee={employee}
    />
  );
}
