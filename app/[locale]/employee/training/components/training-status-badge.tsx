"use client";

import * as React from "react";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import type { EmployeeTrainingItem } from "../lib/training-view-types";

interface TrainingStatusBadgeProps {
  status: EmployeeTrainingItem["status"];
  locale?: string;
  className?: string;
}

const STATUS_CONFIG: Record<
  EmployeeTrainingItem["status"],
  {
    en: string;
    es: string;
    tone: StatusTone;
  }
> = {
  not_started: {
    en: "Not started",
    es: "No iniciado",
    tone: "neutral",
  },
  in_progress: {
    en: "In progress",
    es: "En curso",
    tone: "progress",
  },
  due_soon: {
    en: "Due soon",
    es: "Vence pronto",
    tone: "warn",
  },
  overdue: {
    en: "Overdue",
    es: "Vencido",
    tone: "bad",
  },
  complete: {
    en: "Completed",
    es: "Completado",
    tone: "ok",
  },
};

export function TrainingStatusBadge({
  status,
  locale = "en",
  className = "",
}: TrainingStatusBadgeProps): React.ReactElement {
  const isEs = locale === "es";
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.not_started;

  return (
    <StatusPill tone={config.tone} withDot className={className}>
      {isEs ? config.es : config.en}
    </StatusPill>
  );
}
