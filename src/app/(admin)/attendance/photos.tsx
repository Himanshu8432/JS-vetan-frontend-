import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAttendancePhotos } from "../../../api/attendance";
import type { AttendancePunch } from "../../../api/types";
import { Button } from "../../../components/Button";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { mapsUrl } from "../../../features/location/format";
import type { MapMarker } from "../../../features/location/mapHtml";
import { StaffMap } from "../../../features/location/StaffMap";
import { formatDayLong, formatTime } from "../../../lib/date";
import { colors, font, radius } from "../../../theme/theme";

function PunchCard({ title, punch, retentionDays }: { title: string; punch: AttendancePunch; retentionDays: number }) {
  const { lat, lng } = punch;
  const located = lat != null && lng != null;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {title} · {formatTime(punch.at)}
      </Text>
      {punch.photo ? (
        <Image
          source={{ uri: `data:image/jpeg;base64,${punch.photo}` }}
          style={styles.photo}
          resizeMode="cover"
          accessibilityLabel={`${title} photo`}
        />
      ) : (
        <Text style={styles.missing}>No photo saved. Photos are kept for {retentionDays} days.</Text>
      )}
      {located ? (
        <>
          {punch.place ? <Text style={styles.place}>{punch.place}</Text> : null}
          <Text style={styles.coords}>
            {lat.toFixed(5)}, {lng.toFixed(5)}
            {punch.accuracyM != null ? ` · accurate to about ${punch.accuracyM} m` : ""}
          </Text>
          <Button label="Open in Maps" variant="outline" onPress={() => void Linking.openURL(mapsUrl(lat, lng))} style={{ marginTop: 10 }} />
        </>
      ) : (
        <Text style={styles.missing}>No location was recorded.</Text>
      )}
    </View>
  );
}

// What the admin sees for one person on one day: both selfies, and where each was taken.
export default function PunchPhotos() {
  const { userId, date, name } = useLocalSearchParams<{ userId: string; date: string; name?: string }>();
  const { data, isLoading, error } = useAttendancePhotos(userId, date);

  const markers = useMemo<MapMarker[]>(() => {
    const of = (id: string, label: string, p: AttendancePunch | null | undefined) =>
      p && p.lat != null && p.lng != null ? [{ id, name: label, sub: formatTime(p.at), lat: p.lat, lng: p.lng, initials: id === "in" ? "IN" : "OUT", bg: id === "in" ? "#DDF3D6" : "#E6EEF9", fg: id === "in" ? "#2F7A25" : "#0B4A9E", live: id === "in" }] : [];
    return [...of("in", "Check-in", data?.in), ...of("out", "Check-out", data?.out)];
  }, [data]);

  return (
    <View style={styles.page}>
      <ScreenHeader title={data?.name ?? name ?? "Attendance"} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text style={styles.date}>{formatDayLong(date)}</Text>
        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}
        {data && !data.in ? <Text style={styles.missing}>This person did not check in from the app on this day.</Text> : null}
        {data?.in ? <PunchCard title="Check-in" punch={data.in} retentionDays={data.retentionDays} /> : null}
        {data?.out ? <PunchCard title="Check-out" punch={data.out} retentionDays={data.retentionDays} /> : null}
        {data?.in && !data.out ? <Text style={styles.missing}>Not checked out.</Text> : null}
        {markers.length > 0 ? <StaffMap markers={markers} focus={null} height={240} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  date: { fontSize: font.size.sm, color: colors.muted, marginBottom: 12 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  cardTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text, marginBottom: 10 },
  photo: { width: "75%", aspectRatio: 3 / 4, alignSelf: "center", borderRadius: radius.md, backgroundColor: colors.bg, marginBottom: 10 },
  place: { fontSize: font.size.sm, color: colors.text },
  coords: { fontSize: font.size.xs, color: colors.muted, marginTop: 3 },
  missing: { fontSize: font.size.sm, color: colors.muted, marginBottom: 12 },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
});
