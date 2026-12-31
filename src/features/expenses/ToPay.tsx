import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAddExpensesToSalary, usePayExpenses, useRemoveExpenseFromSalary } from "../../api/expenses";
import type { ReviewedExpense } from "../../api/types";
import { SalaryTag } from "../../components/SalaryTag";
import { confirmAction } from "../../lib/confirm";
import { formatInr } from "../../lib/format";
import { colors, font, radius } from "../../theme/theme";
import { ClaimCard } from "./ClaimCard";

// Which approved claims are ticked, and paying them.
export function usePaySelection(claims: ReviewedExpense[], onError: (message: string | null) => void) {
  const pay = usePayExpenses();
  const addToSalary = useAddExpensesToSalary();
  const remove = useRemoveExpenseFromSalary();
  const [ticked, setTicked] = useState<string[]>([]);
  // Claims already lined up for a salary are not picked again. Worked out from the current list, so a claim that has since been paid elsewhere drops out of the selection.
  const open = claims.filter((c) => !c.salaryMonth);
  const chosen = open.filter((c) => ticked.includes(c.id));

  function addClaims(list: ReviewedExpense[]) {
    const total = list.reduce((sum, c) => sum + c.amountPaise, 0);
    const people = new Set(list.map((c) => c.userId)).size;
    confirmAction({
      title: `Add ${formatInr(total)} to salary?`,
      message: `${people === 1 ? list[0]!.name : `${people} people`} will get this together with the salary. It shows as paid once the salary is marked as paid.`,
      confirmLabel: "Add to salary",
      onConfirm: () => {
        onError(null);
        addToSalary.mutate(
          list.map((c) => c.id),
          { onSuccess: () => setTicked([]), onError: (err) => onError(err.message) },
        );
      },
    });
  }

  function takeOff(c: ReviewedExpense) {
    onError(null);
    remove.mutate(c.id, { onError: (err) => onError(err.message) });
  }

  function payClaims(list: ReviewedExpense[]) {
    const total = list.reduce((sum, c) => sum + c.amountPaise, 0);
    // One line per person, so the admin can see how much to hand to whom.
    const perPerson = new Map<string, { name: string; paise: number }>();
    for (const c of list) perPerson.set(c.userId, { name: c.name, paise: (perPerson.get(c.userId)?.paise ?? 0) + c.amountPaise });

    confirmAction({
      title: `Mark ${formatInr(total)} as paid directly?`,
      message: `${[...perPerson.values()].map((p) => `${p.name}: ${formatInr(p.paise)}`).join("\n")}\n\nUse this only if you paid them separately (cash or transfer). To pay with salary, use Add to salary.`,
      confirmLabel: "Mark paid",
      onConfirm: () => {
        onError(null);
        pay.mutate(
          list.map((c) => c.id),
          { onSuccess: () => setTicked([]), onError: (err) => onError(err.message) },
        );
      },
    });
  }

  return {
    chosen,
    busy: pay.isPending || addToSalary.isPending || remove.isPending,
    isTicked: (id: string) => ticked.includes(id),
    toggle: (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])),
    setAll: (on: boolean) => setTicked(on ? open.map((c) => c.id) : []),
    open,
    payClaims,
    addClaims,
    takeOff,
  };
}

type Selection = ReturnType<typeof usePaySelection>;

export function ToPayList({ claims, totalPaise, selection }: { claims: ReviewedExpense[]; totalPaise: number; selection: Selection }) {
  const all = selection.open.length > 0 && selection.chosen.length === selection.open.length;
  return (
    <>
      <View style={styles.head}>
        <Text style={styles.section}>
          TO PAY{claims.length > 0 ? ` · ${formatInr(totalPaise)}` : ""}
        </Text>
        {selection.open.length > 1 ? (
          <Pressable onPress={() => selection.setAll(!all)} hitSlop={10} accessibilityRole="button">
            <Text style={styles.link}>{all ? "Clear selection" : "Select all"}</Text>
          </Pressable>
        ) : null}
      </View>

      {claims.length === 0 ? (
        <Text style={styles.empty}>Nothing to pay. Approved claims appear here.</Text>
      ) : (
        claims.map((e) => {
          const on = selection.isTicked(e.id);
          return (
            <ClaimCard key={e.id} claim={e}>
              {e.checkedByName ? <Text style={styles.checked}>Approved first by {e.checkedByName}</Text> : null}
              <View style={styles.footer}>
                {e.salaryMonth ? (
                  <>
                    <SalaryTag month={e.salaryMonth} pending />
                    <View style={styles.pendingRow}>
                      <Text style={styles.hint}>Pays when the salary is marked paid</Text>
                      <Pressable onPress={() => selection.takeOff(e)} disabled={selection.busy} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Take claim from ${e.name} off the salary`}>
                        <Text style={styles.link}>Take off salary</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <>
                    <Pressable
                      onPress={() => selection.toggle(e.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`Select claim of ${formatInr(e.amountPaise)} from ${e.name}`}
                      style={styles.select}
                    >
                      <Ionicons name={on ? "checkbox" : "square-outline"} size={24} color={on ? colors.primary : colors.muted} />
                      <Text style={styles.selectText}>{on ? "Selected" : "Select to pay several together"}</Text>
                    </Pressable>
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => selection.payClaims([e])}
                        disabled={selection.busy}
                        accessibilityRole="button"
                        accessibilityLabel={`Mark claim from ${e.name} as paid directly`}
                        style={[styles.btn, styles.btnOutline]}
                      >
                        <Text style={styles.btnOutlineText}>Paid directly</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => selection.addClaims([e])}
                        disabled={selection.busy}
                        accessibilityRole="button"
                        accessibilityLabel={`Add claim of ${formatInr(e.amountPaise)} from ${e.name} to salary`}
                        style={[styles.btn, styles.btnPrimary]}
                      >
                        <Text style={styles.payText}>Add to salary</Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            </ClaimCard>
          );
        })
      )}
    </>
  );
}

// Stays at the bottom of the screen while anything is ticked.
export function PayBar({ selection }: { selection: Selection }) {
  const { chosen, busy } = selection;
  if (chosen.length === 0) return null;
  const total = chosen.reduce((sum, c) => sum + c.amountPaise, 0);
  return (
    <View style={styles.bar}>
      <View style={styles.barHead}>
        <Text style={styles.barTotal}>{formatInr(total)}</Text>
        <Text style={styles.barCount}>
          {chosen.length} claim{chosen.length === 1 ? "" : "s"} selected
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={() => selection.payClaims(chosen)} disabled={busy} accessibilityRole="button" style={[styles.btn, styles.btnOutline, busy && { opacity: 0.5 }]}>
          <Text style={styles.btnOutlineText}>Paid directly</Text>
        </Pressable>
        <Pressable onPress={() => selection.addClaims(chosen)} disabled={busy} accessibilityRole="button" style={[styles.btn, styles.btnPrimary, busy && { opacity: 0.5 }]}>
          <Text style={styles.payText}>Add to salary</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 20, marginBottom: 8 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6 },
  link: { fontSize: font.size.sm, color: colors.primary, fontWeight: font.weight.semibold },
  empty: { fontSize: font.size.sm, color: colors.muted },
  checked: { fontSize: font.size.xs, color: colors.muted, marginTop: 6 },
  footer: { marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  pendingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6, minHeight: 36 },
  hint: { flex: 1, fontSize: font.size.xs, color: colors.muted, paddingRight: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 6 },
  btn: { flex: 1, minHeight: 46, paddingHorizontal: 12, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.card },
  btnOutlineText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  select: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, alignSelf: "flex-start" },
  selectText: { fontSize: font.size.sm, color: colors.text },
  payText: { color: colors.white, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  bar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  barHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  barTotal: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  barCount: { fontSize: font.size.xs, color: colors.muted },
});
