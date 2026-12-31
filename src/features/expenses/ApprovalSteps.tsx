import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import type { Expense } from "../../api/types";
import { formatDate } from "../../lib/date";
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
export function ApprovalSteps({ claim, checker, viewer }: { claim: Expense; checker: string | null; viewer: "claimant" | "subAdmin" | "admin" }) {
  const first = viewer === "subAdmin" ? "you" : `sub admin ${checker}`;
  const steps: [State, string][] = [];

  if (claim.stage === "WITH_SUB_ADMIN") {
    steps.push(["waiting", "Waiting for sub admin approval"], ["later", "Then admin approval"]);
  } else if (claim.rejectedBy === "SUB_ADMIN") {
    steps.push(["rejected", `Rejected by ${first}`]);
  } else {
    if (checker) steps.push(["done", `Approved by ${first}`]);
    if (claim.stage === "WITH_ADMIN") steps.push(["waiting", viewer === "admin" ? "Waiting for your approval" : "Waiting for admin approval"]);
    else if (claim.stage === "APPROVED") steps.push(["done", "Approved by admin"]);
    else steps.push(["rejected", "Rejected by admin"]);
  }
  // Whether the money has arrived matters to the person who claimed it.
  if (viewer === "claimant" && claim.stage === "APPROVED") {
    steps.push(claim.paidOn ? ["done", `Paid on ${formatDate(claim.paidOn)}${claim.salaryMonth ? " with your salary" : ""}`] : ["waiting", claim.salaryMonth ? "Will be paid with your salary" : "Payment pending"]);
  }

  return (
    <View style={styles.box}>
      {steps.map(([state, label]) => (
        <View key={label} style={styles.step}>
          <Ionicons name={LOOK[state].icon} size={16} color={LOOK[state].color} />
          <Text style={[styles.text, { color: LOOK[state].color }]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 8, gap: 4 },
  step: { flexDirection: "row", alignItems: "center", gap: 6 },
  text: { flex: 1, fontSize: font.size.sm, fontWeight: font.weight.semibold },
});
