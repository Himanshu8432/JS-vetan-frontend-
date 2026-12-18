import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDashboard } from "../../api/dashboard";
import type { WaitingItem } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { ago } from "../../features/location/format";
import { NotificationBell } from "../../features/notifications/NotificationBell";
import { STATUS_META } from "../../lib/attendanceStyle";
import { formatDayLong, monthLabel } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { useAuth } from "../../store/auth";
import { colors, font, radius } from "../../theme/theme";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const WAITING_META: Record<WaitingItem["kind"], { icon: "mail-unread-outline" | "wallet-outline" | "receipt-outline"; to: Href }> = {
  LEAVE: { icon: "mail-unread-outline", to: "/attendance/leave" },
  ADVANCE: { icon: "wallet-outline", to: "/ledger/advances" },
  EXPENSE: { icon: "receipt-outline", to: "/more/expenses" },
};

// The dashboard: staff count, attendance, advances, expenses and everything waiting for a decision.
export default function AdminHome() {
  const user = useAuth((s) => s.user);
  const { data: d, isLoading, error, refetch, isFetching } = useDashboard();
  if (!user) return null;

  const c = d?.attendance;
  const first = user.name.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
  const segments = c
    ? [
        { key: "p", n: c.present, color: STATUS_META.PRESENT.fg },
        { key: "a", n: c.absent, color: STATUS_META.ABSENT.fg },
        { key: "l", n: c.leave, color: "#9AA5B4" },
        { key: "n", n: c.notMarked, color: "#E3E8F0" },
      ].filter((s) => s.n > 0)
    : [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.date}>{d ? formatDayLong(d.today) : " "}</Text>
            <Text style={styles.hello}>
              {greeting()}, {first}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <NotificationBell />
            <Avatar name={user.name} size={36} />
          </View>
        </View>

        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginBottom: 16 }} /> : null}
        {error && !d ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}

        <View style={styles.statRow}>
          <View style={styles.stat}>
            <Ionicons name="people-outline" size={18} color={colors.primary} />
            <Text style={styles.statValue}>{c ? c.total : "–"}</Text>
            <Text style={styles.statLabel}>Total staff</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
            <Text style={styles.statValue}>
              {c ? c.present : "–"}
              <Text style={styles.statOf}>{c ? `/${c.total}` : ""}</Text>
            </Text>
            <Text style={styles.statLabel}>Present today</Text>
          </View>
        </View>

        <View style={[styles.statRow, { marginTop: -6 }]}>
          <Pressable
            style={styles.stat}
            onPress={() => router.navigate("/ledger")}
            accessibilityRole="button"
            accessibilityLabel={`Advances due ${d ? formatInr(d.advancesDuePaise) : ""}. Open ledger`}
          >
            <Ionicons name="wallet-outline" size={18} color={colors.warning} />
            <Text style={styles.statValue}>{d ? formatInr(d.advancesDuePaise) : "–"}</Text>
            <Text style={styles.statLabel}>Advances due</Text>
          </Pressable>
          <Pressable
            style={styles.stat}
            onPress={() => router.push("/more/expenses")}
            accessibilityRole="button"
            accessibilityLabel={`Expenses this month ${d ? formatInr(d.expensesThisMonthPaise) : ""}. Open expenses`}
          >
            <Ionicons name="receipt-outline" size={18} color={colors.primary} />
            <Text style={styles.statValue}>{d ? formatInr(d.expensesThisMonthPaise) : "–"}</Text>
            <Text style={styles.statLabel}>Expenses this month</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>QUICK ACTIONS</Text>
        <View style={styles.actions}>
          <Pressable style={[styles.action, styles.actionPrimary]} onPress={() => router.navigate("/attendance")} accessibilityRole="button">
            <Ionicons name="checkmark" size={20} color={colors.white} />
            <Text style={[styles.actionText, { color: colors.white }]}>Mark attendance</Text>
          </Pressable>
          <Pressable style={styles.action} onPress={() => router.push("/staff/new")} accessibilityRole="button">
            <Ionicons name="add" size={20} color={colors.primary} />
            <Text style={styles.actionText}>Add staff</Text>
          </Pressable>
        </View>

        {d?.holidayToday ? (
          <View style={[styles.banner, { backgroundColor: colors.primarySoft, marginBottom: 12 }]} accessible accessibilityLabel={`Today is a holiday: ${d.holidayToday}`}>
            <Ionicons name="sunny-outline" size={18} color={colors.primary} />
            <Text style={[styles.bannerText, { color: colors.primary }]}>Today is a holiday: {d.holidayToday}</Text>
          </View>
        ) : null}

        {d && d.tasks.open > 0 ? (
          <Pressable style={[styles.banner, { marginBottom: 12 }, d.tasks.overdue > 0 ? {} : { backgroundColor: colors.primarySoft }]} onPress={() => router.push("/more/tasks")} accessibilityRole="button">
            <Ionicons name="checkbox-outline" size={18} color={d.tasks.overdue > 0 ? colors.warning : colors.primary} />
            <Text style={[styles.bannerText, d.tasks.overdue === 0 && { color: colors.primary }]}>
              {d.tasks.open} open task{d.tasks.open === 1 ? "" : "s"}
              {d.tasks.overdue > 0 ? `, ${d.tasks.overdue} overdue` : ""}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={d.tasks.overdue > 0 ? colors.warning : colors.primary} />
          </Pressable>
        ) : null}

        {d && d.salary.unpaidCount > 0 ? (
          <Pressable style={[styles.banner, { marginBottom: 12 }]} onPress={() => router.push("/more/salary")} accessibilityRole="button">
            <Ionicons name="cash-outline" size={18} color={colors.warning} />
            <Text style={styles.bannerText}>
              {monthLabel(d.salary.month)} salary: {d.salary.unpaidCount} of {d.salary.totalCount} not paid yet ({formatInr(d.salary.unpaidNetPaise)})
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.warning} />
          </Pressable>
        ) : null}

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Waiting for you</Text>
            {d && d.pending.total > 0 ? (
              <View style={styles.countPill} accessible accessibilityLabel={`${d.pending.total} waiting`}>
                <Text style={styles.countPillText}>{d.pending.total}</Text>
              </View>
            ) : null}
          </View>
          {d && d.waiting.length > 0 ? (
            <>
              {d.waiting.map((w, i) => (
                <Pressable
                  key={`${w.kind}-${w.id}`}
                  style={[styles.waitRow, i > 0 && styles.waitBorder]}
                  onPress={() => router.push(WAITING_META[w.kind].to)}
                  accessibilityRole="button"
                  accessibilityLabel={`${w.name}. ${w.summary}`}
                >
                  <View style={styles.waitIcon}>
                    <Ionicons name={WAITING_META[w.kind].icon} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.waitName}>{w.name}</Text>
                    <Text style={styles.waitSummary}>
                      {w.summary} · {ago(w.createdAt)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              ))}
              {d.pending.total > d.waiting.length ? <Text style={styles.more}>and {d.pending.total - d.waiting.length} more. Open a section to see them all.</Text> : null}
            </>
          ) : (
            <Text style={styles.empty}>{isLoading ? "Loading…" : "Nothing is waiting for a decision."}</Text>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Today's attendance</Text>
            <Pressable onPress={() => router.navigate("/attendance")} accessibilityRole="button">
              <Text style={styles.link}>View all</Text>
            </Pressable>
          </View>
          {c && c.total > 0 ? (
            <>
              <View style={styles.bar} accessible accessibilityLabel={`${c.present} present, ${c.absent} absent, ${c.notMarked} not marked`}>
                {segments.map((s) => (
                  <View key={s.key} style={{ flex: s.n, backgroundColor: s.color }} />
                ))}
              </View>
              <View style={styles.legend}>
                <Legend color={STATUS_META.PRESENT.fg} text={`${c.present} Present`} />
                <Legend color={STATUS_META.ABSENT.fg} text={`${c.absent} Absent`} />
                <Legend color="#C9D1DC" text={`${c.notMarked} Not marked`} />
              </View>
            </>
          ) : (
            <Text style={styles.empty}>{isLoading ? "Loading…" : "No staff yet. Add your first staff member."}</Text>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  date: { fontSize: font.size.xs, color: colors.muted },
  hello: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
  statRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statValue: { fontSize: font.size.xxl, fontWeight: font.weight.bold, color: colors.text, marginTop: 6 },
  statOf: { fontSize: font.size.md, color: colors.muted, fontWeight: font.weight.regular },
  statLabel: { fontSize: font.size.xs, color: colors.muted },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  actions: { flexDirection: "row", gap: 10, marginBottom: 16 },
  action: { flex: 1, minHeight: 48, flexDirection: "row", gap: 6, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  cardTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  countPill: { minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: colors.warningSoft, alignItems: "center", justifyContent: "center" },
  countPillText: { color: colors.warning, fontWeight: font.weight.bold, fontSize: font.size.sm },
  link: { fontSize: font.size.sm, color: colors.primary, fontWeight: font.weight.semibold },
  waitRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, minHeight: 56 },
  waitBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  waitIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  waitName: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  waitSummary: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  more: { fontSize: font.size.xs, color: colors.muted, marginTop: 6 },
  bar: { height: 10, borderRadius: 5, overflow: "hidden", flexDirection: "row", backgroundColor: "#E3E8F0" },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: font.size.xs, color: colors.muted },
  empty: { fontSize: font.size.sm, color: colors.muted },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.warningSoft, padding: 12, borderRadius: radius.md },
  bannerText: { flex: 1, color: colors.warning, fontWeight: font.weight.semibold, fontSize: font.size.sm },
});
