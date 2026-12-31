import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Expense } from "../../api/types";
import { formatDateTime } from "../../lib/date";
import { colors, font } from "../../theme/theme";

type State = "done" | "waiting" | "rejected" | "later";

const LOOK = {
  done: { icon: "checkmark-circle", color: colors.success },
  waiting: { icon: "time-outline", color: colors.warning },
  rejected: { icon: "close-circle", color: colors.danger },
  later: { icon: "ellipse-outline", color: colors.muted },
} as const;

// Where a claim has got to, one line per step: the sub admin (when there is one), the admin, then payment.
// `checker` is the sub admin who gave the first decision, or null if the claim never went to one.
// `payment` adds the payment step for the admin too (the claimant always gets it). `trailing` sits at the end of the last step, for example an Undo button.
export function ApprovalSteps({ claim, checker, viewer, payment, trailing }: { claim: Expense; checker: string | null; viewer: "claimant" | "subAdmin" | "admin"; payment?: boolean; trailing?: ReactNode }) {
  const first = viewer === "subAdmin" ? "you" : `sub admin ${checker}`;
  const steps: [State, string, string?][] = [["done", viewer === "claimant" ? "You submitted it" : "Submitted", claim.createdAt]];

  if (claim.stage === "WITH_SUB_ADMIN") {
    steps.push(["waiting", "Waiting for sub admin approval"], ["later", "Then admin approval"]);
  } else if (claim.rejectedBy === "SUB_ADMIN") {
    steps.push(["rejected", `Rejected by ${first}`]);
  } else {
    if (checker) steps.push(["done", `Approved by ${first}`, claim.checkedAt ?? undefined]);
    if (claim.stage === "WITH_ADMIN") steps.push(["waiting", viewer === "admin" ? "Waiting for your approval" : "Waiting for admin approval"]);
    else if (claim.stage === "APPROVED") steps.push(["done", "Approved by admin", claim.reviewedAt ?? undefined]);
    else steps.push(["rejected", "Rejected by admin", claim.reviewedAt ?? undefined]);
  }
  // Whether the money has arrived matters to the person who claimed it.
  if ((viewer === "claimant" || payment) && claim.stage === "APPROVED") {
    steps.push(claim.paidOn ? ["done", `Paid${claim.salaryMonth ? (viewer === "claimant" ? " with your salary" : " with salary") : ""}`, claim.paidAt ?? undefined] : ["waiting", claim.salaryMonth ? (viewer === "claimant" ? "Will be paid with your salary" : "Will be paid with salary") : "Payment pending"]);
  }

  return (
    <View style={styles.box}>
      {steps.map(([state, label, at], i) => {
        const last = i === steps.length - 1;
        return (
          <View key={label} style={styles.step}>
            <View style={styles.rail}>
              <Ionicons name={LOOK[state].icon} size={18} color={LOOK[state].color} />
              {last ? null : <View style={[styles.line, state === "done" && { backgroundColor: colors.success }]} />}
            </View>
            <View style={[styles.body, last && { paddingBottom: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.text, state === "done" ? { color: colors.text } : { color: LOOK[state].color }]}>{label}</Text>
                {at ? <Text style={styles.time}>{formatDateTime(at)}</Text> : null}
              </View>
              {last ? trailing : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  step: { flexDirection: "row", gap: 10 },
  rail: { alignItems: "center", width: 18 },
  line: { flex: 1, width: 2, borderRadius: 1, backgroundColor: colors.border, marginVertical: 2 },
  body: { flex: 1, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8, paddingBottom: 12, minHeight: 18 },
  time: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  text: { fontSize: font.size.sm, fontWeight: font.weight.medium, lineHeight: 18 },
});
