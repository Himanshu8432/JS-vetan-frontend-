import { router, type Href } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { NotificationBell } from "../features/notifications/NotificationBell";
import { colors, font } from "../theme/theme";
import { Avatar } from "./Avatar";

const LOGO_MARK = require("../../assets/logo-mark-white.png");

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

interface Props {
  name: string; // full name, the first word is used in the greeting
  date: string; // "Sat, 19 Dec"
  tag: string; // small label under the name, e.g. "Admin" or the job title
  profileHref: Href; // where tapping the picture goes
}

// The top of both Home screens: brand, notifications and account on one line, then the greeting with the name given room.
export function HomeHeader({ name, date, tag, profileHref }: Props) {
  const first = name.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
  return (
    <View style={styles.band}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Image source={LOGO_MARK} style={styles.mark} accessibilityLabel="Vetan" />
          <Text style={styles.brandText}>VETAN</Text>
        </View>
        <View style={styles.right}>
          <NotificationBell tone="light" />
          <Pressable onPress={() => router.navigate(profileHref)} hitSlop={6} accessibilityRole="button" accessibilityLabel="My account" style={styles.avatar}>
            <Avatar name={name} size={36} />
          </Pressable>
        </View>
      </View>

      <Text style={styles.date}>{date || " "}</Text>
      <Text style={styles.hello}>{greeting()},</Text>
      <View style={styles.nameRow}>
        <Text style={styles.name} numberOfLines={1}>
          {first}
        </Text>
        <View style={styles.tag}>
          <Text style={styles.tagText} numberOfLines={1}>
            {tag}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 22 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { width: 20, height: 26, resizeMode: "contain" },
  brandText: { color: colors.white, fontSize: font.size.sm, fontWeight: font.weight.bold, letterSpacing: 4 },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { borderRadius: 20, borderWidth: 2, borderColor: "rgba(255,255,255,0.85)" },
  date: { color: "rgba(255,255,255,0.75)", fontSize: font.size.xs, marginTop: 18, letterSpacing: 0.3 },
  hello: { color: "rgba(255,255,255,0.9)", fontSize: font.size.md, marginTop: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 1 },
  name: { flexShrink: 1, color: colors.white, fontSize: font.size.xxl, fontWeight: font.weight.bold },
  tag: { backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, maxWidth: 140 },
  tagText: { color: colors.white, fontSize: font.size.xs, fontWeight: font.weight.semibold },
});
