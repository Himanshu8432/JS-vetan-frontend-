import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLedgerSummary } from "../../../api/ledger";
import { Avatar } from "../../../components/Avatar";
import { Button } from "../../../components/Button";
import { formatInr } from "../../../lib/format";
import { colors, font, radius } from "../../../theme/theme";

export default function Ledger() {
  const { data, isLoading, error, refetch, isFetching } = useLedgerSummary();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>Ledger</Text>
          <Pressable onPress={() => router.push("/ledger/new")} accessibilityRole="button" accessibilityLabel="Add ledger entry" style={styles.add}>
            <Ionicons name="add" size={18} color={colors.white} />
            <Text style={styles.addText}>Add entry</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load the ledger</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
          </View>
        ) : data ? (
          <>
            <View style={styles.hero} accessible accessibilityLabel={`Advances due ${formatInr(data.totalDuePaise)}`}>
              <Text style={styles.heroLabel}>Advances outstanding</Text>
              <Text style={styles.heroValue}>{formatInr(data.totalDuePaise)}</Text>
              <View style={styles.heroRow}>
                <View style={styles.heroCell}>
                  <Text style={styles.heroSmall}>{formatInr(data.givenThisMonthPaise)}</Text>
                  <Text style={styles.heroSmallLabel}>Given this month</Text>
                </View>
                <View style={styles.heroCell}>
                  <Text style={styles.heroSmall}>{formatInr(data.repaidThisMonthPaise)}</Text>
                  <Text style={styles.heroSmallLabel}>Repaid this month</Text>
                </View>
              </View>
            </View>

            {data.pendingRequests > 0 ? (
              <Pressable style={styles.banner} onPress={() => router.push("/ledger/advances")} accessibilityRole="button">
                <Ionicons name="mail-unread-outline" size={18} color={colors.warning} />
                <Text style={styles.bannerText}>
                  {data.pendingRequests} advance request{data.pendingRequests === 1 ? "" : "s"} waiting
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.warning} />
              </Pressable>
            ) : (
              <Pressable style={styles.linkRow} onPress={() => router.push("/ledger/advances")} accessibilityRole="button">
                <Text style={styles.link}>Advance requests</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </Pressable>
            )}

            <Text style={styles.section}>DUE PER PERSON</Text>
            {data.people.length === 0 ? (
              <Text style={styles.empty}>No staff yet. Add staff first, then record advances here.</Text>
            ) : (
              <View style={styles.card}>
                {data.people.map((p, i) => (
                  <Pressable
                    key={p.userId}
                    onPress={() => router.push(`/ledger/${p.userId}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`${p.name}, ${p.advanceDuePaise > 0 ? `${formatInr(p.advanceDuePaise)} due` : "nothing due"}`}
                    style={[styles.person, i > 0 && styles.personBorder]}
                  >
                    <Avatar name={p.name} size={38} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.name}>{p.name}</Text>
                      <Text style={styles.sub}>
                        {p.designation}
                        {p.status === "INACTIVE" ? " · Inactive" : ""}
                      </Text>
                    </View>
                    <Text style={[styles.due, p.advanceDuePaise === 0 && { color: colors.muted, fontWeight: font.weight.regular }]}>
                      {p.advanceDuePaise > 0 ? formatInr(p.advanceDuePaise) : "No dues"}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.muted} style={{ marginLeft: 6 }} />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  add: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill },
  addText: { color: colors.white, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, marginBottom: 14 },
  heroLabel: { color: "#C9DBF5", fontSize: font.size.sm },
  heroValue: { color: colors.white, fontSize: 32, fontWeight: font.weight.bold, marginTop: 2 },
  heroRow: { flexDirection: "row", marginTop: 16, gap: 12 },
  heroCell: { flex: 1, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: radius.md, padding: 10 },
  heroSmall: { color: colors.white, fontWeight: font.weight.bold, fontSize: font.size.md },
  heroSmallLabel: { color: "#C9DBF5", fontSize: font.size.xs, marginTop: 2 },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.warningSoft, padding: 12, borderRadius: radius.md, marginBottom: 16 },
  bannerText: { flex: 1, color: colors.warning, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  linkRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 2, marginBottom: 16, minHeight: 32 },
  link: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  person: { flexDirection: "row", alignItems: "center", paddingVertical: 12, minHeight: 56 },
  personBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted },
  due: { fontSize: font.size.md, fontWeight: font.weight.bold, color: colors.warning },
  empty: { fontSize: font.size.sm, color: colors.muted },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
