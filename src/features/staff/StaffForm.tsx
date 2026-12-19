import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import type { PayType, StaffInput, StaffMember } from "../../api/types";
import { Button } from "../../components/Button";
import { DateField } from "../../components/DateField";
import { Segmented } from "../../components/Segmented";
import { TeamPicker } from "../../components/TeamPicker";
import { TextField } from "../../components/TextField";
import { isValidIso, todayIso } from "../../lib/date";
import { formatMobile, paiseToRupeesInput, rupeesInputToPaise } from "../../lib/format";
import { colors, font } from "../../theme/theme";
import { useBankId } from "./bankId";

const MAX_SALARY_PAISE = 100_000_000; // keep in step with the API limits
const MAX_DAILY_WAGE_PAISE = 5_000_000;
const PAY_TYPES: { value: PayType; label: string }[] = [
  { value: "MONTHLY", label: "Monthly salary" },
  { value: "DAILY", label: "Daily wage" },
];

type Errors = Partial<Record<"name" | "mobile" | "designation" | "salary" | "joinedOn", string>>;

interface Props {
  initial?: StaffMember;
  submitLabel: string;
  onSubmit: (values: StaffInput) => Promise<void>;
}

export function StaffForm({ initial, submitLabel, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [mobile, setMobile] = useState(initial ? formatMobile(initial.mobile) : "");
  const [designation, setDesignation] = useState(initial?.designation ?? "");
  const [teamId, setTeamId] = useState<string | null>(initial?.teamId ?? null);
  const [payType, setPayType] = useState<PayType>(initial?.payType ?? "MONTHLY");
  // Each type keeps its own figure, so switching back and forth does not turn a salary into a day rate.
  const [salary, setSalary] = useState(initial && initial.payType === "MONTHLY" ? paiseToRupeesInput(initial.monthlySalaryPaise) : "");
  const [wage, setWage] = useState(initial && initial.payType === "DAILY" ? paiseToRupeesInput(initial.dailyWagePaise) : "");
  const daily = payType === "DAILY";
  const [joinedOn, setJoinedOn] = useState(initial?.joinedOn ?? todayIso());
  const [address, setAddress] = useState(initial?.address ?? "");
  const bankId = useBankId(initial, name);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Clear a field's error as soon as the person edits it.
  const clear = (key: keyof Errors) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  function validate(): StaffInput | null {
    const e: Errors = {};
    const digits = mobile.replace(/\D/g, "");
    const paise = rupeesInputToPaise(daily ? wage : salary);

    if (name.trim().length < 2) e.name = "Enter the full name";
    if (!/^[6-9]\d{9}$/.test(digits)) e.mobile = "Enter a valid 10-digit mobile number";
    if (designation.trim().length < 2) e.designation = "Enter a role or designation";
    if (paise === null || (daily && paise === 0)) e.salary = daily ? "Enter the wage per day in rupees" : "Enter the monthly salary in rupees";
    else if (paise > (daily ? MAX_DAILY_WAGE_PAISE : MAX_SALARY_PAISE)) e.salary = "That amount is too high. Check it.";
    if (!isValidIso(joinedOn)) e.joinedOn = "Enter a valid date (YYYY-MM-DD)";
    else if (joinedOn > todayIso()) e.joinedOn = "Joining date cannot be in the future";

    // Checked every time, so all the mistakes on the form show at once.
    const extra = bankId.validate();
    setErrors(e);
    if (Object.keys(e).length > 0 || !extra.ok || paise === null) return null;

    return {
      name: name.trim(),
      mobile: digits,
      designation: designation.trim(),
      teamId,
      payType,
      monthlySalaryPaise: daily ? 0 : paise,
      dailyWagePaise: daily ? paise : 0,
      joinedOn,
      address: address.trim() || null,
      ...extra.input,
    };
  }

  async function save() {
    if (saving) return;
    setFormError(null);
    const values = validate();
    if (!values) return;
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>BASIC DETAILS</Text>
        <TextField label="Full name" value={name} onChangeText={(v) => { setName(v); clear("name"); }} error={errors.name} maxLength={80} autoCapitalize="words" />
        <TextField
          label="Mobile number"
          value={mobile}
          onChangeText={(v) => {
            setMobile(v.replace(/[^\d ]/g, "").slice(0, 11));
            clear("mobile");
          }}
          error={errors.mobile}
          prefix="+91"
          keyboardType="number-pad"
          placeholder="98220 11234"
        />
        <TextField
          label="Role / designation"
          value={designation}
          onChangeText={(v) => {
            setDesignation(v);
            clear("designation");
          }}
          error={errors.designation}
          maxLength={60}
          autoCapitalize="sentences"
          placeholder="Site helper"
        />
        <TeamPicker label="Team / site" value={teamId} onChange={setTeamId} />
        <TextField label="Address" value={address} onChangeText={setAddress} multiline maxLength={200} optional />

        <Text style={[styles.section, { marginTop: 8 }]}>SALARY & JOINING</Text>
        <Segmented
          label="Pay type"
          value={payType}
          onChange={(v) => {
            setPayType(v);
            clear("salary");
          }}
          options={PAY_TYPES}
        />
        <TextField
          label={daily ? "Wage per day" : "Monthly salary"}
          value={daily ? wage : salary}
          onChangeText={(v) => {
            (daily ? setWage : setSalary)(v.replace(/[^\d.]/g, "").slice(0, 10));
            clear("salary");
          }}
          error={errors.salary}
          prefix="₹"
          keyboardType="decimal-pad"
          placeholder={daily ? "700" : "18000"}
        />
        <DateField label="Date of joining" value={joinedOn} onChange={(v) => { setJoinedOn(v); clear("joinedOn"); }} error={errors.joinedOn} maximumDate={new Date()} />

        {bankId.section}

        {formError ? (
          <View style={styles.formError} accessibilityLiveRegion="polite">
            <Text style={styles.formErrorText}>{formError}</Text>
          </View>
        ) : null}
        <Button label={submitLabel} onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 10 },
  formError: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  formErrorText: { color: colors.danger, fontSize: font.size.sm },
});
