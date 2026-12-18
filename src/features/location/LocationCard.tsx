import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { AppState, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { Button } from "../../components/Button";
import { getLocationAccess, requestLocationPermission } from "../../lib/location";
import { colors, font, radius } from "../../theme/theme";

// Tells staff that their location is recorded at work, and helps them allow it if the phone is blocking it.
// There is deliberately no on/off switch. With onlyWhenBlocked it stays hidden unless something needs doing.
export function LocationCard({ onlyWhenBlocked = false }: { onlyWhenBlocked?: boolean }) {
  const [access, setAccess] = useState<"granted" | "ask" | "blocked" | null>(null);

  const check = useCallback(() => void getLocationAccess().then(setAccess), []);
  useEffect(() => {
    check();
    // The person may change the permission in the phone's settings and come back.
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => sub.remove();
  }, [check]);

  const blocked = access === "ask" || access === "blocked";
  if (onlyWhenBlocked && !blocked) return null;

  async function allow() {
    if (access === "blocked" && Platform.OS !== "web") await Linking.openSettings();
    else await requestLocationPermission();
    check();
  }

  return (
    <View style={[styles.card, blocked && { borderColor: colors.warning }]}>
      <View style={styles.row}>
        <Ionicons name="location-outline" size={22} color={blocked ? colors.warning : colors.primary} />
        <Text style={styles.title}>{blocked ? "Allow location for work" : "Location at work"}</Text>
      </View>
      <Text style={styles.sub}>
        The place where you check in and out is saved with your attendance. In between, your admin can see your location while the app is
        open. It is not recorded in the background, and those in-between locations are deleted after 30 days.
      </Text>
      {blocked ? (
        <>
          <Text style={styles.warn}>Location is not allowed on this phone, so nothing is being sent.</Text>
          <Button label={access === "blocked" && Platform.OS !== "web" ? "Open phone settings" : "Allow location"} onPress={() => void allow()} style={{ marginTop: 10 }} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.sm, color: colors.muted, marginTop: 6 },
  warn: { fontSize: font.size.sm, color: colors.warning, fontWeight: font.weight.semibold, marginTop: 8 },
});
