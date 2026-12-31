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
import { formatDate, monthLabel, shiftMonth, todayIso } from "../../lib/date";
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
      const notFound = e instanceof Error && /no payslip/i.test(e.message);
      setPdfError(notFound ? `There is no payslip for ${monthLabel(month)} yet. It appears once your salary for that month is paid.` : e instanceof Error ? e.message : "Could not create the payslip.");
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
              <View style={styles.hero} accessible accessibilityLabel={`Earned so far this month, net ${formatInr(est.netPaise)}`}>
                <Text style={styles.heroLabel}>{monthLabel(est.month)} so far</Text>
                <Text style={styles.heroValue}>{formatInr(est.netPaise)}</Text>
                <Text style={styles.heroNote}>
                  {est.payslipStatus === "PAID"
                    ? "Paid. Your payslip is below."
                    : est.payType === "DAILY"
                      ? `Estimated net after advance: ${paidDays(est)} worked so far.`
                      : `Estimated net after advance. Based on ${est.daysPaid} paid day${est.daysPaid === 1 ? "" : "s"} marked so far.`}
                </Text>
                <View style={styles.heroRow}>
                  <View style={styles.heroCell}>
                    <Text style={styles.heroSmall}>{formatInr(est.grossPaise)}</Text>
                    <Text style={styles.heroSmallLabel}>Gross so far</Text>
                  </View>
                  <View style={styles.heroCell}>
                    <Text style={styles.heroSmall}>{formatInr(est.advanceDeductedPaise)}</Text>
                    <Text style={styles.heroSmallLabel}>Advance deducted</Text>
                  </View>
                </View>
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

            <Text style={styles.section}>DOWNLOAD A PAYSLIP</Text>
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
                        Net {formatInr(p.netPaise + p.expensesAddedPaise)}{p.expensesAddedPaise > 0 ? ` (incl. ${formatInr(p.expensesAddedPaise)} expenses)` : ""} · Paid {formatDate(p.paidAt.slice(0, 10))}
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
  heroRow: { flexDirection: "row", marginTop: 14, gap: 10 },
  heroCell: { flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: radius.md, padding: 10 },
  heroSmall: { color: colors.white, fontWeight: font.weight.bold, fontSize: font.size.md },
  heroSmallLabel: { color: "#C9DBF5", fontSize: font.size.xs, marginTop: 2 },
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
