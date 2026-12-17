import * as React from "react";
import { TrainingSkeleton } from "./components/training-skeleton";

export default function CourseDetailLoading(): React.ReactElement {
  return <TrainingSkeleton variant="overview" />;
}
