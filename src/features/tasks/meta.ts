import type { TaskStatus } from "../../api/types";

export const TASK_STATUS: Record<TaskStatus, { label: string; tone: "neutral" | "warning" | "success" }> = {
  TODO: { label: "To do", tone: "neutral" },
  IN_PROGRESS: { label: "In progress", tone: "warning" },
  DONE: { label: "Done", tone: "success" },
};

export const TASK_STATUS_OPTIONS = (Object.keys(TASK_STATUS) as TaskStatus[]).map((value) => ({ value, label: TASK_STATUS[value].label }));
