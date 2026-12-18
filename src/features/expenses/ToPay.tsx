import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { usePayExpenses } from "../../api/expenses";
import type { ReviewedExpense } from "../../api/types";
import { confirmAction } from "../../lib/confirm";
import { formatInr } from "../../lib/format";
import { colors, font, radius } from "../../theme/theme";
import { ClaimCard } from "./ClaimCard";

// Which approved claims are ticked, and paying them.
export function usePaySelection(claims: ReviewedExpense[], onError: (message: string | null) => void) {
  const pay = usePayExpenses();
  const [ticked, setTicked] = useState<string[]>([]);
  // Worked out from the current list, so a claim that has since been paid elsewhere drops out of the selection.
  const chosen = claims.filter((c) => ticked.includes(c.id));

  function payClaims(list: ReviewedExpense[]) {
    const total = list.reduce((sum, c) => sum + c.amountPaise, 0);
    // One line per person, so the admin can see how much to hand to whom.
    const perPerson = new Map<string, { name: string; paise: number }>();
    for (const c of list) perPerson.set(c.userId, { name: c.name, paise: (perPerson.get(c.userId)?.paise ?? 0) + c.amountPaise });

    confirmAction({
      title: `Mark ${formatInr(total)} as paid?`,
      message: `${[...perPerson.values()].map((p) => `${p.name}: ${formatInr(p.paise)}`).join("\n")}\n\nPay them yourself; the app only records it.`,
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
    busy: pay.isPending,
    isTicked: (id: string) => ticked.includes(id),
    toggle: (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])),
    setAll: (on: boolean) => setTicked(on ? claims.map((c) => c.id) : []),
    payClaims,
  };
}

type Selection = ReturnType<typeof usePaySelection>;

export function ToPayList({ claims, totalPaise, selection }: { claims: ReviewedExpense[]; totalPaise: number; selection: Selection }) {
  const all = claims.length > 0 && selection.chosen.length === claims.length;
  return (
    <>
      <View style={styles.head}>
        <Text style={styles.section}>
          TO PAY{claims.length > 0 ? ` · ${formatInr(totalPaise)}` : ""}
        </Text>
        {claims.length > 1 ? (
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
              <View style={styles.row}>
                <Pressable
                  onPress={() => selection.toggle(e.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Select claim of ${formatInr(e.amountPaise)} from ${e.name}`}
                  style={styles.select}
                >
                  <Ionicons name={on ? "checkbox" : "square-outline"} size={24} color={on ? colors.primary : colors.muted} />
                  <Text style={styles.selectText}>{on ? "Selected" : "Select"}</Text>
                </Pressable>
                <Pressable
                  onPress={() => selection.payClaims([e])}
                  disabled={selection.busy}
                  accessibilityRole="button"
                  accessibilityLabel={`Pay claim of ${formatInr(e.amountPaise)} to ${e.name}`}
                  style={styles.pay}
                >
                  <Text style={styles.payText}>Pay</Text>
                </Pressable>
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
      <View style={{ flex: 1 }}>
        <Text style={styles.barTotal}>{formatInr(total)}</Text>
        <Text style={styles.barCount}>
          {chosen.length} claim{chosen.length === 1 ? "" : "s"} selected
        </Text>
      </View>
      <Pressable onPress={() => selection.payClaims(chosen)} disabled={busy} accessibilityRole="button" style={[styles.pay, styles.barPay, busy && { opacity: 0.5 }]}>
        <Text style={styles.payText}>Pay selected</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 20, marginBottom: 8 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6 },
  link: { fontSize: font.size.sm, color: colors.primary, fontWeight: font.weight.semibold },
  empty: { fontSize: font.size.sm, color: colors.muted },
  checked: { fontSize: font.size.xs, color: colors.muted, marginTop: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  select: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingRight: 12 },
  selectText: { fontSize: font.size.sm, color: colors.text },
  pay: { minHeight: 44, minWidth: 110, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  payText: { color: colors.white, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  bar: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16, paddingVertical: 10 },
  barTotal: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  barCount: { fontSize: font.size.xs, color: colors.muted },
  barPay: { minWidth: 140 },
});
