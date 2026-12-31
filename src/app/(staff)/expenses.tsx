import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCancelExpense, useMyExpenses } from "../../api/expenses";
import { Button } from "../../components/Button";
import { StatusPill } from "../../components/StatusPill";
import { SalaryTag } from "../../components/SalaryTag";
import { ReceiptLink } from "../../features/expenses/ReceiptViewer";
import { ApprovalSteps } from "../../features/expenses/ApprovalSteps";
import { ApprovalsCard } from "../../features/expenses/ApprovalsCard";
import { CATEGORY_META } from "../../features/expenses/categories";
import { confirmAction } from "../../lib/confirm";
import { formatDate, monthLabel } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { colors, font, radius } from "../../theme/theme";

const TONE = { WITH_SUB_ADMIN: "warning", WITH_ADMIN: "warning", APPROVED: "success", REJECTED: "danger" } as const;
const LABEL = { WITH_SUB_ADMIN: "With sub admin", WITH_ADMIN: "With admin", APPROVED: "Approved", REJECTED: "Rejected" } as const;

function Stat({ label, paise, color }: { label: string; paise: number; color?: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${formatInr(paise)}`}>
      <Text style={[styles.statValue, color ? { color } : null]}>{formatInr(paise)}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function MyExpenses() {
  const { data, isLoading, error, refetch, isFetching } = useMyExpenses();
  const cancel = useCancelExpense();
  const [actionError, setActionError] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>My Expenses</Text>
          <Pressable onPress={() => router.push("/expense")} accessibilityRole="button" accessibilityLabel="New expense claim" style={styles.add}>
            <Ionicons name="add" size={18} color={colors.white} />
            <Text style={styles.addText}>New claim</Text>
          </Pressable>
        </View>

        <ApprovalsCard />

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load your expenses</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
          </View>
        ) : data ? (
          <>
            <View style={styles.stats}>
              <Stat label={`Approved in ${monthLabel(data.month).split(" ")[0]}`} paise={data.approvedThisMonthPaise} />
              <Stat label="Of which paid to you" paise={data.paidThisMonthPaise} color={data.paidThisMonthPaise > 0 ? colors.success : undefined} />
            </View>
            <View style={styles.stats}>
              <Stat label="Waiting for approval" paise={data.pendingPaise} color={data.pendingPaise > 0 ? colors.warning : undefined} />
              <Stat label="Still to receive (all months)" paise={data.toReceivePaise} color={data.toReceivePaise > 0 ? colors.warning : undefined} />
            </View>

            {actionError ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
              </View>
            ) : null}

            <Text style={styles.section}>MY CLAIMS</Text>
            {data.items.length === 0 ? (
              <Text style={styles.empty}>No claims yet. Tap New claim to submit your first expense.</Text>
            ) : (
              data.items.map((e) => {
                const m = CATEGORY_META[e.category];
                return (
                  <View key={e.id} style={styles.card}>
                    <View style={styles.top}>
                      <View style={[styles.icon, { backgroundColor: m.bg }]}>
                        <Ionicons name={m.icon} size={18} color={m.fg} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.amount}>{formatInr(e.amountPaise)}</Text>
                        <Text style={styles.sub}>
                          {m.label} · {formatDate(e.date)}
                        </Text>
                      </View>
                      <StatusPill label={e.paidOn ? "Paid" : LABEL[e.stage]} tone={TONE[e.stage]} />
                    </View>
                    <Text style={styles.note}>{e.note}</Text>
                    {e.salaryMonth ? <SalaryTag month={e.salaryMonth} pending={!e.paidOn} /> : null}
                    <ReceiptLink claim={e} />
                    <ApprovalSteps claim={e} checker={e.checkedByName} viewer="claimant" />
                    {e.status === "REJECTED" && e.reviewNote ? <Text style={styles.rejectNote}>Reason: {e.reviewNote}</Text> : null}
                    {e.status === "PENDING" ? (
                      <View style={styles.actions}>
                        {e.editable ? (
                          <Pressable
                            onPress={() => router.push({ pathname: "/expense", params: { id: e.id } })}
                            accessibilityRole="button"
                            accessibilityLabel="Edit this expense claim"
                            style={({ pressed }) => [styles.action, styles.actionEdit, pressed && { opacity: 0.7 }]}
                          >
                            <Ionicons name="create-outline" size={18} color={colors.primary} />
                            <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={() =>
                            confirmAction({
                              title: "Withdraw this claim?",
                              message: "It will be removed and no one will be asked to approve it.",
                              confirmLabel: "Withdraw",
                              destructive: true,
                              onConfirm: () => {
                                setActionError(null);
                                cancel.mutate(e.id, { onError: (err) => setActionError(err.message) });
                              },
                            })
                          }
                          accessibilityRole="button"
                          accessibilityLabel="Withdraw this expense claim"
                          style={({ pressed }) => [styles.action, styles.actionWithdraw, pressed && { opacity: 0.7 }]}
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.danger} />
                          <Text style={[styles.actionText, { color: colors.danger }]}>Withdraw</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  add: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill },
  addText: { color: colors.white, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  stats: { flexDirection: "row", gap: 10, marginBottom: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statValue: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  statLabel: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 16, marginBottom: 8 },
  empty: { fontSize: font.size.sm, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 8 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  amount: { fontSize: font.size.md, fontWeight: font.weight.bold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  note: { fontSize: font.size.sm, color: colors.text, marginTop: 8 },
  rejectNote: { fontSize: font.size.sm, color: colors.danger, marginTop: 4 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  action: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, borderRadius: radius.md, borderWidth: 1 },
  actionEdit: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  actionWithdraw: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft },
  actionText: { fontSize: font.size.sm, fontWeight: font.weight.semibold },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginTop: 6 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
