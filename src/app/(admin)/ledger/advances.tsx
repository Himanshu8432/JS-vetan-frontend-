import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useAdvanceRequests, useDecideAdvance } from "../../../api/ledger";
import type { AdminAdvanceItem } from "../../../api/types";
import { Avatar } from "../../../components/Avatar";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { StatusPill } from "../../../components/StatusPill";
import { confirmAction } from "../../../lib/confirm";
import { formatDate } from "../../../lib/date";
import { payRate } from "../../../features/payroll/payText";
import { formatInr } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function AdvanceRequests() {
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const { data, isLoading, error, refetch } = useAdvanceRequests(filter);
  const decide = useDecideAdvance();
  const [actionError, setActionError] = useState<string | null>(null);

  function ask(item: AdminAdvanceItem, decision: "APPROVED" | "REJECTED") {
    const approve = decision === "APPROVED";
    confirmAction({
      title: approve ? "Approve this advance?" : "Reject this advance?",
      message: approve
        ? `${formatInr(item.amountPaise)} will be added to ${item.name}'s advance balance, dated today. Hand over the money yourself; the app only keeps the record.`
        : `${item.name} will see that the request was rejected.`,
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
      <ScreenHeader title="Advance requests" />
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
              <Text style={styles.messageTitle}>{filter === "PENDING" ? "Nothing waiting" : "No advance requests yet"}</Text>
              <Text style={styles.messageBody}>Requests from staff appear here.</Text>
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
              <Text style={styles.amount}>{formatInr(item.amountPaise)}</Text>
              <Text style={styles.meta}>Requested {formatDate(item.createdAt.slice(0, 10))}</Text>
              {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
              {item.status === "PENDING" ? (
                <>
                  <Text style={styles.context}>
                    Already owes {item.advanceDuePaise > 0 ? formatInr(item.advanceDuePaise) : "nothing"} · Paid {payRate(item)}
                  </Text>
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() => ask(item, "REJECTED")}
                      disabled={decide.isPending}
                      accessibilityRole="button"
                      accessibilityLabel={`Reject advance for ${item.name}`}
                      style={[styles.btn, { backgroundColor: colors.dangerSoft }]}
                    >
                      <Text style={[styles.btnText, { color: colors.danger }]}>Reject</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => ask(item, "APPROVED")}
                      disabled={decide.isPending}
                      accessibilityRole="button"
                      accessibilityLabel={`Approve advance for ${item.name}`}
                      style={[styles.btn, { backgroundColor: colors.primary }]}
                    >
                      <Text style={[styles.btnText, { color: colors.white }]}>Approve</Text>
                    </Pressable>
                  </View>
                </>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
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
  amount: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  meta: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  reason: { fontSize: font.size.sm, color: colors.text, marginTop: 6 },
  context: { fontSize: font.size.xs, color: colors.muted, marginTop: 8 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  btnText: { fontWeight: font.weight.semibold, fontSize: font.size.sm },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginHorizontal: 16, marginTop: 12 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
  retry: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary },
});
