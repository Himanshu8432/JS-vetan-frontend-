import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useUnreadCount } from "../../api/notifications";
import { colors, font } from "../../theme/theme";

// Bell with an unread badge, shown at the top of both Home screens.
export function NotificationBell({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const unread = useUnreadCount().data ?? 0;
  return (
    <Pressable
      onPress={() => router.push("/notifications")}
      hitSlop={8}
      style={[styles.btn, tone === "light" && styles.btnLight]}
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <Ionicons name={unread > 0 ? "notifications" : "notifications-outline"} size={22} color={tone === "light" ? colors.white : colors.text} />
      {unread > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  btnLight: { backgroundColor: "rgba(255,255,255,0.16)", borderColor: "rgba(255,255,255,0.35)" },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: font.weight.bold },
});
