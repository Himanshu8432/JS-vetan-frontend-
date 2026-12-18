import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useMyTasks, useSetMyTaskStatus } from "../api/tasks";
import type { Task, TaskStatus } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { StatusPill } from "../components/StatusPill";
import { TASK_STATUS } from "../features/tasks/meta";
import { formatDate, toIsoLocal } from "../lib/date";
import { colors, font, radius } from "../theme/theme";

// The staff member's own tasks. They can move a task between to-do, in progress and done.
export default function MyTasks() {
  const { data, isLoading, error, refetch, isFetching } = useMyTasks();
  const set = useSetMyTaskStatus();
  const [actionError, setActionError] = useState<string | null>(null);

  function move(t: Task, status: TaskStatus) {
    setActionError(null);
    set.mutate({ id: t.id, status }, { onError: (e) => setActionError(e.message) });
  }

  const busyId = set.isPending ? set.variables?.id : undefined;

  return (
    <View style={styles.page}>
      <ScreenHeader title="My tasks" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}>
        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}
        {actionError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {actionError}
          </Text>
        ) : null}

        {data && data.open.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkmark-done-outline" size={36} color={colors.success} />
            <Text style={styles.emptyTitle}>No open tasks</Text>
            <Text style={styles.emptySub}>New tasks from your admin will show up here.</Text>
          </View>
        ) : null}

        {data?.open.map((t) => (
          <View key={t.id} style={[styles.card, t.overdue && { borderColor: colors.danger }]}>
            <View style={styles.cardHead}>
              <Text style={styles.title}>{t.title}</Text>
              <StatusPill label={TASK_STATUS[t.status].label} tone={TASK_STATUS[t.status].tone} />
            </View>
            {t.description ? <Text style={styles.desc}>{t.description}</Text> : null}
            {t.dueDate ? (
              <Text style={[styles.due, t.overdue && { color: colors.danger, fontWeight: font.weight.semibold }]}>
                {t.overdue ? "Overdue, was due " : "Due "}
                {formatDate(t.dueDate)}
              </Text>
            ) : null}
            <View style={styles.actions}>
              {t.status === "TODO" ? (
                <Pressable style={styles.btn} onPress={() => move(t, "IN_PROGRESS")} disabled={busyId === t.id} accessibilityRole="button" accessibilityLabel={`Start ${t.title}`}>
                  <Text style={styles.btnText}>Start</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.btn, styles.btnPrimary]}
                onPress={() => move(t, "DONE")}
                disabled={busyId === t.id}
                accessibilityRole="button"
                accessibilityLabel={`Mark ${t.title} as done`}
              >
                <Text style={[styles.btnText, { color: colors.white }]}>{busyId === t.id ? "Saving…" : "Mark done"}</Text>
              </Pressable>
            </View>
          </View>
        ))}

        {data && data.done.length > 0 ? (
          <>
            <Text style={styles.section}>RECENTLY DONE</Text>
            <View style={styles.doneCard}>
              {data.done.map((t, i) => (
                <View key={t.id} style={[styles.doneRow, i > 0 && styles.border]}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doneTitle}>{t.title}</Text>
                    {t.completedAt ? <Text style={styles.due}>Finished {formatDate(toIsoLocal(new Date(t.completedAt)))}</Text> : null}
                  </View>
                  <Pressable onPress={() => move(t, "TODO")} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Reopen ${t.title}`}>
                    <Text style={styles.reopen}>Reopen</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
  emptyBox: { alignItems: "center", paddingVertical: 50, gap: 6 },
  emptyTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  emptySub: { fontSize: font.size.sm, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12, gap: 8 },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 8, justifyContent: "space-between" },
  title: { flex: 1, fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  desc: { fontSize: font.size.sm, color: colors.text },
  due: { fontSize: font.size.xs, color: colors.muted },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.card },
  btnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  btnText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 10, marginBottom: 8 },
  doneCard: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, minHeight: 56 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  doneTitle: { fontSize: font.size.sm, color: colors.text },
  reopen: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
});
