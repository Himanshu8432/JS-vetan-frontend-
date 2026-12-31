import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMyMonth } from "../../api/attendance";
import { StatBox } from "../../components/StatBox";
import { STATUS_META } from "../../lib/attendanceStyle";
import { daysInMonth, firstWeekdaySun0, formatDayLong, monthLabel, shiftMonth } from "../../lib/date";
import { colors, font, radius } from "../../theme/theme";

const HEADERS = ["S", "M", "T", "W", "T", "F", "S"];

export default function MyAttendance() {
  const [month, setMonth] = useState<string | undefined>(undefined); // undefined = the server's current month
  const { data, isLoading, error, refetch } = useMyMonth(month);

  const shown = data?.month ?? month;
  const status = useMemo(() => new Map(data?.days.map((d) => [d.date, d.status])), [data]);
  const currentMonth = data?.today.slice(0, 7);

  const cells = useMemo(() => {
    if (!shown) return [];
    const lead = firstWeekdaySun0(shown);
    const n = daysInMonth(shown);
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: n }, (_, i) => `${shown}-${String(i + 1).padStart(2, "0")}`)];
  }, [shown]);

  const exceptions = (data?.days ?? []).filter((d) => d.status !== "PRESENT");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text style={styles.title}>My Attendance</Text>

        <View style={styles.monthRow}>
          <Pressable onPress={() => shown && setMonth(shiftMonth(shown, -1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month">
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.monthText}>{shown ? monthLabel(shown) : " "}</Text>
          <Pressable
            onPress={() => shown && setMonth(shiftMonth(shown, 1))}
            disabled={!shown || !currentMonth || shown >= currentMonth}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            style={{ opacity: !shown || !currentMonth || shown >= currentMonth ? 0.3 : 1 }}
          >
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error && !data ? (
          <View style={styles.message}>
            <Text style={styles.messageTitle}>Could not load attendance</Text>
            <Text style={styles.messageBody}>{error.message}</Text>
            <Pressable onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
              <Text style={{ color: colors.white, fontWeight: font.weight.semibold }}>Try again</Text>
            </Pressable>
          </View>
        ) : data ? (
          <>
            <View style={styles.counts}>
              <StatBox value={data.counts.present} label="Present" bg={STATUS_META.PRESENT.bg} fg={STATUS_META.PRESENT.fg} />
              <StatBox value={data.counts.absent} label="Absent" bg={STATUS_META.ABSENT.bg} fg={STATUS_META.ABSENT.fg} />
              <StatBox value={data.counts.leave} label="Leave" bg={STATUS_META.LEAVE.bg} fg={STATUS_META.LEAVE.fg} />
            </View>

            <View style={styles.calendar}>
              <View style={styles.gridRow}>
                {HEADERS.map((h, i) => (
                  <Text key={i} style={styles.head}>
                    {h}
                  </Text>
                ))}
              </View>
              <View style={styles.grid}>
                {cells.map((iso, i) => {
                  if (!iso) return <View key={`b${i}`} style={styles.cell} />;
                  const st = status.get(iso);
                  const meta = st ? STATUS_META[st] : null;
                  const isToday = iso === data.today;
                  return (
                    <View key={iso} style={styles.cell}>
                      <View
                        accessible
                        accessibilityLabel={`${formatDayLong(iso)}${meta ? `, ${meta.label}` : ""}${isToday ? ", today" : ""}`}
                        style={[styles.day, meta && { backgroundColor: meta.bg }, isToday && styles.today]}
                      >
                        <Text style={[styles.dayText, meta && { color: meta.fg, fontWeight: font.weight.bold }]}>{Number(iso.slice(8, 10))}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              <View style={styles.legend}>
                {(["PRESENT", "ABSENT", "LEAVE"] as const).map((s) => (
                  <View key={s} style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: STATUS_META[s].fg }]} />
                    <Text style={styles.legendText}>{STATUS_META[s].label}</Text>
                  </View>
                ))}
              </View>
            </View>

            <Text style={styles.section}>EXCEPTIONS THIS MONTH</Text>
            {exceptions.length === 0 ? (
              <Text style={styles.empty}>No absences or leave.</Text>
            ) : (
              exceptions.map((d) => {
                const meta = STATUS_META[d.status];
                return (
                  <View key={d.date} style={styles.exception}>
                    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                      <Text style={{ color: meta.fg, fontWeight: font.weight.bold }}>{Number(d.date.slice(8, 10))}</Text>
                    </View>
                    <View>
                      <Text style={styles.exTitle}>{meta.label}</Text>
                      <Text style={styles.exSub}>
                        {formatDayLong(d.date)}
                        {d.markedByAdmin ? " · Marked by admin" : ""}
                        {d.autoAbsent ? " · Not checked in" : ""}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginBottom: 12 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  monthText: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  counts: { flexDirection: "row", gap: 8, marginBottom: 14 },
  calendar: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 18 },
  gridRow: { flexDirection: "row", marginBottom: 4 },
  head: { width: "14.2857%", textAlign: "center", fontSize: font.size.xs, color: colors.muted, fontWeight: font.weight.semibold },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.2857%", aspectRatio: 1, padding: 2 },
  day: { flex: 1, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  today: { borderWidth: 2, borderColor: colors.primary },
  dayText: { fontSize: font.size.sm, color: colors.text },
  legend: { flexDirection: "row", justifyContent: "center", gap: 14, marginTop: 10, flexWrap: "wrap" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: font.size.xs, color: colors.muted },
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  empty: { fontSize: font.size.sm, color: colors.muted },
  exception: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 8 },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  exTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  exSub: { fontSize: font.size.xs, color: colors.muted },
  message: { alignItems: "center", padding: 32 },
  messageTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
  retry: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primary },
});
