import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { usePayrollReport } from "../../../api/payroll";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { MonthYearField } from "../../../components/MonthYearField";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { StatusPill } from "../../../components/StatusPill";
import { paidDays } from "../../../features/payroll/payText";
import { reportHtml, sharePdf } from "../../../features/payroll/pdf";
import { monthLabel, shiftMonth, todayIso } from "../../../lib/date";
import { formatInr } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function SalaryReport() {
  const thisMonth = todayIso().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const { data, isLoading, error, refetch, isFetching } = usePayrollReport(month);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function exportPdf() {
    if (!data) return;
    setExportError(null);
    setExporting(true);
    try {
      await sharePdf(reportHtml(data), `Salary report ${monthLabel(data.month)}`);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Could not create the PDF.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Salary report"
        right={
          <Pressable
            onPress={exportPdf}
            disabled={!data || exporting}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Export PDF"
            style={{ opacity: !data || exporting ? 0.4 : 1 }}
          >
            <Ionicons name="share-outline" size={22} color={colors.text} />
          </Pressable>
        }
      />
      <View style={styles.monthBar}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month" style={styles.arrow}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <MonthYearField value={month} onChange={setMonth} maxMonth={thisMonth}>
          {(open) => (
            <Pressable onPress={open} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${monthLabel(month)}. Tap to pick another month or year`} style={styles.monthPick}>
              <Text style={styles.monthText} accessibilityLiveRegion="polite">
                {monthLabel(month)}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.muted} />
            </Pressable>
          )}
        </MonthYearField>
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

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load the report</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
          </View>
        ) : data ? (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>{data.totals.pendingCount > 0 ? "Net still to pay" : "Net salary"}</Text>
              <Text style={styles.heroValue}>{formatInr(data.totals.pendingCount > 0 ? data.totals.netPendingPaise : data.totals.netPaise)}</Text>
              <View style={styles.heroRow}>
                <View style={styles.heroCell}>
                  <Text style={styles.heroSmall}>{formatInr(data.totals.grossPaise)}</Text>
                  <Text style={styles.heroSmallLabel}>Gross</Text>
                </View>
                <View style={styles.heroCell}>
                  <Text style={styles.heroSmall}>{formatInr(data.totals.advanceDeductedPaise)}</Text>
                  <Text style={styles.heroSmallLabel}>Advance deducted</Text>
                </View>
                <View style={styles.heroCell}>
                  <Text style={styles.heroSmall}>
                    {data.totals.paidCount}/{data.items.length}
                  </Text>
                  <Text style={styles.heroSmallLabel}>Paid</Text>
                </View>
              </View>
            </View>

            {!data.ended ? (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  This month is still running, so these figures are estimates from the days marked so far. A month can be marked as paid on its last day or after.
                </Text>
              </View>
            ) : null}
            {exportError ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{exportError}</Text>
              </View>
            ) : null}

            {data.items.length === 0 ? (
              <Text style={styles.empty}>Nobody was employed in this month.</Text>
            ) : (
              <View style={styles.card}>
                {data.items.map((r, i) => (
                  <Pressable
                    key={r.userId}
                    onPress={() => router.push(`/more/pay?userId=${r.userId}&month=${r.month}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`${r.name}, net ${formatInr(r.netPaise)}, ${r.payslipStatus === "PAID" ? "paid" : "pending"}`}
                    style={[styles.person, i > 0 && styles.personBorder]}
                  >
                    <Avatar name={r.name} size={38} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.name}>{r.name}</Text>
                      <Text style={styles.sub}>
                        {paidDays(r)} · Gross {formatInr(r.grossPaise)}
                        {r.advanceDeductedPaise > 0 ? ` · Advance −${formatInr(r.advanceDeductedPaise)}` : ""}
                      </Text>
                      {r.payslipStatus === "PENDING" && r.unmarkedCount > 0 ? (
                        <Text style={styles.warn}>
                          {r.unmarkedCount} day{r.unmarkedCount === 1 ? "" : "s"} not marked
                        </Text>
                      ) : null}
                    </View>
                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      <Text style={styles.net}>{formatInr(r.netPaise)}</Text>
                      <StatusPill label={r.payslipStatus === "PAID" ? "Paid" : "Pending"} tone={r.payslipStatus === "PAID" ? "success" : "warning"} />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, height: 52, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  monthPick: { flexDirection: "row", alignItems: "center", gap: 6 },
  monthText: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, marginBottom: 14 },
  heroLabel: { color: "#C9DBF5", fontSize: font.size.sm },
  heroValue: { color: colors.white, fontSize: 32, fontWeight: font.weight.bold, marginTop: 2 },
  heroRow: { flexDirection: "row", marginTop: 16, gap: 8 },
  heroCell: { flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: radius.md, padding: 10 },
  heroSmall: { color: colors.white, fontWeight: font.weight.bold, fontSize: font.size.sm },
  heroSmallLabel: { color: "#C9DBF5", fontSize: font.size.xs, marginTop: 2 },
  notice: { backgroundColor: colors.warningSoft, padding: 12, borderRadius: radius.md, marginBottom: 14 },
  noticeText: { color: colors.warning, fontSize: font.size.sm },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 14 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  person: { flexDirection: "row", alignItems: "center", paddingVertical: 12, minHeight: 64 },
  personBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  warn: { fontSize: font.size.xs, color: colors.warning, fontWeight: font.weight.semibold, marginTop: 2 },
  net: { fontSize: font.size.md, fontWeight: font.weight.bold, color: colors.text },
  empty: { fontSize: font.size.sm, color: colors.muted },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
