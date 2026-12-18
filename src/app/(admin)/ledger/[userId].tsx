import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useDeleteLedgerEntry, usePersonLedger } from "../../../api/ledger";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { EntryRow } from "../../../features/ledger/EntryRow";
import { confirmAction } from "../../../lib/confirm";
import { formatInr } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function PersonLedger() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { data, isLoading, error, refetch } = usePersonLedger(userId);
  const del = useDeleteLedgerEntry();
  const [actionError, setActionError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Ledger" />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }
  if (!data) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Ledger" />
        <View style={{ padding: 32, alignItems: "center" }}>
          <Text style={styles.empty}>{error?.message ?? "Staff member not found."}</Text>
          <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
        </View>
      </View>
    );
  }

  const inactive = data.status === "INACTIVE";
  return (
    <View style={styles.page}>
      <ScreenHeader title={data.name} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={styles.hero}>
          <Avatar name={data.name} size={56} />
          <Text style={styles.sub}>
            {data.designation}
            {inactive ? " · Inactive" : ""}
          </Text>
          <Text style={styles.dueLabel}>Advance due</Text>
          <Text style={styles.due} accessibilityLabel={`Advance due ${formatInr(data.advanceDuePaise)}`}>
            {formatInr(data.advanceDuePaise)}
          </Text>
        </View>

        <View style={styles.buttons}>
          {!inactive ? (
            <Button label="Give advance" onPress={() => router.push(`/ledger/new?userId=${data.userId}&type=ADVANCE_GIVEN`)} style={{ flex: 1 }} />
          ) : null}
          <Button
            label="Record repayment"
            variant="outline"
            disabled={data.advanceDuePaise === 0}
            onPress={() => router.push(`/ledger/new?userId=${data.userId}&type=ADVANCE_REPAID`)}
            style={{ flex: 1 }}
          />
        </View>

        {actionError ? (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
          </View>
        ) : null}

        <Text style={styles.section}>HISTORY</Text>
        {data.entries.length === 0 ? (
          <Text style={styles.empty}>No entries yet.</Text>
        ) : (
          <View style={styles.card}>
            {data.entries.map((e, i) => (
              <View key={e.id} style={i > 0 && styles.border}>
                <EntryRow
                  entry={e}
                  onDelete={() =>
                    confirmAction({
                      title: "Delete this entry?",
                      message: "Use this only to fix a mistake. The balance will be recalculated.",
                      confirmLabel: "Delete",
                      destructive: true,
                      onConfirm: () => {
                        setActionError(null);
                        del.mutate(e.id, { onError: (err) => setActionError(err.message) });
                      },
                    })
                  }
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  hero: { alignItems: "center", paddingVertical: 8, marginBottom: 12 },
  sub: { fontSize: font.size.sm, color: colors.muted, marginTop: 8 },
  dueLabel: { fontSize: font.size.xs, color: colors.muted, marginTop: 14 },
  due: { fontSize: 32, fontWeight: font.weight.bold, color: colors.text },
  buttons: { flexDirection: "row", gap: 10, marginBottom: 20 },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  empty: { fontSize: font.size.sm, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
});
