import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useCancelLeave, useCreateLeave, useMyLeave, useMyToday } from "../api/attendance";
import { Button } from "../components/Button";
import { DateField } from "../components/DateField";
import { ScreenHeader } from "../components/ScreenHeader";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import { confirmAction } from "../lib/confirm";
import { addDays, diffDays, formatDate, isoToLocalDate, isValidIso, todayIso } from "../lib/date";
import { colors, font, radius } from "../theme/theme";

const TONE = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" } as const;
const LABEL = { PENDING: "Waiting", APPROVED: "Approved", REJECTED: "Rejected" } as const;

export default function Leave() {
  const today = useMyToday().data?.date ?? todayIso();
  const mine = useMyLeave();
  const create = useCreateLeave();
  const cancel = useCancelLeave();

  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ from?: string; to?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function submit() {
    setFormError(null);
    setSent(false);
    const e: { from?: string; to?: string } = {};
    if (!isValidIso(from)) e.from = "Enter a valid date (YYYY-MM-DD)";
    if (!isValidIso(to)) e.to = "Enter a valid date (YYYY-MM-DD)";
    if (!e.from && !e.to && to < from) e.to = "The end date cannot be before the start date";
    if (!e.from && !e.to && diffDays(from, to) + 1 > 31) e.to = "Leave cannot be longer than 31 days in one request";
    setErrors(e);
    if (e.from || e.to) return;

    create.mutate(
      { fromDate: from, toDate: to, reason: reason.trim() || null },
      {
        onSuccess: () => {
          setReason("");
          setSent(true);
        },
        onError: (err) => setFormError(err.message),
      },
    );
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title="Request leave" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <DateField
            label="From"
            value={from}
            onChange={(v) => {
              setFrom(v);
              if (isValidIso(v) && to < v) setTo(v);
              setErrors((x) => ({ ...x, from: undefined }));
            }}
            error={errors.from}
            minimumDate={isoToLocalDate(addDays(today, -7))}
          />
          <DateField
            label="To"
            value={to}
            onChange={(v) => {
              setTo(v);
              setErrors((x) => ({ ...x, to: undefined }));
            }}
            error={errors.to}
            minimumDate={isValidIso(from) ? isoToLocalDate(from) : undefined}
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
          <Button label="Send request" onPress={submit} loading={create.isPending} />

          <Text style={styles.section}>MY REQUESTS</Text>
          {mine.isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : mine.error && !mine.data ? (
            <Text style={styles.empty}>{mine.error.message}</Text>
          ) : (mine.data ?? []).length === 0 ? (
            <Text style={styles.empty}>You have not requested any leave yet.</Text>
          ) : (
            mine.data!.map((l) => (
              <View key={l.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.dates}>
                    {l.fromDate === l.toDate ? formatDate(l.fromDate) : `${formatDate(l.fromDate)} to ${formatDate(l.toDate)}`}
                  </Text>
                  <StatusPill label={LABEL[l.status]} tone={TONE[l.status]} />
                </View>
                <Text style={styles.sub}>
                  {l.days} day{l.days === 1 ? "" : "s"}
                  {l.reason ? ` · ${l.reason}` : ""}
                </Text>
                {l.status === "PENDING" ? (
                  <Pressable
                    onPress={() =>
                      confirmAction({
                        title: "Withdraw this request?",
                        message: "Your admin will no longer see it.",
                        confirmLabel: "Withdraw",
                        destructive: true,
                        onConfirm: () => cancel.mutate(l.id, { onError: (err) => setFormError(err.message) }),
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Withdraw this leave request"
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
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  success: { backgroundColor: colors.successSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 28, marginBottom: 10 },
  empty: { fontSize: font.size.sm, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  dates: { flex: 1, fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 4 },
  withdraw: { color: colors.danger, fontSize: font.size.sm, fontWeight: font.weight.semibold },
});
