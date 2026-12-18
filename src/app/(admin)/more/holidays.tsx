import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAddHoliday, useDeleteHoliday, useHolidays } from "../../../api/holidays";
import type { Holiday } from "../../../api/types";
import { Button } from "../../../components/Button";
import { DateField } from "../../../components/DateField";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { TextField } from "../../../components/TextField";
import { HolidayRows } from "../../../features/holidays/HolidayRows";
import { confirmAction } from "../../../lib/confirm";
import { formatDate, isValidIso, todayIso } from "../../../lib/date";
import { colors, font } from "../../../theme/theme";

export default function ManageHolidays() {
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data, isLoading, error, refetch, isFetching } = useHolidays(year);
  const add = useAddHoliday();
  const remove = useDeleteHoliday();

  const [date, setDate] = useState(todayIso());
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<{ date?: string; name?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const shown = data?.year;

  function submit() {
    setFormError(null);
    const e: typeof errors = {};
    if (!isValidIso(date)) e.date = "Enter a valid date (YYYY-MM-DD)";
    if (name.trim().length < 2) e.name = "Give the holiday a name";
    setErrors(e);
    if (e.date || e.name) return;
    add.mutate(
      { date, name: name.trim() },
      {
        onSuccess: () => {
          setName("");
          setYear(Number(date.slice(0, 4))); // show the year the holiday landed in
        },
        onError: (err) => setFormError(err.message),
      },
    );
  }

  function askRemove(h: Holiday) {
    confirmAction({
      title: "Remove this holiday?",
      message: `${h.name}, ${formatDate(h.date)}. Staff will no longer see it.`,
      confirmLabel: "Remove",
      destructive: true,
      onConfirm: () => remove.mutate(h.id, { onError: (err) => setFormError(err.message) }),
    });
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title="Holidays" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
        >
          <Text style={styles.section}>ADD A HOLIDAY</Text>
          <View style={styles.formCard}>
            <DateField
              label="Date"
              value={date}
              onChange={(v) => {
                setDate(v);
                setErrors((x) => ({ ...x, date: undefined }));
              }}
              error={errors.date}
            />
            <TextField
              label="Name"
              value={name}
              onChangeText={(v) => {
                setName(v);
                setErrors((x) => ({ ...x, name: undefined }));
              }}
              placeholder="For example Diwali"
              maxLength={80}
              error={errors.name}
            />
            {formError ? (
              <Text style={styles.error} accessibilityRole="alert">
                {formError}
              </Text>
            ) : null}
            <Button label="Add holiday" onPress={submit} loading={add.isPending} />
            <Text style={styles.note}>Holidays are shown to everyone and staff are told about new ones. They do not change salary: pay still follows the attendance you mark.</Text>
          </View>

          <View style={styles.yearBar}>
            <Pressable onPress={() => shown && setYear(shown - 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous year" style={styles.arrow}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.yearText} accessibilityLiveRegion="polite">
              {shown ?? " "}
            </Text>
            <Pressable onPress={() => shown && setYear(shown + 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next year" style={styles.arrow}>
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </Pressable>
          </View>
          {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error.message}
            </Text>
          ) : null}
          {data ? <HolidayRows items={data.items} today={data.today} onDelete={askRemove} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  formCard: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 18 },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 10 },
  note: { fontSize: font.size.xs, color: colors.muted, marginTop: 10 },
  yearBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 12 },
  arrow: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  yearText: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text, minWidth: 70, textAlign: "center" },
});
