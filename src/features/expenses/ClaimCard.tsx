import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { AdminExpense } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { StatusPill } from "../../components/StatusPill";
import { formatDate } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { colors, font, radius } from "../../theme/theme";
import { CATEGORY_META } from "./categories";
import { ReceiptLink } from "./ReceiptViewer";

// One person's expense claim, as shown to whoever is checking it (the admin or a sub admin).
export function ClaimCard({ claim: e, showStatus, children }: { claim: AdminExpense; showStatus?: boolean; children?: ReactNode }) {
  const m = CATEGORY_META[e.category];
  return (
    <View style={styles.claim}>
      <View style={styles.top}>
        <Avatar name={e.name} size={36} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.name}>{e.name}</Text>
          <Text style={styles.sub}>
            {m.label} · {formatDate(e.date)}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <Text style={styles.amount}>{formatInr(e.amountPaise)}</Text>
          {showStatus && e.status !== "PENDING" ? <StatusPill label={e.status === "REJECTED" ? "Rejected" : e.paidOn ? "Paid" : "Approved"} tone={e.status === "REJECTED" ? "danger" : "success"} /> : null}
        </View>
      </View>
      <Text style={styles.note}>{e.note}</Text>
      <ReceiptLink claim={e} />
      {children}
    </View>
  );
}

// Reject asks for an optional reason first; approve is left to the caller, which confirms it.
export function DecisionButtons({ claim, busy, onApprove, onReject }: { claim: AdminExpense; busy: boolean; onApprove: () => void; onReject: (note: string | null) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  if (!rejecting) {
    return (
      <View style={styles.actions}>
        <Pressable
          onPress={() => setRejecting(true)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Reject claim from ${claim.name}`}
          style={[styles.btn, { backgroundColor: colors.dangerSoft }]}
        >
          <Text style={[styles.btnText, { color: colors.danger }]}>Reject</Text>
        </Pressable>
        <Pressable
          onPress={onApprove}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Approve claim from ${claim.name}`}
          style={[styles.btn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.btnText, { color: colors.white }]}>Approve</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 10 }}>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Reason (optional)"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Reason for rejecting"
        maxLength={300}
        style={styles.input}
      />
      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            setRejecting(false);
            setNote("");
          }}
          accessibilityRole="button"
          style={[styles.btn, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}
        >
          <Text style={[styles.btnText, { color: colors.muted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => onReject(note.trim() || null)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Confirm reject claim from ${claim.name}`}
          style={[styles.btn, { backgroundColor: colors.danger }]}
        >
          <Text style={[styles.btnText, { color: colors.white }]}>Confirm reject</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  claim: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 },
  top: { flexDirection: "row", alignItems: "center" },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted },
  amount: { fontSize: font.size.md, fontWeight: font.weight.bold, color: colors.text },
  note: { fontSize: font.size.sm, color: colors.text, marginTop: 8 },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, minHeight: 44, color: colors.text, fontSize: font.size.md },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  btnText: { fontWeight: font.weight.semibold, fontSize: font.size.sm },
});
