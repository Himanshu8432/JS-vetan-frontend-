import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMyLedger } from "../../api/ledger";
import { fetchMyExpenseStatement } from "../../api/expenses";
import { fetchMyPayslip, useMySalary } from "../../api/payroll";
import { Button } from "../../components/Button";
import { MonthYearField } from "../../components/MonthYearField";
import { SlipChoiceModal, type SlipKind } from "../../components/SlipChoiceModal";
import { EntryRow } from "../../features/ledger/EntryRow";
import { paidDays } from "../../features/payroll/payText";
import { combinedHtml, expenseSlipHtml, payslipHtml, sharePdf } from "../../features/payroll/pdf";
import { formatDateTime, monthLabel, shiftMonth, todayIso } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { colors, font, radius } from "../../theme/theme";

export default function MySalary() {
  const salary = useMySalary();
  const ledger = useMyLedger();
  const [busyMonth, setBusyMonth] = useState<string | null>(null);
  const [choosingMonth, setChoosingMonth] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pickedMonth, setPickedMonth] = useState<string | null>(null);

  const loading = salary.isLoading || ledger.isLoading;
  const failed = (salary.error && !salary.data) || (ledger.error && !ledger.data);
  const refreshing = (salary.isFetching || ledger.isFetching) && !loading;

  async function download(month: string, kind: SlipKind) {
    setChoosingMonth(null);
    setPdfError(null);
    setBusyMonth(month);
    try {
      if (kind === "EXPENSE") {
        await sharePdf(expenseSlipHtml(await fetchMyExpenseStatement(month)), `Expense slip ${monthLabel(month)}`);
      } else {
        const doc = await fetchMyPayslip(month);
        if (kind === "SALARY") await sharePdf(payslipHtml(doc.row, doc.companyName, doc.companyAddress), `Payslip ${monthLabel(month)}`);
        else await sharePdf(combinedHtml(doc.row, await fetchMyExpenseStatement(month)), `Salary and expenses ${monthLabel(month)}`);
      }
    } catch (e) {
      setPdfError(e instanceof Error ? e.message : "Could not create the payslip.");
    } finally {
      setBusyMonth(null);
    }
  }

  const est = salary.data?.estimate ?? null;
  // Starts on the latest paid month, otherwise last month.
  const chosenMonth = pickedMonth ?? salary.data?.payslips[0]?.month ?? shiftMonth(todayIso().slice(0, 7), -1);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void salary.refetch();
              void ledger.refetch();
            }}
          />
        }
      >
        <Text style={styles.title}>My Salary</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : failed ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load your salary</Text>
            <Text style={styles.messageBody}>{(salary.error ?? ledger.error)?.message}</Text>
            <Button
              label="Try again"
              onPress={() => {
                void salary.refetch();
                void ledger.refetch();
              }}
              variant="outline"
              style={{ marginTop: 12 }}
            />
          </View>
        ) : (
          <>
            {est ? (
              <View style={styles.hero} accessible accessibilityLabel={`Total to receive so far this month ${formatInr(est.totalPayablePaise)}: salary after advance ${formatInr(est.netPaise)} plus expenses ${formatInr(est.expensesPaise)}`}>
                <View style={styles.heroTop}>
                  <Text style={styles.heroLabel}>{est.payslipStatus === "PAID" ? "You received" : "You will receive"}</Text>
                  <View style={styles.heroPill}>
                    <Text style={styles.heroPillText}>{monthLabel(est.month)}</Text>
                  </View>
                </View>
                <Text style={styles.heroValue}>{formatInr(est.totalPayablePaise)}</Text>
                <Text style={styles.heroNote}>
                  {est.payslipStatus === "PAID"
                    ? "Paid. Your payslip is below."
                    : est.payType === "DAILY"
                      ? `Estimate so far: ${paidDays(est)} worked.`
                      : `Estimate so far, from ${est.daysPaid} paid day${est.daysPaid === 1 ? "" : "s"} marked. It updates as attendance is marked.`}
                </Text>
                <View style={styles.sheet}>
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Salary earned</Text>
                    <Text style={styles.lineValue}>{formatInr(est.grossPaise)}</Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Advance deducted</Text>
                    <Text style={styles.lineValue}>{est.advanceDeductedPaise > 0 ? "− " : ""}{formatInr(est.advanceDeductedPaise)}</Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>{est.expenseCount > 0 ? `Expenses added to salary (${est.expenseCount})` : "Expenses added to salary"}</Text>
                    <Text style={styles.lineValue}>{est.expensesPaise > 0 ? "+ " : ""}{formatInr(est.expensesPaise)}</Text>
                  </View>
                  <View style={[styles.line, styles.lineTotal]}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{formatInr(est.totalPayablePaise)}</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setChoosingMonth(est.month)}
                  disabled={busyMonth !== null}
                  accessibilityRole="button"
                  accessibilityLabel={`View or download the ${monthLabel(est.month)} report`}
                  style={[styles.heroBtn, busyMonth !== null && { opacity: 0.6 }]}
                >
                  <Ionicons name="download-outline" size={18} color={colors.primary} />
                  <Text style={styles.heroBtnText}>{est.payslipStatus === "PAID" ? "Download payslip" : "View or download report so far"}</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.advance} accessible accessibilityLabel={`Advance balance ${formatInr(ledger.data?.advanceDuePaise ?? 0)}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.advanceLabel}>Advance balance</Text>
                <Text style={styles.advanceValue}>{formatInr(ledger.data?.advanceDuePaise ?? 0)}</Text>
                <Text style={styles.advanceNote}>{(ledger.data?.advanceDuePaise ?? 0) > 0 ? "What you still owe the company." : "You do not owe any advance."}</Text>
              </View>
              <Button label="Request advance" onPress={() => router.push("/advance")} variant="outline" style={{ paddingHorizontal: 14 }} />
            </View>

            <Text style={styles.section}>DOWNLOAD A REPORT FOR ANY MONTH</Text>
            <View style={[styles.card, { padding: 14 }]}>
              <MonthYearField label="Month and year" value={chosenMonth} onChange={(m) => { setPdfError(null); setPickedMonth(m); }} />
              <Button label="Download" onPress={() => setChoosingMonth(chosenMonth)} loading={busyMonth === chosenMonth} disabled={busyMonth !== null} style={{ marginTop: 12 }} />
            </View>

            <Text style={styles.section}>PAYSLIPS</Text>
            {pdfError ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{pdfError}</Text>
              </View>
            ) : null}
            {(salary.data?.payslips ?? []).length === 0 ? (
              <Text style={styles.empty}>No payslips yet. They appear here once your salary is paid.</Text>
            ) : (
              <View style={styles.card}>
                {salary.data!.payslips.map((p, i) => (
                  <View key={p.month} style={[styles.slip, i > 0 && styles.border]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.slipTitle}>{monthLabel(p.month)}</Text>
                      <Text style={styles.slipSub}>
                        Net {formatInr(p.netPaise + p.expensesAddedPaise)}{p.expensesAddedPaise > 0 ? ` (incl. ${formatInr(p.expensesAddedPaise)} expenses)` : ""} · Paid {formatDateTime(p.paidAt)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setChoosingMonth(p.month)}
                      disabled={busyMonth !== null}
                      accessibilityRole="button"
                      accessibilityLabel={`Download payslip for ${monthLabel(p.month)}`}
                      style={[styles.dl, busyMonth !== null && { opacity: 0.5 }]}
                    >
                      {busyMonth === p.month ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="download-outline" size={20} color={colors.primary} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.section}>ADVANCES AND PAYMENTS</Text>
            {(ledger.data?.entries ?? []).length === 0 ? (
              <Text style={styles.empty}>Nothing here yet. Advances, repayments and salary payments will show up here.</Text>
            ) : (
              <View style={styles.card}>
                {ledger.data!.entries.map((e, i) => (
                  <View key={e.id} style={i > 0 && styles.border}>
                    <EntryRow entry={e} />
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
      <SlipChoiceModal visible={choosingMonth !== null} monthText={choosingMonth ? monthLabel(choosingMonth) : ""} onClose={() => setChoosingMonth(null)} onChoose={(kind) => choosingMonth && download(choosingMonth, kind)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginBottom: 16 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, marginBottom: 14 },
  heroLabel: { color: "#C9DBF5", fontSize: font.size.sm },
  heroValue: { color: colors.white, fontSize: 32, fontWeight: font.weight.bold, marginTop: 2 },
  heroNote: { color: "#C9DBF5", fontSize: font.size.xs, marginTop: 4 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroPill: { backgroundColor: "rgba(255,255,255,0.18)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  heroPillText: { color: colors.white, fontSize: font.size.xs, fontWeight: font.weight.semibold },
  heroBtn: { marginTop: 12, minHeight: 46, borderRadius: radius.md, backgroundColor: colors.white, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  heroBtnText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  sheet: { marginTop: 14, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 6 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 9 },
  lineLabel: { flex: 1, color: "#C9DBF5", fontSize: font.size.sm },
  lineValue: { color: colors.white, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  lineTotal: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.3)", marginTop: 2 },
  totalLabel: { flex: 1, color: colors.white, fontSize: font.size.md, fontWeight: font.weight.bold },
  totalValue: { color: colors.white, fontSize: font.size.md, fontWeight: font.weight.bold },
  advance: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14 },
  advanceLabel: { fontSize: font.size.xs, color: colors.muted },
  advanceValue: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  advanceNote: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 24, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  slip: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 10, minHeight: 56 },
  slipTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  slipSub: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  dl: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  empty: { fontSize: font.size.sm, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 10 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
