import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useDecideLeave, useLeaveRequests } from "../../../api/attendance";
import type { AdminLeaveItem } from "../../../api/types";
import { Avatar } from "../../../components/Avatar";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { StatusPill } from "../../../components/StatusPill";
import { confirmAction } from "../../../lib/confirm";
import { formatDate } from "../../../lib/date";
import { colors, font, radius } from "../../../theme/theme";

export default function LeaveRequests() {
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const { data, isLoading, error, refetch } = useLeaveRequests(filter);
  const decide = useDecideLeave();
  const [actionError, setActionError] = useState<string | null>(null);

  function ask(item: AdminLeaveItem, decision: "APPROVED" | "REJECTED") {
    const approve = decision === "APPROVED";
    confirmAction({
      title: approve ? "Approve this leave?" : "Reject this leave?",
      message: `${item.name}: ${range(item)} (${item.days} day${item.days === 1 ? "" : "s"}).${
        approve ? " Those days will be marked as leave. Days they already worked are not changed." : ""
      }`,
      confirmLabel: approve ? "Approve" : "Reject",
      destructive: !approve,
      onConfirm: () => {
        setActionError(null);
        decide.mutate({ id: item.id, decision }, { onError: (e) => setActionError(e.message) });
      },
    });
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title="Leave requests" />
      <View style={styles.chips}>
        {(["PENDING", "ALL"] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === f }}
            style={[styles.chip, filter === f && styles.chipActive]}
          >
            <Text style={[styles.chipText, filter === f && { color: colors.white }]}>{f === "PENDING" ? "Waiting" : "All"}</Text>
          </Pressable>
        ))}
      </View>

      {actionError ? (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : error && !data ? (
        <View style={styles.message}>
          <Text style={styles.messageTitle}>Could not load requests</Text>
          <Text style={styles.messageBody}>{error.message}</Text>
          <Pressable onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
            <Text style={{ color: colors.white, fontWeight: font.weight.semibold }}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={data?.items ?? []}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View style={styles.message}>
              <Text style={styles.messageTitle}>{filter === "PENDING" ? "Nothing waiting" : "No leave requests yet"}</Text>
              <Text style={styles.messageBody}>New requests from staff appear here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.top}>
                <Avatar name={item.name} size={38} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.sub}>{item.designation}</Text>
                </View>
                {item.status !== "PENDING" ? (
                  <StatusPill label={item.status === "APPROVED" ? "Approved" : "Rejected"} tone={item.status === "APPROVED" ? "success" : "danger"} />
                ) : null}
              </View>
              <Text style={styles.dates}>
                {range(item)} · {item.days} day{item.days === 1 ? "" : "s"}
              </Text>
              {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
              {item.status === "PENDING" ? (
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => ask(item, "REJECTED")}
                    disabled={decide.isPending}
                    accessibilityRole="button"
                    accessibilityLabel={`Reject leave for ${item.name}`}
                    style={[styles.btn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <Text style={[styles.btnText, { color: colors.danger }]}>Reject</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => ask(item, "APPROVED")}
                    disabled={decide.isPending}
                    accessibilityRole="button"
                    accessibilityLabel={`Approve leave for ${item.name}`}
                    style={[styles.btn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.btnText, { color: colors.white }]}>Approve</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
}

function range(l: { fromDate: string; toDate: string }) {
  return l.fromDate === l.toDate ? formatDate(l.fromDate) : `${formatDate(l.fromDate)} to ${formatDate(l.toDate)}`;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.size.sm, color: colors.muted, fontWeight: font.weight.semibold },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  top: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted },
  dates: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  reason: { fontSize: font.size.sm, color: colors.muted, marginTop: 4 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  btnText: { fontWeight: font.weight.semibold, fontSize: font.size.sm },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginHorizontal: 16, marginTop: 12 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
  retry: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary },
});
