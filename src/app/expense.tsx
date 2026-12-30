import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useCreateExpense, useMyExpenses, useUpdateExpense } from "../api/expenses";
import type { Expense, ExpenseCategory } from "../api/types";
import { Button } from "../components/Button";
import { DateField } from "../components/DateField";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextField } from "../components/TextField";
import { CATEGORIES, CATEGORY_META } from "../features/expenses/categories";
import type { Receipt } from "../features/expenses/receiptPicker";
import { ReceiptField } from "../features/expenses/ReceiptField";
import { addDays, isoToLocalDate, isValidIso, todayIso } from "../lib/date";
import { paiseToRupeesInput, rupeesInputToPaise } from "../lib/format";
import { colors, font, radius } from "../theme/theme";
import { goBack } from "../lib/nav";

const MAX_PAISE = 100_000_000; // keep in step with the server limit (₹10,00,000)

// /expense starts a new claim. /expense?id=... edits one that nobody has approved yet.
export default function NewExpense() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const mine = useMyExpenses();
  if (!id) return <ExpenseForm />;
  const claim = mine.data?.items.find((e) => e.id === id);
  if (!claim) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Edit expense claim" />
        {mine.isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : <Text style={styles.hint}>That claim was not found.</Text>}
      </View>
    );
  }
  if (!claim.editable) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Edit expense claim" />
        <Text style={styles.hint}>This claim can no longer be edited because it has been approved or decided.</Text>
      </View>
    );
  }
  return <ExpenseForm claim={claim} />;
}

function ExpenseForm({ claim }: { claim?: Expense }) {
  const today = todayIso();
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const saving = create.isPending || update.isPending;

  const [category, setCategory] = useState<ExpenseCategory | null>(claim?.category ?? null);
  const [amount, setAmount] = useState(claim ? paiseToRupeesInput(claim.amountPaise) : "");
  const [date, setDate] = useState(claim?.date ?? today);
  const [note, setNote] = useState(claim?.note ?? "");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [errors, setErrors] = useState<{ category?: string; amount?: string; date?: string; note?: string; receipt?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function submit() {
    setFormError(null);
    const e: typeof errors = {};
    const paise = rupeesInputToPaise(amount);
    if (!category) e.category = "Choose a category";
    if (paise === null || paise < 100) e.amount = "Enter an amount of at least ₹1";
    else if (paise > MAX_PAISE) e.amount = "That amount is too large";
    if (!isValidIso(date)) e.date = "Enter a valid date (YYYY-MM-DD)";
    else if (date > today) e.date = "The date cannot be in the future";
    else if (date < addDays(today, -60)) e.date = "Claims can be for the last 60 days";
    if (!note.trim()) e.note = "Say what the expense was for";
    if (!receipt && !(claim && claim.hasReceipt)) e.receipt = "Attach a photo of the receipt";
    setErrors(e);
    if (e.category || e.amount || e.date || e.note || e.receipt || !category || paise === null) return;

    const done = { onSuccess: () => goBack("/expenses"), onError: (err: Error) => setFormError(err.message) };
    if (claim) {
      update.mutate({ id: claim.id, category, amountPaise: paise, date, note: note.trim(), ...(receipt ? { receipt: receipt.base64 } : {}) }, done);
    } else if (receipt) {
      create.mutate({ category, amountPaise: paise, date, note: note.trim(), receipt: receipt.base64 }, done);
    }
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title={claim ? "Edit expense claim" : "New expense claim"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Category</Text>
          <View style={styles.grid} accessibilityRole="radiogroup">
            {CATEGORIES.map((c) => {
              const m = CATEGORY_META[c];
              const on = category === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setCategory(c);
                    setErrors((x) => ({ ...x, category: undefined }));
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={m.label}
                  style={[styles.tile, on && { borderColor: colors.primary, backgroundColor: colors.primarySoft }, !!errors.category && !on && { borderColor: colors.danger }]}
                >
                  <View style={[styles.tileIcon, { backgroundColor: m.bg }]}>
                    <Ionicons name={m.icon} size={20} color={m.fg} />
                  </View>
                  <Text style={[styles.tileText, on && { color: colors.primary }]}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}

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
            label="Date of expense"
            value={date}
            onChange={(v) => {
              setDate(v);
              setErrors((x) => ({ ...x, date: undefined }));
            }}
            error={errors.date}
            minimumDate={isoToLocalDate(addDays(today, -60))}
            maximumDate={isoToLocalDate(today)}
          />
          <TextField
            label="What was it for?"
            value={note}
            onChangeText={(v) => {
              setNote(v);
              setErrors((x) => ({ ...x, note: undefined }));
            }}
            multiline
            maxLength={300}
            error={errors.note}
          />
          <ReceiptField
            value={receipt}
            onChange={(r) => {
              setReceipt(r);
              setErrors((x) => ({ ...x, receipt: undefined }));
            }}
            error={errors.receipt}
            keepSaved={!!claim?.hasReceipt}
          />

          {formError ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{formError}</Text>
            </View>
          ) : null}
          <Button label={claim ? "Save changes" : "Submit claim"} onPress={submit} loading={saving} />
          <Text style={styles.hint}>{claim ? "You can change this claim until it is approved." : "A claim cannot be sent without a clear photo of the bill or payment receipt. It is reviewed before it is approved."}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "48%", flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10, minHeight: 56 },
  tileIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  tileText: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  fieldError: { color: colors.danger, fontSize: font.size.xs, marginTop: 4 },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  hint: { fontSize: font.size.xs, color: colors.muted, textAlign: "center", marginTop: 12 },
});
