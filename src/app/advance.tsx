import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useCancelAdvance, useCreateAdvance, useMyAdvances } from "../api/ledger";
import { Button } from "../components/Button";
import { ScreenHeader } from "../components/ScreenHeader";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import { confirmAction } from "../lib/confirm";
import { formatDate } from "../lib/date";
import { formatInr, rupeesInputToPaise } from "../lib/format";
import { colors, font, radius } from "../theme/theme";

const TONE = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" } as const;
const LABEL = { PENDING: "Waiting", APPROVED: "Approved", REJECTED: "Rejected" } as const;
const MAX_PAISE = 100_000_000; // keep in step with the server limit (₹10,00,000)

export default function RequestAdvance() {
  const mine = useMyAdvances();
  const create = useCreateAdvance();
  const cancel = useCancelAdvance();

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const waiting = (mine.data ?? []).some((a) => a.status === "PENDING");

  function submit() {
    setFormError(null);
    setSent(false);
    const paise = rupeesInputToPaise(amount);
    if (paise === null || paise < 100) return setAmountError("Enter an amount of at least ₹1");
    if (paise > MAX_PAISE) return setAmountError("That amount is too large");
    setAmountError(null);

    create.mutate(
      { amountPaise: paise, reason: reason.trim() || null },
      {
        onSuccess: () => {
          setAmount("");
          setReason("");
          setSent(true);
        },
        onError: (err) => setFormError(err.message),
      },
    );
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title="Request advance" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {waiting ? (
            <View style={styles.notice} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.warning, fontSize: font.size.sm }}>
                You already have a request waiting for approval. You can send another once it is decided, or withdraw it below.
              </Text>
            </View>
          ) : null}

          <TextField
            label="Amount"
            prefix="₹"
            value={amount}
            onChangeText={(v) => {
              setAmount(v);
              setAmountError(null);
            }}
            keyboardType="decimal-pad"
            error={amountError}
          />
          <TextField label="Reason" value={reason} onChangeText={setReason} multiline maxLength={300} optional />

          {formError ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{formError}</Text>
            </View>
          ) : null}
          {sent ? (
            <View style={styles.success} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.success, fontSize: font.size.sm }}>Request sent. Your admin will review it.</Text>
            </View>
          ) : null}
          <Button label="Send request" onPress={submit} loading={create.isPending} disabled={waiting} />

          <Text style={styles.section}>MY REQUESTS</Text>
          {mine.isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : mine.error && !mine.data ? (
            <Text style={styles.empty}>{mine.error.message}</Text>
          ) : (mine.data ?? []).length === 0 ? (
            <Text style={styles.empty}>You have not requested an advance yet.</Text>
          ) : (
            mine.data!.map((a) => (
              <View key={a.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.amount}>{formatInr(a.amountPaise)}</Text>
                  <StatusPill label={LABEL[a.status]} tone={TONE[a.status]} />
                </View>
                <Text style={styles.sub}>
                  {formatDate(a.createdAt.slice(0, 10))}
                  {a.reason ? ` · ${a.reason}` : ""}
                </Text>
                {a.status === "PENDING" ? (
                  <Pressable
                    onPress={() =>
                      confirmAction({
                        title: "Withdraw this request?",
                        message: "Your admin will no longer see it.",
                        confirmLabel: "Withdraw",
                        destructive: true,
                        onConfirm: () => {
                          setSent(false);
                          setFormError(null);
                          cancel.mutate(a.id, { onError: (err) => setFormError(err.message) });
                        },
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Withdraw this advance request"
                    style={{ marginTop: 8 }}
                  >
                    <Text style={styles.withdraw}>Withdraw</Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  notice: { backgroundColor: colors.warningSoft, padding: 12, borderRadius: 8, marginBottom: 14 },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  success: { backgroundColor: colors.successSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 28, marginBottom: 10 },
  empty: { fontSize: font.size.sm, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  amount: { fontSize: font.size.md, fontWeight: font.weight.bold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 4 },
  withdraw: { color: colors.danger, fontSize: font.size.sm, fontWeight: font.weight.semibold },
});
