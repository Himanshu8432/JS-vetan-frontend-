import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAddLedgerEntry, usePersonLedger } from "../../../api/ledger";
import { useStaffList } from "../../../api/staff";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { DateField } from "../../../components/DateField";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { Segmented } from "../../../components/Segmented";
import { TextField } from "../../../components/TextField";
import { isoToLocalDate, isValidIso, todayIso } from "../../../lib/date";
import { formatInr, rupeesInputToPaise } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";
import { goBack } from "../../../lib/nav";

type EntryType = "ADVANCE_GIVEN" | "ADVANCE_REPAID";
const MAX_PAISE = 100_000_000; // keep in step with the server limit (₹10,00,000)

export default function NewLedgerEntry() {
  const params = useLocalSearchParams<{ userId?: string; type?: string }>();
  const [userId, setUserId] = useState<string | undefined>(params.userId);
  const [type, setType] = useState<EntryType>(params.type === "ADVANCE_REPAID" ? "ADVANCE_REPAID" : "ADVANCE_GIVEN");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ person?: string; amount?: string; date?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const staff = useStaffList("", "ALL");
  const person = usePersonLedger(userId);
  const add = useAddLedgerEntry();

  const due = person.data?.advanceDuePaise ?? null;
  const people = (staff.data?.items ?? []).filter((s) => type === "ADVANCE_REPAID" || s.status === "ACTIVE");

  function submit() {
    setFormError(null);
    const e: typeof errors = {};
    const paise = rupeesInputToPaise(amount);
    if (!userId) e.person = "Choose a person";
    if (paise === null || paise < 100) e.amount = "Enter an amount of at least ₹1";
    else if (paise > MAX_PAISE) e.amount = "That amount is too large";
    else if (type === "ADVANCE_REPAID" && due !== null && paise > due) e.amount = `More than they owe (${formatInr(due)})`;
    if (!isValidIso(date)) e.date = "Enter a valid date (YYYY-MM-DD)";
    else if (date > todayIso()) e.date = "The date cannot be in the future";
    setErrors(e);
    if (e.person || e.amount || e.date || !userId || paise === null) return;

    add.mutate(
      { userId, type, amountPaise: paise, date, note: note.trim() || null },
      { onSuccess: () => goBack("/ledger"), onError: (err) => setFormError(err.message) },
    );
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title="Add ledger entry" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Segmented
            label="Entry type"
            value={type}
            onChange={(t) => {
              setType(t);
              setErrors((x) => ({ ...x, amount: undefined }));
              // an inactive person can only be repaid, not given a new advance
              if (t === "ADVANCE_GIVEN" && staff.data?.items.find((s) => s.id === userId)?.status === "INACTIVE") setUserId(undefined);
            }}
            options={[
              { value: "ADVANCE_GIVEN", label: "Give advance" },
              { value: "ADVANCE_REPAID", label: "Repayment" },
            ]}
          />

          <Text style={styles.label}>Person</Text>
          {params.userId && person.data ? (
            <View style={styles.picked}>
              <Avatar name={person.data.name} size={34} />
              <Text style={styles.pickedName}>{person.data.name}</Text>
            </View>
          ) : (
            <View style={[styles.list, !!errors.person && { borderColor: colors.danger }]}>
              {staff.isLoading ? <Text style={styles.hint}>Loading…</Text> : null}
              {people.map((s, i) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    setUserId(s.id);
                    setErrors((x) => ({ ...x, person: undefined }));
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: userId === s.id }}
                  style={[styles.option, i > 0 && styles.optionBorder, userId === s.id && styles.optionOn]}
                >
                  <Avatar name={s.name} size={30} />
                  <Text style={styles.optionName}>{s.name}</Text>
                  {userId === s.id ? <Text style={styles.tick}>✓</Text> : null}
                </Pressable>
              ))}
              {!staff.isLoading && people.length === 0 ? <Text style={styles.hint}>No staff to choose from.</Text> : null}
            </View>
          )}
          {errors.person ? <Text style={styles.fieldError}>{errors.person}</Text> : null}

          {userId && due !== null ? (
            <Text style={styles.due} accessibilityLiveRegion="polite">
              Currently owes {due > 0 ? formatInr(due) : "nothing"}
            </Text>
          ) : null}

          <View style={{ height: 14 }} />
          <TextField
            label="Amount"
            prefix="₹"
            value={amount}
            onChangeText={(v) => {
              setAmount(v);
              setErrors((x) => ({ ...x, amount: undefined }));
            }}
            keyboardType="decimal-pad"
            error={errors.amount}
          />
          <DateField
            label="Date"
            value={date}
            onChange={(v) => {
              setDate(v);
              setErrors((x) => ({ ...x, date: undefined }));
            }}
            error={errors.date}
            maximumDate={isoToLocalDate(todayIso())}
          />
          <TextField label="Note" value={note} onChangeText={setNote} multiline maxLength={300} optional />

          {formError ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{formError}</Text>
            </View>
          ) : null}
          <Button label={type === "ADVANCE_GIVEN" ? "Save advance" : "Save repayment"} onPress={submit} loading={add.isPending} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  list: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, maxHeight: 260, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, minHeight: 48 },
  optionBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  optionOn: { backgroundColor: colors.primarySoft },
  optionName: { flex: 1, fontSize: font.size.md, color: colors.text },
  tick: { color: colors.primary, fontWeight: font.weight.bold },
  picked: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 },
  pickedName: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  hint: { padding: 12, fontSize: font.size.sm, color: colors.muted },
  fieldError: { color: colors.danger, fontSize: font.size.xs, marginTop: 4 },
  due: { fontSize: font.size.sm, color: colors.muted, marginTop: 8 },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
});
