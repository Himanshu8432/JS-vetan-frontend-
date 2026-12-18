import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useMarkRead, useNotifications } from "../api/notifications";
import type { AppNotification } from "../api/types";
import { ScreenHeader } from "../components/ScreenHeader";
import { destinationFor, KIND_ICON } from "../features/notifications/destination";
import { ago } from "../features/location/format";
import { useAuth } from "../store/auth";
import { colors, font, radius } from "../theme/theme";

// Everything that happened that the person should know about. Tapping one marks it read and opens the screen it is about.
export default function Notifications() {
  const { data, isLoading, error, refetch, isFetching } = useNotifications();
  const mark = useMarkRead();
  const role = useAuth((s) => s.user?.role);

  function open(n: AppNotification) {
    if (!n.read) mark.mutate({ ids: [n.id] });
    const dest = destinationFor(n.kind, role);
    if (dest) router.push(dest);
  }

  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Notifications"
        right={
          data && data.unreadCount > 0 ? (
            <Pressable onPress={() => mark.mutate({ all: true })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Mark all as read">
              <Ionicons name="checkmark-done-outline" size={22} color={colors.primary} />
            </Pressable>
          ) : null
        }
      />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
      >
        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}

        {data && data.items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={36} color={colors.muted} />
            <Text style={styles.emptyTitle}>You're all caught up</Text>
            <Text style={styles.emptySub}>New requests and decisions will show up here.</Text>
          </View>
        ) : null}

        {data && data.items.length > 0 ? (
          <View style={styles.list}>
            {data.items.map((n, i) => (
              <Pressable
                key={n.id}
                style={[styles.row, i > 0 && styles.rowBorder, !n.read && styles.rowUnread]}
                onPress={() => open(n)}
                accessibilityRole="button"
                accessibilityLabel={`${n.read ? "" : "Unread. "}${n.title}. ${n.body}`}
              >
                <View style={styles.icon}>
                  <Ionicons name={KIND_ICON[n.kind] ?? "notifications-outline"} size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, !n.read && { fontWeight: font.weight.bold }]}>{n.title}</Text>
                    <Text style={styles.time}>{ago(n.createdAt)}</Text>
                  </View>
                  <Text style={styles.body}>{n.body}</Text>
                </View>
                {!n.read ? <View style={styles.dot} /> : null}
              </Pressable>
            ))}
          </View>
        ) : null}
        {data && data.items.length > 0 ? <Text style={styles.note}>Notifications are kept for 60 days.</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
  emptyBox: { alignItems: "center", paddingVertical: 60, gap: 6 },
  emptyTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text, marginTop: 6 },
  emptySub: { fontSize: font.size.sm, color: colors.muted },
  list: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 64 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowUnread: { backgroundColor: "#F3F8FF" },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  time: { fontSize: font.size.xs, color: colors.muted },
  body: { fontSize: font.size.sm, color: colors.muted, marginTop: 2 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
  note: { fontSize: font.size.xs, color: colors.muted, textAlign: "center", marginTop: 14 },
});
