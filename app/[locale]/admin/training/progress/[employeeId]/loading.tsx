import * as React from "react";
import { ProgressDetailSkeleton } from "@/components/admin/progress-skeletons";

export default function EmployeeProgressLoading(): React.ReactElement {
  return <ProgressDetailSkeleton columns={5} withAvatar />;
}
