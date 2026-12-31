import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useDecideExpense, useExpenseOverview, useUnpayExpense } from "../../../api/expenses";
import type { AdminExpense, ReviewedExpense } from "../../../api/types";
import { Button } from "../../../components/Button";
import { SalaryTag } from "../../../components/SalaryTag";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { DailyLimitModal } from "../../../features/expenses/DailyLimitModal";
import { ApprovalSteps } from "../../../features/expenses/ApprovalSteps";
import { CATEGORY_META } from "../../../features/expenses/categories";
import { ClaimCard, DecisionButtons } from "../../../features/expenses/ClaimCard";
import { FilterBar, rangeLabel, type DateRange, type PersonFilter } from "../../../features/expenses/Filters";
import { PayBar, ToPayList, usePaySelection } from "../../../features/expenses/ToPay";
import { confirmAction } from "../../../lib/confirm";
import { formatDate, monthLabel, shiftMonth, todayIso } from "../../../lib/date";
import { formatInr } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function Expenses() {
  const thisMonth = todayIso().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [person, setPerson] = useState<PersonFilter | null>(null);
  const [range, setRange] = useState<DateRange | null>(null);
  const { data, isLoading, error, refetch, isFetching } = useExpenseOverview({ month, userId: person?.id, from: range?.from, to: range?.to });
  const period = range ? rangeLabel(range) : monthLabel(month);
  const decide = useDecideExpense();
  const [actionError, setActionError] = useState<string | null>(null);
  const [limitOpen, setLimitOpen] = useState(false);
  const unpay = useUnpayExpense();
  const pay = usePaySelection(data?.toPay ?? [], setActionError);

  function undoPayment(e: ReviewedExpense) {
    confirmAction({
      title: "Undo this payment?",
      message: `${formatInr(e.amountPaise)} to ${e.name} goes back to the To pay list.`,
      confirmLabel: "Undo",
      destructive: true,
      onConfirm: () => {
        setActionError(null);
        unpay.mutate(e.id, { onError: (err) => setActionError(err.message) });
      },
    });
  }

  function approve(e: AdminExpense) {
    confirmAction({
      title: "Approve this claim?",
      message: `${formatInr(e.amountPaise)} for ${CATEGORY_META[e.category].label.toLowerCase()} from ${e.name}. It then moves to the To pay list.`,
      confirmLabel: "Approve",
      onConfirm: () => {
        setActionError(null);
        decide.mutate({ id: e.id, decision: "APPROVED" }, { onError: (err) => setActionError(err.message) });
      },
    });
  }

  function reject(e: AdminExpense, note: string | null) {
    setActionError(null);
    decide.mutate({ id: e.id, decision: "REJECTED", note }, { onError: (err) => setActionError(err.message) });
  }

  // Approved claims still owed are in To pay, so they are not listed a second time.
  const closed = data?.decided.filter((e) => e.status === "REJECTED" || e.paidOn) ?? [];
  const maxCat = Math.max(1, ...(data?.byCategory.map((c) => c.approvedPaise) ?? [0]));

  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Expenses"
        right={
          <Pressable onPress={() => setLimitOpen(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Daily claim limit">
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </Pressable>
        }
      />
      <DailyLimitModal visible={limitOpen} onClose={() => setLimitOpen(false)} />
      {range ? (
        <View style={styles.monthBar}>
          <Text style={[styles.monthText, { flex: 1, textAlign: "center" }]} accessibilityLiveRegion="polite">
            {period}
          </Text>
        </View>
      ) : (
      <View style={styles.monthBar}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.arrow}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.monthText} accessibilityLiveRegion="polite">
          {monthLabel(month)}
        </Text>
        <Pressable
          onPress={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= thisMonth}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: month >= thisMonth }}
          style={[styles.arrow, month >= thisMonth && { opacity: 0.3 }]}
        >
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </Pressable>
      </View>
      )}
      <FilterBar person={person} onPerson={setPerson} range={range} onRange={setRange} />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load expenses</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
          </View>
        ) : data ? (
          <>
            <View style={styles.hero} accessible accessibilityLabel={`Approved ${range ? period : `in ${period}`}: ${formatInr(data.totals.approvedPaise)}`}>
              <Text style={styles.heroLabel}>
                {person ? `${person.name}: approved` : "Approved"} {range ? period : `in ${period}`}
              </Text>
              <Text style={styles.heroValue}>{formatInr(data.totals.approvedPaise)}</Text>
              <Text style={styles.heroSub}>
                Paid {formatInr(data.totals.paidPaise)} · Still to pay {formatInr(data.toPayPaise)}
              </Text>
            </View>

            <Text style={styles.section}>BY CATEGORY</Text>
            <View style={styles.card}>
              {data.byCategory.map((c, i) => {
                const m = CATEGORY_META[c.category];
                return (
                  <View key={c.category} style={[styles.catRow, i > 0 && styles.border]} accessible accessibilityLabel={`${m.label}: ${formatInr(c.approvedPaise)}, ${c.count} claims`}>
                    <View style={[styles.icon, { backgroundColor: m.bg }]}>
                      <Ionicons name={m.icon} size={16} color={m.fg} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.catHead}>
                        <Text style={styles.catName}>{m.label}</Text>
                        <Text style={styles.catAmount}>{formatInr(c.approvedPaise)}</Text>
                      </View>
                      <View style={styles.track}>
                        <View style={[styles.fill, { width: `${Math.round((c.approvedPaise / maxCat) * 100)}%`, backgroundColor: m.fg }]} />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {actionError ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
              </View>
            ) : null}

            <Text style={styles.section}>WAITING FOR APPROVAL{data.pendingCount > 0 ? ` (${data.pendingCount})` : ""}</Text>
            {data.pending.length === 0 ? (
              <Text style={styles.empty}>Nothing waiting. A claim appears here when it reaches you.</Text>
            ) : (
              data.pending.map((e) => (
                <ClaimCard key={e.id} claim={e}>
                  {e.checkedByName ? <ApprovalSteps claim={e} checker={e.checkedByName} viewer="admin" /> : null}
                  <DecisionButtons claim={e} busy={decide.isPending} onApprove={() => approve(e)} onReject={(note) => reject(e, note)} />
                </ClaimCard>
              ))
            )}

            <ToPayList claims={data.toPay} totalPaise={data.toPayPaise} selection={pay} />

            <Text style={styles.section}>{`PAID OR REJECTED ${range ? "" : "IN "}${period.toUpperCase()}`}</Text>
            {closed.length === 0 ? (
              <Text style={styles.empty}>Nothing paid or rejected for this month.</Text>
            ) : (
              closed.map((e) => (
                <ClaimCard key={e.id} claim={e} showStatus>
                  {e.checkedByName ? <ApprovalSteps claim={e} checker={e.checkedByName} viewer="admin" /> : null}
                  {e.status === "REJECTED" && e.reviewNote ? <Text style={styles.rejectNote}>Reason: {e.reviewNote}</Text> : null}
                  {e.paidOn ? (
                    <>
                      <View style={styles.paidRow}>
                        <Text style={styles.paid}>✓ Paid on {formatDate(e.paidOn)}</Text>
                        {e.salaryMonth ? null : (
                          <Pressable onPress={() => undoPayment(e)} hitSlop={10} disabled={unpay.isPending} accessibilityRole="button" accessibilityLabel={`Undo payment to ${e.name}`}>
                            <Text style={styles.undo}>Undo</Text>
                          </Pressable>
                        )}
                      </View>
                      {e.salaryMonth ? <SalaryTag month={e.salaryMonth} /> : null}
                    </>
                  ) : null}
                </ClaimCard>
              ))
            )}
          </>
        ) : null}
      </ScrollView>
      <PayBar selection={pay} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, height: 52, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  monthText: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, marginBottom: 6 },
  heroLabel: { color: "#C9DBF5", fontSize: font.size.sm },
  heroSub: { color: "#C9DBF5", fontSize: font.size.sm, marginTop: 6 },
  heroValue: { color: colors.white, fontSize: 32, fontWeight: font.weight.bold, marginTop: 2 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 20, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  catRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  catHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  catName: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  catAmount: { fontSize: font.size.sm, color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: "#E3E8F0", overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  paidRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  paid: { fontSize: font.size.sm, color: colors.success, fontWeight: font.weight.semibold },
  undo: { fontSize: font.size.sm, color: colors.danger, fontWeight: font.weight.semibold },
  rejectNote: { fontSize: font.size.sm, color: colors.danger, marginTop: 4 },
  empty: { fontSize: font.size.sm, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginTop: 14 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
