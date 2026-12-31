import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useMyToday } from "../../api/attendance";
import { formatTime } from "../../lib/date";
import { colors, font, radius } from "../../theme/theme";

// The big blue card on the staff Home: today's status, with Check in / Check out / Request leave.
// Checking in and out opens the camera: the selfie, with the location, is the punch.
export function StatusCard() {
  const today = useMyToday();

  const record = today.data?.record ?? null;
  const working = record?.status === "PRESENT";
  // A person the admin already marked present can still punch in, so their time and photo are recorded.
  const canCheckIn = !!today.data && (!record || (working && !record.checkInAt));
  const canCheckOut = working && !!record.checkInAt && !record.checkOutAt;
  const times = record?.checkInAt
    ? `Checked in at ${formatTime(record.checkInAt)}${record.checkOutAt ? ` · out at ${formatTime(record.checkOutAt)}` : ""}`
    : null;
  let title = "Not checked in yet";
  let detail: string | null = "Your photo and location are recorded when you check in.";
  let icon: React.ComponentProps<typeof Ionicons>["name"] = "time-outline";

  if (today.isLoading) {
    title = "Loading today…";
    detail = null;
  } else if (today.error && !today.data) {
    title = "Could not load today";
    detail = today.error.message;
    icon = "cloud-offline-outline";
  } else if (record?.status === "PRESENT") {
    title = record.checkOutAt ? "You've checked out" : "You're marked Present";
    detail = times ?? (record.markedByAdmin ? "Marked present by your admin." : null);
    icon = "checkmark-circle";
  } else if (record?.status === "ABSENT") {
    title = "You're marked Absent";
    detail = record.autoAbsent ? "You did not check in, so the day was marked absent. Speak to your admin if this is wrong." : "Marked by your admin. Speak to them if this is wrong.";
    icon = "close-circle-outline";
  } else if (record?.status === "LEAVE") {
    title = "You're on approved leave";
    detail = null;
    icon = "calendar-outline";
  }

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>Today&apos;s status</Text>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} accessibilityLiveRegion="polite">
            {title}
          </Text>
          {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>
        {today.isLoading ? <ActivityIndicator color={colors.white} /> : <Ionicons name={icon} size={30} color={colors.white} />}
      </View>

      {canCheckIn || canCheckOut ? (
        <Pressable
          onPress={() => router.push({ pathname: "/punch", params: { kind: canCheckOut ? "out" : "in" } })}
          accessibilityRole="button"
          style={styles.punch}
        >
          <Ionicons name="camera-outline" size={20} color={colors.primary} />
          <Text style={styles.punchText}>{canCheckOut ? "Check out" : "Check in"}</Text>
        </Pressable>
      ) : null}

      <View style={styles.buttons}>
        <Pressable onPress={() => router.push("/leave")} accessibilityRole="button" style={styles.btn}>
          <Text style={styles.btnText}>Request leave</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, marginBottom: 14 },
  kicker: { color: "rgba(255,255,255,0.75)", fontSize: font.size.xs, marginBottom: 6 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { color: colors.white, fontSize: font.size.xl, fontWeight: font.weight.bold },
  detail: { color: "rgba(255,255,255,0.85)", fontSize: font.size.sm, marginTop: 4 },
  punch: { flexDirection: "row", gap: 8, minHeight: 50, marginTop: 16, borderRadius: radius.md, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  punchText: { color: colors.primary, fontWeight: font.weight.bold, fontSize: font.size.md },
  buttons: { flexDirection: "row", gap: 10, marginTop: 10 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontWeight: font.weight.semibold, fontSize: font.size.sm },
});
