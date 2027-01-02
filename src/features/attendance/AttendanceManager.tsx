import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAttendanceDay, useLeaveRequests, useMarkAllPresent, useMarkAttendance } from "../../api/attendance";
import { useHolidays } from "../../api/holidays";
import type { AttendanceRow, AttendanceStatus } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { ScreenHeader } from "../../components/ScreenHeader";
import { StatBox } from "../../components/StatBox";
import { STATUS_META } from "../../lib/attendanceStyle";
import { confirmAction } from "../../lib/confirm";
import { addDays, dayOfMonth, formatDayLong, formatTime, weekdayShort } from "../../lib/date";
import { colors, font, radius } from "../../theme/theme";

type Mark = Exclude<AttendanceStatus, "LEAVE">;
const MARKS: Mark[] = ["PRESENT", "ABSENT"];

// The attendance list for the admin (a tab) and for a sub admin (a page opened from Home). A sub admin may only change the
// current month, so earlier days are greyed out for them; the server enforces the same limit.
export function AttendanceManager({ photosPath, leavePath, subAdmin = false }: { photosPath: "/attendance/photos" | "/team-photos"; leavePath: "/attendance/leave" | "/team-leave"; subAdmin?: boolean }) {
  const [date, setDate] = useState<string | undefined>(undefined); // undefined = the server's "today"
  const [weekEnd, setWeekEnd] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isFetching, error: loadError, refetch } = useAttendanceDay(date);
  const leave = useLeaveRequests("PENDING");
  const mark = useMarkAttendance(date);
  const markAll = useMarkAllPresent();
  const holidays = useHolidays(date ? Number(date.slice(0, 4)) : undefined);

  const today = data?.today;
  const selected = data?.date ?? date;
  const end = weekEnd ?? today;
  const days = end ? Array.from({ length: 7 }, (_, i) => addDays(end, i - 6)) : [];
  const pending = leave.data?.pendingCount ?? 0;
  const firstDay = today ? `${today.slice(0, 7)}-01` : undefined; // a sub admin cannot go before this
  const holiday = selected ? holidays.data?.items.find((h) => h.date === selected) : undefined;

  function setStatus(row: AttendanceRow, status: Mark) {
    if (!selected || row.status === status) return;
    const save = () => {
      setError(null);
      mark.mutate({ userId: row.userId, date: selected, status }, { onError: (e) => setError(e.message) });
    };
    // Marking absent throws away the person's punch, which cannot be brought back.
    if (status !== "ABSENT" || !row.checkInAt) return save();
    confirmAction({
      title: `Mark ${row.name} absent?`,
      message: "Their check-in and check-out times, photos and places for this day will be deleted.",
      confirmLabel: "Mark absent",
      destructive: true,
      onConfirm: save,
    });
  }

  function openPunch(row: AttendanceRow) {
    if (selected) router.push({ pathname: photosPath, params: { userId: row.userId, date: selected, name: row.name } });
  }

  const Page = subAdmin ? View : SafeAreaView;
  return (
    <Page style={styles.safe} {...(subAdmin ? {} : { edges: ["top"] as const })}>
      {subAdmin ? <ScreenHeader title="Manage attendance" /> : <Text style={styles.title}>Attendance</Text>}

      <View style={styles.strip}>
        <Pressable
          onPress={() => end && setWeekEnd(addDays(end, -7))}
          disabled={subAdmin && !!firstDay && days[0] !== undefined && days[0] <= firstDay}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          style={{ opacity: subAdmin && !!firstDay && days[0] !== undefined && days[0] <= firstDay ? 0.3 : 1 }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.muted} />
        </Pressable>
        {days.map((d) => {
          const future = !!today && d > today;
          const tooOld = subAdmin && !!firstDay && d < firstDay;
          const active = d === selected;
          return (
            <Pressable
              key={d}
              disabled={future || tooOld}
              onPress={() => setDate(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: future || tooOld }}
              accessibilityLabel={formatDayLong(d)}
              style={[styles.day, active && styles.dayActive, (future || tooOld) && { opacity: 0.35 }]}
            >
              <Text style={[styles.dayName, active && styles.dayTextActive]}>{weekdayShort(d)}</Text>
              <Text style={[styles.dayNum, active && styles.dayTextActive]}>{dayOfMonth(d)}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => end && today && setWeekEnd(addDays(end, 7) > today ? today : addDays(end, 7))}
          disabled={!end || !today || end >= today}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Next week"
          style={{ opacity: !end || !today || end >= today ? 0.3 : 1 }}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      </View>

      {holiday ? (
        <View style={[styles.banner, { backgroundColor: colors.primarySoft }]} accessible accessibilityLabel={`Holiday: ${holiday.name}`}>
          <Ionicons name="sunny-outline" size={18} color={colors.primary} />
          <Text style={[styles.bannerText, { color: colors.primary }]}>Holiday: {holiday.name}. Mark attendance only for people who worked.</Text>
        </View>
      ) : null}

      {pending > 0 ? (
        <Pressable onPress={() => router.push(leavePath)} style={styles.banner} accessibilityRole="button">
          <Ionicons name="mail-unread-outline" size={18} color={colors.warning} />
          <Text style={styles.bannerText}>
            {pending} leave request{pending === 1 ? "" : "s"} waiting
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.warning} />
        </Pressable>
      ) : null}

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : loadError && !data ? (
        <View style={styles.message}>
          <Text style={styles.messageTitle}>Could not load attendance</Text>
          <Text style={styles.messageBody}>{loadError.message}</Text>
          <Pressable onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : data ? (
        <FlatList
          data={data.items}
          keyExtractor={(i) => i.userId}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
          ListHeaderComponent={
            <View>
              <View style={styles.counts}>
                <StatBox value={data.counts.present} label="Present" bg={STATUS_META.PRESENT.bg} fg={STATUS_META.PRESENT.fg} />
                <StatBox value={data.counts.absent} label="Absent" bg={STATUS_META.ABSENT.bg} fg={STATUS_META.ABSENT.fg} />
                <StatBox value={data.counts.notMarked} label="Not marked" bg="#E9EDF3" fg={colors.muted} />
              </View>
              <View style={styles.listHeader}>
                <Text style={styles.listTitle}>Mark attendance · {formatDayLong(data.date)}</Text>
                <Pressable
                  onPress={() => markAll.mutate(data.date, { onError: (e) => setError(e.message) })}
                  disabled={markAll.isPending || data.counts.notMarked === 0}
                  accessibilityRole="button"
                  style={{ opacity: data.counts.notMarked === 0 ? 0.4 : 1 }}
                >
                  <Text style={styles.markAll}>{markAll.isPending ? "Marking…" : "Mark all present"}</Text>
                </Pressable>
              </View>
              {error ? (
                <View style={styles.error} accessibilityLiveRegion="polite">
                  <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{error}</Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.message}>
              <Text style={styles.messageTitle}>No staff on this date</Text>
              <Text style={styles.messageBody}>{subAdmin ? "Pick another date." : "Add staff from the Staff tab, or pick a later date."}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Pressable
                style={styles.who}
                disabled={!item.checkInAt}
                onPress={() => openPunch(item)}
                accessibilityRole={item.checkInAt ? "button" : undefined}
                accessibilityLabel={item.checkInAt ? `${item.name}. See check-in photo and location` : item.name}
              >
                <Avatar name={item.name} size={38} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.status === "LEAVE" ? <Text style={styles.sub}>On leave</Text> : item.status === null ? <Text style={styles.sub}>Not marked</Text> : null}
                  {item.markedByAdmin ? <Text style={styles.byAdmin}>{item.markedByName ? `Marked by ${item.markedByName}${item.markedBySubAdmin ? " (sub admin)" : ""}` : "Marked by admin"}</Text> : null}
                  {item.autoAbsent ? <Text style={styles.byAdmin}>Marked absent automatically</Text> : null}
                  {item.checkInAt ? (
                    <>
                      <Text style={styles.sub}>In {formatTime(item.checkInAt)}</Text>
                      {item.checkOutAt ? <Text style={styles.sub}>Out {formatTime(item.checkOutAt)}</Text> : null}
                      <Text style={styles.view}>{item.hasPhotos ? "Photo & place ›" : "Place ›"}</Text>
                    </>
                  ) : null}
                </View>
              </Pressable>
              <View style={styles.marks}>
                {MARKS.map((m) => {
                  const on = item.status === m;
                  const meta = STATUS_META[m];
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setStatus(item, m)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`Mark ${item.name} ${meta.label.toLowerCase()}`}
                      style={[styles.mark, on && { backgroundColor: meta.fg }]}
                    >
                      <Text style={[styles.markText, on && { color: colors.white }]}>{meta.short}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        />
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  strip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, marginBottom: 12, gap: 4 },
  day: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: radius.md },
  dayActive: { backgroundColor: colors.primary },
  dayName: { fontSize: font.size.xs, color: colors.muted },
  dayNum: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text, marginTop: 2 },
  dayTextActive: { color: colors.white },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.warningSoft, marginHorizontal: 16, marginBottom: 12, padding: 12, borderRadius: radius.md },
  bannerText: { flex: 1, color: colors.warning, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  counts: { flexDirection: "row", gap: 8, marginBottom: 16 },
  listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  listTitle: { fontSize: font.size.sm, color: colors.muted, fontWeight: font.weight.semibold },
  markAll: { fontSize: font.size.sm, color: colors.primary, fontWeight: font.weight.semibold },
  row: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 8 },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  byAdmin: { fontSize: font.size.xs, color: colors.primary, fontWeight: font.weight.semibold, marginTop: 1 },
  who: { flex: 1, flexDirection: "row", alignItems: "center" },
  view: { fontSize: font.size.xs, color: colors.primary, fontWeight: font.weight.semibold, marginTop: 2 },
  marks: { flexDirection: "row", gap: 6 },
  mark: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
  markText: { fontSize: font.size.sm, fontWeight: font.weight.bold, color: colors.muted },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 10 },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
  retry: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary },
  retryText: { color: colors.white, fontWeight: font.weight.semibold },
});
