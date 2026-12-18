import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMyMonth, useMyToday } from "../../api/attendance";
import { useHolidays } from "../../api/holidays";
import { useMyTasks } from "../../api/tasks";
import { Avatar } from "../../components/Avatar";
import { Ionicons } from "@expo/vector-icons";
import { StatBox } from "../../components/StatBox";
import { ApprovalsCard } from "../../features/expenses/ApprovalsCard";
import { NotificationBell } from "../../features/notifications/NotificationBell";
import { StatusCard } from "../../features/attendance/StatusCard";
import { LocationCard } from "../../features/location/LocationCard";
import { STATUS_META } from "../../lib/attendanceStyle";
import { formatDate, formatDayLong } from "../../lib/date";
import { useAuth } from "../../store/auth";
import { colors, font, radius } from "../../theme/theme";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function StaffHome() {
  const user = useAuth((s) => s.user);
  const today = useMyToday();
  const month = useMyMonth(undefined);
  const tasks = useMyTasks();
  const holidays = useHolidays();
  if (!user) return null;

  const nextHoliday = holidays.data?.upcoming[0];
  const openTasks = tasks.data?.counts.open ?? 0;
  const overdueTasks = tasks.data?.counts.overdue ?? 0;

  const first = user.name.trim().split(/\s+/)[0];
  const counts = month.data?.counts;
  const refreshing = (today.isFetching || month.isFetching) && !today.isLoading;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void today.refetch();
              void month.refetch();
            }}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.date}>{today.data ? formatDayLong(today.data.date) : " "}</Text>
            <Text style={styles.hello}>
              {greeting()}, {first}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <NotificationBell />
            <Avatar name={user.name} size={36} />
          </View>
        </View>

        <StatusCard />

        <ApprovalsCard />

        <LocationCard onlyWhenBlocked />

        {nextHoliday ? (
          <Pressable style={styles.info} onPress={() => router.push("/holidays")} accessibilityRole="button" accessibilityLabel={`Holiday: ${nextHoliday.name}, ${formatDate(nextHoliday.date)}. Open holidays`}>
            <Ionicons name="sunny-outline" size={20} color={colors.primary} />
            <Text style={styles.infoText}>
              {nextHoliday.date === holidays.data?.today ? "Today is a holiday: " : "Next holiday: "}
              <Text style={{ fontWeight: font.weight.bold }}>{nextHoliday.name}</Text>
              {nextHoliday.date === holidays.data?.today ? "" : `, ${formatDate(nextHoliday.date)}`}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ) : null}

        <Text style={styles.section}>THIS MONTH</Text>
        <View style={styles.stats}>
          <StatBox value={counts ? counts.present : "–"} label="Present" bg={STATUS_META.PRESENT.bg} fg={STATUS_META.PRESENT.fg} />
          <StatBox value={counts ? counts.absent : "–"} label="Absent" bg={STATUS_META.ABSENT.bg} fg={STATUS_META.ABSENT.fg} />
          <StatBox value={counts ? counts.leave : "–"} label="Leave" bg={STATUS_META.LEAVE.bg} fg={STATUS_META.LEAVE.fg} />
        </View>

        <Pressable style={[styles.info, overdueTasks > 0 && { borderColor: colors.danger }]} onPress={() => router.push("/tasks")} accessibilityRole="button" accessibilityLabel={`My tasks: ${openTasks} open${overdueTasks ? `, ${overdueTasks} overdue` : ""}`}>
          <Ionicons name="checkbox-outline" size={20} color={overdueTasks > 0 ? colors.danger : colors.primary} />
          <Text style={styles.infoText}>
            {openTasks === 0 ? "No open tasks" : `${openTasks} open task${openTasks === 1 ? "" : "s"}`}
            {overdueTasks > 0 ? <Text style={{ color: colors.danger, fontWeight: font.weight.bold }}>{`, ${overdueTasks} overdue`}</Text> : null}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </Pressable>

        <Text style={styles.section}>QUICK ACTIONS</Text>
        <View style={styles.actions}>
          <Pressable style={styles.action} onPress={() => router.push("/leave")} accessibilityRole="button">
            <Text style={styles.actionText}>Request leave</Text>
          </Pressable>
          <Pressable style={styles.action} onPress={() => router.navigate("/attendance")} accessibilityRole="button">
            <Text style={styles.actionText}>View calendar</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  date: { fontSize: font.size.xs, color: colors.muted },
  hello: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  info: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, minHeight: 48, marginTop: 10 },
  infoText: { flex: 1, fontSize: font.size.sm, color: colors.text },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8, marginTop: 6 },
  stats: { flexDirection: "row", gap: 8, marginBottom: 14 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1, minHeight: 48, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  actionText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
});
