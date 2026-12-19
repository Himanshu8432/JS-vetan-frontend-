import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocationOverview, useLocationPhotos } from "../../../api/location";
import type { LocationItem } from "../../../api/types";
import { Avatar, initials, pick } from "../../../components/Avatar";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { ago, mapsUrl } from "../../../features/location/format";
import type { MapMarker } from "../../../features/location/mapHtml";
import { StaffMap } from "../../../features/location/StaffMap";
import { formatTime } from "../../../lib/date";
import { colors, font, radius } from "../../../theme/theme";

// Why a person has no pin on the map, in plain words.
function statusLine(i: LocationItem): string {
  if (i.checkedOutAt) return `Checked out at ${formatTime(i.checkedOutAt)}`;
  if (i.position) return `Seen ${ago(i.position.at)}${i.position.source === "check-in" ? " (at check-in)" : ""}`;
  if (i.attendance !== "PRESENT") return "Not at work today";
  return "No location yet. Their app may be closed, or location is not allowed on their phone.";
}

export default function StaffLocation() {
  const { data, isLoading, error, refetch, isFetching } = useLocationOverview();
  const photos = useLocationPhotos().data;
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);

  const markers = useMemo<MapMarker[]>(
    () =>
      (data?.items ?? [])
        .filter((i) => i.position)
        .map((i) => ({
          id: i.userId,
          name: i.name,
          sub: `${statusLine(i)}${i.checkedInAt ? ` · checked in ${formatTime(i.checkedInAt)}` : ""}`,
          lat: i.position!.lat,
          lng: i.position!.lng,
          initials: initials(i.name),
          bg: pick(i.name).bg,
          fg: pick(i.name).fg,
          live: i.attendance === "PRESENT" && !i.checkedOutAt,
        })),
    [data],
  );

  return (
    <View style={styles.page}>
      <ScreenHeader title="Staff location" />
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

        {data ? (
          <>
            <StaffMap markers={markers} photos={photos} focus={focus} />
            <Text style={styles.summary} accessibilityLiveRegion="polite">
              {data.counts.onMap} on the map · {data.counts.atWork} of {data.counts.total} at work today
            </Text>

            <View style={styles.list}>
              {data.items.map((i, idx) => (
                <Pressable
                  key={i.userId}
                  style={[styles.row, idx > 0 && styles.rowBorder]}
                  onPress={() => i.position && setFocus({ id: i.userId, nonce: Date.now() })}
                  disabled={!i.position}
                  accessibilityRole="button"
                  accessibilityLabel={`${i.name}. ${statusLine(i)}`}
                >
                  <Avatar name={i.name} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{i.name}</Text>
                    <Text style={[styles.status, i.position && !i.checkedOutAt && { color: colors.success }]}>
                      {statusLine(i)}
                      {i.checkedInAt ? ` · in ${formatTime(i.checkedInAt)}` : ""}
                    </Text>
                  </View>
                  {i.position ? (
                    <Pressable
                      onPress={() => void Linking.openURL(mapsUrl(i.position!.lat, i.position!.lng))}
                      hitSlop={10}
                      accessibilityRole="link"
                      accessibilityLabel={`Open ${i.name}'s location in Maps`}
                      style={styles.openBtn}
                    >
                      <Ionicons name="navigate-outline" size={18} color={colors.primary} />
                    </Pressable>
                  ) : null}
                </Pressable>
              ))}
            </View>
            <Text style={styles.note}>
              Staff locations are recorded while they are at work and the app is open, and are deleted after 30 days. Check-in and check-out places stay with attendance.
            </Text>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
  summary: { fontSize: font.size.sm, color: colors.muted, marginTop: 12, marginBottom: 12 },
  list: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, minHeight: 60 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  status: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  openBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  note: { fontSize: font.size.xs, color: colors.muted, marginTop: 14 },
});
