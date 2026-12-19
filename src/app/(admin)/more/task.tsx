import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useStaffList } from "../../../api/staff";
import { useAdminTasks, useCreateTask, useDeleteTask, useUpdateTask } from "../../../api/tasks";
import type { TaskStatus } from "../../../api/types";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { DateField } from "../../../components/DateField";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { Segmented } from "../../../components/Segmented";
import { TextField } from "../../../components/TextField";
import { TASK_STATUS_OPTIONS } from "../../../features/tasks/meta";
import { confirmAction } from "../../../lib/confirm";
import { isoToLocalDate, isValidIso, todayIso } from "../../../lib/date";
import { colors, font, radius } from "../../../theme/theme";
import { goBack } from "../../../lib/nav";

// One screen for both "new task" (no id) and "edit task" (?id=...).
export default function TaskForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const all = useAdminTasks("ALL");
  const existing = all.data?.items.find((t) => t.id === id);
  const staff = useStaffList("", "ALL");
  const create = useCreateTask();
  const update = useUpdateTask(id);
  const remove = useDeleteTask();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState<string | undefined>(undefined);
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [errors, setErrors] = useState<{ title?: string; assignee?: string; due?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(!editing);

  // Fill the form once, when the task arrives. Later refreshes must not overwrite what is being typed.
  useEffect(() => {
    if (editing && existing && !loaded) {
      setTitle(existing.title);
      setDescription(existing.description ?? "");
      setAssigneeId(existing.assigneeId);
      setDueDate(existing.dueDate ?? "");
      setStatus(existing.status);
      setLoaded(true);
    }
  }, [editing, existing, loaded]);

  const people = (staff.data?.items ?? []).filter((s) => s.status === "ACTIVE" || s.id === assigneeId);
  const busy = create.isPending || update.isPending;

  function submit() {
    setFormError(null);
    const e: typeof errors = {};
    if (title.trim().length < 2) e.title = "Give the task a title";
    if (!assigneeId) e.assignee = "Choose who it is for";
    const due = dueDate.trim();
    if (due && !isValidIso(due)) e.due = "Enter a valid date (YYYY-MM-DD) or leave it empty";
    else if (due && due < todayIso() && due !== existing?.dueDate) e.due = "The due date cannot be in the past";
    setErrors(e);
    if (e.title || e.assignee || e.due || !assigneeId) return;

    const input = { title: title.trim(), description: description.trim() || null, assigneeId, dueDate: due || null };
    const opts = { onSuccess: () => goBack("/more/tasks"), onError: (err: Error) => setFormError(err.message) };
    if (editing) update.mutate({ ...input, status }, opts);
    else create.mutate(input, opts);
  }

  function askDelete() {
    if (!id) return;
    confirmAction({
      title: "Delete this task?",
      message: "It is removed for the staff member too. This cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: () => remove.mutate(id, { onSuccess: () => goBack("/more/tasks"), onError: (err) => setFormError(err.message) }),
    });
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title={editing ? "Edit task" : "New task"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {editing && !loaded ? (
            <Text style={styles.hint}>{all.isLoading ? "Loading…" : "This task was not found. It may have been deleted."}</Text>
          ) : (
            <>
              <TextField
                label="Task"
                value={title}
                onChangeText={(v) => {
                  setTitle(v);
                  setErrors((x) => ({ ...x, title: undefined }));
                }}
                placeholder="For example Deliver the order to Baner"
                maxLength={120}
                error={errors.title}
              />
              <TextField label="Details" value={description} onChangeText={setDescription} multiline maxLength={1000} optional />

              <Text style={styles.label}>For</Text>
              <View style={[styles.list, !!errors.assignee && { borderColor: colors.danger }]}>
                {staff.isLoading ? <Text style={styles.hint}>Loading…</Text> : null}
                {people.map((s, i) => (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setAssigneeId(s.id);
                      setErrors((x) => ({ ...x, assignee: undefined }));
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: assigneeId === s.id }}
                    style={[styles.option, i > 0 && styles.optionBorder, assigneeId === s.id && styles.optionOn]}
                  >
                    <Avatar name={s.name} size={30} />
                    <Text style={styles.optionName}>{s.name}</Text>
                    {assigneeId === s.id ? <Text style={styles.tick}>✓</Text> : null}
                  </Pressable>
                ))}
                {!staff.isLoading && people.length === 0 ? <Text style={styles.hint}>No active staff to choose from.</Text> : null}
              </View>
              {errors.assignee ? <Text style={styles.fieldError}>{errors.assignee}</Text> : null}

              <View style={{ height: 14 }} />
              <DateField
                label="Due date (optional)"
                value={dueDate}
                onChange={(v) => {
                  setDueDate(v);
                  setErrors((x) => ({ ...x, due: undefined }));
                }}
                error={errors.due}
                minimumDate={isoToLocalDate(todayIso())}
              />
              {dueDate ? (
                <Pressable onPress={() => setDueDate("")} accessibilityRole="button" accessibilityLabel="Clear due date" style={{ marginTop: -8, marginBottom: 12 }}>
                  <Text style={styles.link}>Clear due date</Text>
                </Pressable>
              ) : null}

              {editing ? <Segmented label="Status" value={status} onChange={setStatus} options={TASK_STATUS_OPTIONS} /> : null}

              {formError ? (
                <View style={styles.error} accessibilityLiveRegion="polite">
                  <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{formError}</Text>
                </View>
              ) : null}
              <Button label={editing ? "Save changes" : "Create task"} onPress={submit} loading={busy} />
              {editing ? <Button label="Delete task" variant="danger-soft" onPress={askDelete} loading={remove.isPending} style={{ marginTop: 10 }} /> : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  list: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, maxHeight: 260, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, minHeight: 48 },
  optionBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  optionOn: { backgroundColor: colors.primarySoft },
  optionName: { flex: 1, fontSize: font.size.md, color: colors.text },
  tick: { color: colors.primary, fontWeight: font.weight.bold },
  hint: { padding: 12, fontSize: font.size.sm, color: colors.muted },
  fieldError: { color: colors.danger, fontSize: font.size.xs, marginTop: 4 },
  link: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
});
