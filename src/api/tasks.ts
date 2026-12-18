import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { AdminTask, AdminTaskList, MyTasks, Task, TaskStatus } from "./types";

// ---------- Admin ----------

export function useAdminTasks(status: "OPEN" | "DONE" | "ALL") {
  return useQuery({ queryKey: ["tasks", status], queryFn: () => api<AdminTaskList>(`/tasks?status=${status}`) });
}

export interface TaskInput {
  title: string;
  description: string | null;
  assigneeId: string;
  dueDate: string | null;
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) => api<AdminTask>("/tasks", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useUpdateTask(id: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<TaskInput> & { status?: TaskStatus }) => api<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/tasks/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

// ---------- Staff ----------

export function useMyTasks() {
  return useQuery({ queryKey: ["me", "tasks"], queryFn: () => api<MyTasks>("/me/tasks"), refetchInterval: 120_000 });
}

export function useSetMyTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: TaskStatus }) => api<Task>(`/me/tasks/${v.id}/status`, { method: "POST", body: JSON.stringify({ status: v.status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me", "tasks"] }),
  });
}
