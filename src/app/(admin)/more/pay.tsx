import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { fetchExpenseStatement } from "../../../api/expenses";
import { usePayMonth, usePayrollRow, useUndoPayment } from "../../../api/payroll";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { SlipChoiceModal, type SlipKind } from "../../../components/SlipChoiceModal";
import { StatusPill } from "../../../components/StatusPill";
import { TextField } from "../../../components/TextField";
import { paidDays } from "../../../features/payroll/payText";
import { combinedHtml, expenseSlipHtml, payslipHtml, sharePdf } from "../../../features/payroll/pdf";
import { confirmAction } from "../../../lib/confirm";
import { formatDateTime, monthLabel } from "../../../lib/date";
import { formatInr, paiseToRupeesInput, rupeesInputToPaise } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function PayScreen() {
  const { userId, month } = useLocalSearchParams<{ userId: string; month: string }>();
  const { data, isLoading, error, refetch } = usePayrollRow(month, userId);
  const pay = usePayMonth(month, userId);
  const undo = useUndoPayment(month, userId);

  const [deductInput, setDeductInput] = useState<string | null>(null); // null until the admin edits it
  const [deductError, setDeductError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyPdf, setBusyPdf] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [includeExpenses, setIncludeExpenses] = useState(true);

  const title = month ? monthLabel(month) : "Salary";

  if (isLoading) {
    return (
      <View style={styles.page}>
        <ScreenHeader title={title} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }
  if (!data) {
    return (
      <View style={styles.page}>
        <ScreenHeader title={title} />
        <View style={{ padding: 32, alignItems: "center" }}>
          <Text style={styles.muted}>{error?.message ?? "Not found."}</Text>
          <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
        </View>
      </View>
    );
  }

  const { row, ended, companyName, companyAddress } = data;
  const paid = row.payslipStatus === "PAID";
  // For an unpaid month the server's figure is the most that may be deducted: what they owe, or the whole salary if less.
  const maxDeduct = row.advanceDeductedPaise;
  const inputText = deductInput ?? paiseToRupeesInput(maxDeduct);
  const parsed = rupeesInputToPaise(inputText === "" ? "0" : inputText);
  const deduct = paid ? row.advanceDeductedPaise : parsed ?? 0;
  const net = row.grossPaise - deduct;
  // Approved expense claims that go out with this salary (already inside the payslip once it is paid).
  const expenses = paid ? row.expensesPaise : includeExpenses ? row.expensesPaise : 0;
  const total = net + expenses;
  const blocked = !ended ? "This month is not over yet. You can pay it on its last day or later." : row.grossPaise === 0 ? "There are no paid days this month, so there is nothing to pay." : null;

  function submit() {
    setActionError(null);
    if (parsed === null) return setDeductError("Enter a valid amount");
    if (parsed > maxDeduct) {
      return setDeductError(maxDeduct === 0 ? "There is no advance to deduct" : `Cannot be more than ${formatInr(maxDeduct)} (what they owe, or the salary if less)`);
    }
    setDeductError(null);

    const unmarked = row.unmarkedCount;
    confirmAction({
      title: "Mark as paid?",
      message:
        `Pay ${formatInr(row.grossPaise - parsed + (includeExpenses ? row.expensesPaise : 0))} to ${row.name} for ${title}.` +
        (parsed > 0 ? ` ${formatInr(parsed)} of their advance will be deducted.` : "") +
        (includeExpenses && row.expensesPaise > 0 ? ` This includes ${formatInr(row.expensesPaise)} of expenses added to salary (${row.expenseCount} claim${row.expenseCount === 1 ? "" : "s"}), which will be marked as paid.` : "") +
        (unmarked > 0 ? ` ${unmarked} day${unmarked === 1 ? " is" : "s are"} not marked and will not be paid.` : "") +
        " The app records the payment; you pay the money yourself.",
      confirmLabel: "Mark as paid",
      onConfirm: () => pay.mutate({ advanceDeductedPaise: parsed, acknowledgeUnmarked: unmarked > 0, includeExpenses }, { onError: (e) => setActionError(e.message) }),
    });
  }

  async function download(kind: SlipKind) {
    setChoosing(false);
    setActionError(null);
    setBusyPdf(true);
    try {
      if (kind === "SALARY") {
        await sharePdf(payslipHtml(row, companyName, companyAddress), `Payslip ${row.name} ${title}`);
      } else {
        const doc = await fetchExpenseStatement(month, userId);
        await (kind === "EXPENSE"
          ? sharePdf(expenseSlipHtml(doc), `Expense slip ${row.name} ${title}`)
          : sharePdf(combinedHtml(row, doc), `Salary and expenses ${row.name} ${title}`));
      }
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not create the PDF.");
    } finally {
      setBusyPdf(false);
    }
  }

  const attendance: [string, string][] = [
    ["Present", String(row.presentCount)],
    ["Absent", String(row.absentCount)],
    ["Leave", String(row.leaveCount)],
    ["Not marked", String(row.unmarkedCount)],
  ];

  return (
    <View style={styles.page}>
      <ScreenHeader title={title} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Avatar name={row.name} size={56} />
          <Text style={styles.name}>{row.name}</Text>
          <Text style={styles.muted}>
            {row.designation}
            {row.team ? ` · ${row.team}` : ""}
          </Text>
          <View style={{ marginTop: 8 }}>
            <StatusPill label={paid ? "Paid" : "Pending"} tone={paid ? "success" : "warning"} />
          </View>
          {paid && row.paidAt ? <Text style={[styles.muted, { marginTop: 6 }]}>Paid on {formatDateTime(row.paidAt)}</Text> : null}
        </View>

        {!paid && row.unmarkedCount > 0 ? (
          <View style={styles.warnBox} accessibilityLiveRegion="polite">
            <Text style={styles.warnText}>
              {row.unmarkedCount} day{row.unmarkedCount === 1 ? " is" : "s are"} not marked, and unmarked days are not paid. Mark attendance first if they worked.
            </Text>
          </View>
        ) : null}

        <Text style={styles.section}>ATTENDANCE</Text>
        <View style={styles.card}>
          {attendance.map(([k, v], i) => (
            <View key={k} style={[styles.row, i > 0 && styles.rowBorder]}>
              <Text style={styles.key}>{k}</Text>
              <Text style={styles.value}>{v}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>SALARY</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.key}>{row.payType === "DAILY" ? "Wage per day" : "Monthly salary"}</Text>
            <Text style={styles.value}>{formatInr(row.payType === "DAILY" ? row.dailyWagePaise : row.monthlySalaryPaise)}</Text>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.key}>Gross ({paidDays(row)})</Text>
            <Text style={styles.value}>{formatInr(row.grossPaise)}</Text>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.key}>{paid ? "Advance deducted" : "Advance owed now"}</Text>
            <Text style={styles.value}>{formatInr(paid ? row.advanceDeductedPaise : row.advanceDuePaise)}</Text>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={[styles.key, styles.netKey]}>Net pay</Text>
            <Text style={[styles.value, styles.netValue]} accessibilityLabel={`Net pay ${formatInr(net)}`}>
              {formatInr(net)}
            </Text>
          </View>
          {row.expensesPaise > 0 ? (
            <>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.key}>
                  Expenses added to salary ({row.expenseCount})
                </Text>
                <Text style={styles.value}>{paid || includeExpenses ? `+ ${formatInr(row.expensesPaise)}` : "Not added"}</Text>
              </View>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={[styles.key, styles.netKey]}>Total to pay</Text>
                <Text style={[styles.value, styles.netValue]} accessibilityLabel={`Total to pay ${formatInr(total)}`}>
                  {formatInr(total)}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {!paid && row.expensesPaise > 0 ? (
          <View style={styles.expenseBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.expenseTitle}>Pay the added expenses with this salary</Text>
              <Text style={[styles.hint, { marginTop: 2 }]}>
                {row.expenseCount} approved claim{row.expenseCount === 1 ? "" : "s"} worth {formatInr(row.expensesPaise)} are still unpaid. They are paid with the salary and tagged &quot;Added to salary&quot;.
              </Text>
            </View>
            <Switch value={includeExpenses} onValueChange={setIncludeExpenses} trackColor={{ true: colors.primary, false: colors.border }} accessibilityLabel="Pay the added expenses with this salary" />
          </View>
        ) : null}

        {!paid ? (
          <>
            <View style={{ height: 16 }} />
            <TextField
              label="Advance to deduct this month"
              prefix="₹"
              value={inputText}
              onChangeText={(v) => {
                setDeductInput(v);
                setDeductError(null);
              }}
              keyboardType="decimal-pad"
              error={deductError}
            />
            <Text style={styles.hint}>
              {maxDeduct > 0 ? `Up to ${formatInr(maxDeduct)}. Anything not deducted stays on their advance balance.` : "They have no advance to deduct."}
            </Text>
          </>
        ) : null}

        {blocked && !paid ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{blocked}</Text>
          </View>
        ) : null}
        {actionError ? (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
          </View>
        ) : null}

        {!paid ? (
          <Button label="Mark as paid" onPress={submit} loading={pay.isPending} disabled={!!blocked} style={{ marginTop: 18 }} />
        ) : (
          <>
            <Button label="Download payslip" onPress={() => setChoosing(true)} loading={busyPdf} style={{ marginTop: 18 }} />
            <Button
              label="Undo payment"
              variant="danger-soft"
              loading={undo.isPending}
              style={{ marginTop: 10 }}
              onPress={() =>
                confirmAction({
                  title: "Undo this payment?",
                  message: `The salary payment and any advance deducted for ${title} will be removed from the ledger, and ${row.name}'s advance balance goes back up. Use this only if you marked it by mistake.`,
                  confirmLabel: "Undo payment",
                  destructive: true,
                  onConfirm: () => {
                    setActionError(null);
                    setDeductInput(null);
                    undo.mutate(undefined, { onError: (e) => setActionError(e.message) });
                  },
                })
              }
            />
          </>
        )}
      </ScrollView>
      <SlipChoiceModal visible={choosing} monthText={title} onClose={() => setChoosing(false)} onChoose={download} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  hero: { alignItems: "center", paddingVertical: 8, marginBottom: 14 },
  name: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginTop: 8 },
  expenseBox: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12, marginTop: 14 },
  expenseTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  muted: { fontSize: font.size.sm, color: colors.muted },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 14, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, gap: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  key: { fontSize: font.size.sm, color: colors.muted, flexShrink: 1 },
  value: { fontSize: font.size.sm, color: colors.text, fontWeight: font.weight.semibold },
  netKey: { color: colors.text, fontWeight: font.weight.semibold, fontSize: font.size.md },
  netValue: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.primary },
  hint: { fontSize: font.size.xs, color: colors.muted, marginTop: -6 },
  warnBox: { backgroundColor: colors.warningSoft, padding: 12, borderRadius: radius.md, marginBottom: 6 },
  warnText: { color: colors.warning, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  notice: { backgroundColor: colors.warningSoft, padding: 12, borderRadius: radius.md, marginTop: 14 },
  noticeText: { color: colors.warning, fontSize: font.size.sm },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginTop: 14 },
});
