import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useStaffSensitive } from "../../api/staff";
import type { StaffMember } from "../../api/types";
import { groupAadhaar } from "../../lib/identity";
import { colors, font, radius } from "../../theme/theme";

const SHOW_SECONDS = 30;

// The admin's view of a person's bank and ID details: masked until the admin taps Show.
// The full numbers are fetched only then, are never kept, and hide again after 30 seconds or when the screen is left.
export function BankIdCard({ staff }: { staff: StaffMember }) {
  const [shown, setShown] = useState(false);
  const full = useStaffSensitive(staff.id, shown);

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(false), SHOW_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [shown]);
  useFocusEffect(useCallback(() => () => setShown(false), []));

  const b = staff.bank;
  const has = !!b || !!staff.aadhaarMasked || !!staff.panMasked;
  const secret = shown && full.data ? full.data : null;

  const rows: [string, string | null][] = [
    ["Account holder", b?.holderName ?? null],
    ["Bank", b?.bankName ?? null],
    ["Account number", b ? (secret?.bank?.accountNumber ?? b.accountMasked) : null],
    ["IFSC", b?.ifsc ?? null],
    ["Aadhaar", staff.aadhaarMasked ? (secret?.aadhaar ? groupAadhaar(secret.aadhaar) : staff.aadhaarMasked) : null],
    ["PAN", staff.panMasked ? (secret?.pan ?? staff.panMasked) : null],
  ];
  const visible = rows.filter(([, v]) => v);

  return (
    <>
      <View style={styles.head}>
        <Text style={styles.sectionLabel}>BANK & ID DETAILS</Text>
        {has ? (
          <Pressable onPress={() => setShown((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={shown ? "Hide full numbers" : "Show full numbers"}>
            <Text style={styles.link}>{shown ? "Hide" : "Show"}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.card}>
        {has ? (
          visible.map(([k, v], i) => (
            <View key={k} style={[styles.row, i > 0 && styles.rowBorder]}>
              <Text style={styles.key}>{k}</Text>
              <Text style={styles.value} selectable={!!secret}>
                {v}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>Not added yet. Tap the pencil at the top to add them.</Text>
        )}
        {shown && full.isLoading ? <ActivityIndicator color={colors.primary} style={{ paddingVertical: 10 }} /> : null}
        {shown && full.error ? <Text style={styles.error}>{full.error.message}</Text> : null}
        {secret ? <Text style={styles.note}>Hides itself in {SHOW_SECONDS} seconds.</Text> : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 18, marginBottom: 8 },
  sectionLabel: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6 },
  link: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 13, gap: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  key: { fontSize: font.size.sm, color: colors.muted },
  value: { fontSize: font.size.sm, color: colors.text, fontWeight: font.weight.semibold, flexShrink: 1, textAlign: "right" },
  empty: { fontSize: font.size.sm, color: colors.muted, paddingVertical: 14 },
  error: { fontSize: font.size.sm, color: colors.danger, paddingVertical: 10 },
  note: { fontSize: font.size.xs, color: colors.muted, textAlign: "center", paddingBottom: 10 },
});
