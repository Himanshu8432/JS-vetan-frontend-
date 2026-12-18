import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAdminTasks } from "../../../api/tasks";
import { Avatar } from "../../../components/Avatar";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { Segmented } from "../../../components/Segmented";
import { StatusPill } from "../../../components/StatusPill";
import { TASK_STATUS } from "../../../features/tasks/meta";
import { formatDate } from "../../../lib/date";
import { colors, font, radius } from "../../../theme/theme";

export default function Tasks() {
  const [view, setView] = useState<"OPEN" | "DONE">("OPEN");
  const { data, isLoading, error, refetch, isFetching } = useAdminTasks(view);

  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Tasks"
        right={
          <Pressable onPress={() => router.push("/more/task")} hitSlop={10} accessibilityRole="button" accessibilityLabel="New task">
            <Ionicons name="add-circle" size={28} color={colors.primary} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "OPEN", label: data ? `Open (${data.counts.open})` : "Open" },
            { value: "DONE", label: data ? `Done (${data.counts.done})` : "Done" },
          ]}
        />
        {data && data.counts.overdue > 0 && view === "OPEN" ? (
          <View style={styles.overdueBanner} accessibilityLiveRegion="polite">
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.overdueText}>
              {data.counts.overdue} overdue task{data.counts.overdue === 1 ? "" : "s"}
            </Text>
          </View>
        ) : null}

        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}

        {data && data.items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkbox-outline" size={34} color={colors.muted} />
            <Text style={styles.emptyTitle}>{view === "OPEN" ? "No open tasks" : "Nothing finished yet"}</Text>
            {view === "OPEN" ? <Text style={styles.emptySub}>Tap + to give someone a task.</Text> : null}
          </View>
        ) : null}

        {data && data.items.length > 0 ? (
          <View style={styles.list}>
            {data.items.map((t, i) => (
              <Pressable
                key={t.id}
                style={[styles.row, i > 0 && styles.border]}
                onPress={() => router.push({ pathname: "/more/task", params: { id: t.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${t.title}, for ${t.name}. ${TASK_STATUS[t.status].label}${t.overdue ? ", overdue" : ""}`}
              >
                <Avatar name={t.name} size={36} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {t.title}
                  </Text>
                  <Text style={styles.meta}>
                    {t.name}
                    {t.dueDate ? ` · due ${formatDate(t.dueDate)}` : ""}
                  </Text>
                  <View style={styles.pills}>
                    <StatusPill label={TASK_STATUS[t.status].label} tone={TASK_STATUS[t.status].tone} />
                    {t.overdue ? <StatusPill label="Overdue" tone="danger" /> : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
  overdueBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.dangerSoft, padding: 12, borderRadius: radius.md, marginBottom: 12 },
  overdueText: { color: colors.danger, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  emptyBox: { alignItems: "center", paddingVertical: 50, gap: 6 },
  emptyTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  emptySub: { fontSize: font.size.sm, color: colors.muted },
  list: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, minHeight: 70 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  title: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  meta: { fontSize: font.size.xs, color: colors.muted },
  pills: { flexDirection: "row", gap: 6 },
});
