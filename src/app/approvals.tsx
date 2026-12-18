import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useApprovals, useCheckExpense } from "../api/expenses";
import type { AdminExpense } from "../api/types";
import { Button } from "../components/Button";
import { ScreenHeader } from "../components/ScreenHeader";
import { ApprovalSteps } from "../features/expenses/ApprovalSteps";
import { CATEGORY_META } from "../features/expenses/categories";
import { ClaimCard, DecisionButtons } from "../features/expenses/ClaimCard";
import { confirmAction } from "../lib/confirm";
import { formatInr } from "../lib/format";
import { colors, font } from "../theme/theme";

// The sub admin's screen: give the first decision on other people's claims.
export default function Approvals() {
  const { data, isLoading, error, refetch, isFetching } = useApprovals();
  const check = useCheckExpense();
  const [actionError, setActionError] = useState<string | null>(null);

  const send = (e: AdminExpense, decision: "APPROVED" | "REJECTED", note?: string | null) => {
    setActionError(null);
    check.mutate({ id: e.id, decision, note }, { onError: (err) => setActionError(err.message) });
  };

  const approve = (e: AdminExpense) =>
    confirmAction({
      title: "Approve this claim?",
      message: `${formatInr(e.amountPaise)} for ${CATEGORY_META[e.category].label.toLowerCase()} from ${e.name}. It then goes to the admin for final approval.`,
      confirmLabel: "Approve",
      onConfirm: () => send(e, "APPROVED"),
    });

  return (
    <View style={styles.page}>
      <ScreenHeader title="Approvals" />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load claims</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
          </View>
        ) : data ? (
          <>
            {actionError ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
              </View>
            ) : null}

            <Text style={styles.section}>WAITING FOR YOU{data.waiting.length > 0 ? ` (${data.waiting.length})` : ""}</Text>
            {data.waiting.length === 0 ? (
              <Text style={styles.empty}>Nothing waiting. New claims from staff appear here.</Text>
            ) : (
              data.waiting.map((e) => (
                <ClaimCard key={e.id} claim={e}>
                  <DecisionButtons claim={e} busy={check.isPending} onApprove={() => approve(e)} onReject={(note) => send(e, "REJECTED", note)} />
                </ClaimCard>
              ))
            )}

            <Text style={styles.section}>CHECKED BY YOU</Text>
            {data.checked.length === 0 ? (
              <Text style={styles.empty}>Claims you approve or reject are listed here.</Text>
            ) : (
              data.checked.map((e) => (
                <ClaimCard key={e.id} claim={e}>
                  <ApprovalSteps claim={e} checker="you" viewer="subAdmin" />
                  {e.status === "REJECTED" && e.reviewNote ? <Text style={styles.reason}>Reason: {e.reviewNote}</Text> : null}
                </ClaimCard>
              ))
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 8, marginBottom: 8 },
  empty: { fontSize: font.size.sm, color: colors.muted, marginBottom: 12 },
  reason: { fontSize: font.size.sm, color: colors.danger, marginTop: 4 },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 10 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
