import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStaffList } from "../../../api/staff";
import type { StaffMember, StaffStatusFilter } from "../../../api/types";
import { Avatar } from "../../../components/Avatar";
import { StatusPill } from "../../../components/StatusPill";
import { formatMobile } from "../../../lib/format";
import { useAuth } from "../../../store/auth";
import { colors, font, radius } from "../../../theme/theme";

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function StaffDirectory() {
  const me = useAuth((s) => s.user);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StaffStatusFilter>("ALL");
  const debounced = useDebounced(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useStaffList(debounced, status);

  const sections = useMemo(() => {
    const groups = new Map<string, StaffMember[]>();
    for (const s of data?.items ?? []) {
      const key = s.team ?? "No team";
      groups.set(key, [...(groups.get(key) ?? []), s]);
    }
    return [...groups].map(([title, items]) => ({ title: title.toUpperCase(), data: items }));
  }, [data]);

  const chips: { key: StaffStatusFilter; label: string; count?: number }[] = [
    { key: "ALL", label: "All", count: data?.counts.all },
    { key: "ACTIVE", label: "Active", count: data?.counts.active },
    { key: "INACTIVE", label: "Inactive", count: data?.counts.inactive },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          Staff<Text style={styles.count}> · {data?.counts.all ?? "–"}</Text>
        </Text>
        {me ? <Avatar name={me.name} size={34} /> : null}
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search name, phone, role…"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search staff"
        />
        {search ? (
          <Pressable onPress={() => setSearch("")} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.chips}>
        {chips.map((c) => (
          <Pressable
            key={c.key}
            onPress={() => setStatus(c.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: status === c.key }}
            style={[styles.chip, status === c.key && styles.chipActive]}
          >
            <Text style={[styles.chipText, status === c.key && styles.chipTextActive]}>
              {c.label}
              {c.count !== undefined ? ` ${c.count}` : ""}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : error && !data ? (
        <View style={styles.message}>
          <Text style={styles.messageTitle}>Could not load staff</Text>
          <Text style={styles.messageBody}>{error.message}</Text>
          <Pressable onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
          renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/staff/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.designation}${item.status === "INACTIVE" ? ", inactive" : ""}`}
              style={[styles.row, item.status === "INACTIVE" && { opacity: 0.6 }]}
            >
              <Avatar name={item.name} size={42} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {item.designation} · +91 {formatMobile(item.mobile)}
                </Text>
              </View>
              {item.status === "INACTIVE" ? <StatusPill label="Inactive" tone="neutral" /> : item.isSubAdmin ? <StatusPill label="Sub admin" tone="warning" /> : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.message}>
              <Text style={styles.messageTitle}>{debounced || status !== "ALL" ? "No matching staff" : "No staff yet"}</Text>
              <Text style={styles.messageBody}>
                {debounced || status !== "ALL" ? "Try a different search or filter." : "Tap + to add your first staff member."}
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        onPress={() => router.push("/staff/new")}
        accessibilityRole="button"
        accessibilityLabel="Add staff"
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  count: { color: colors.muted, fontWeight: font.weight.regular },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: { flex: 1, fontSize: font.size.md, color: colors.text, paddingVertical: 10 },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: font.size.sm, color: colors.muted, fontWeight: font.weight.semibold },
  chipTextActive: { color: colors.white },
  sectionTitle: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 10, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 8 },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
  retry: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary },
  retryText: { color: colors.white, fontWeight: font.weight.semibold },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
