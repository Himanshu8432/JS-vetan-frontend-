import { router, type Href } from "expo-router";
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import { NotificationBell } from "../features/notifications/NotificationBell";
import { colors, font } from "../theme/theme";
import { Avatar } from "./Avatar";

const HERO_PHOTO = require("../../assets/login-hero.jpg");
const LOGO_MARK = require("../../assets/logo-js-co-line-white.png");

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
    <ImageBackground source={HERO_PHOTO} resizeMode="cover" style={styles.band} accessibilityIgnoresInvertColors>
      <View style={styles.tint} />
      <View style={styles.top}>
        <View style={styles.brand} accessible accessibilityLabel="JS & CO, Vetan">
          <Image source={LOGO_MARK} style={styles.mark} />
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
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  // Same photo as the sign-in screen, under the brand blue so the white text stays easy to read.
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(11,74,158,0.80)" },
  band: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 22 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { alignItems: "flex-start" },
  mark: { width: 112, height: 53, resizeMode: "contain" },
  brandText: { color: colors.white, fontSize: font.size.sm, fontWeight: font.weight.bold, letterSpacing: 7, marginTop: 4, marginLeft: 2 },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { borderRadius: 20, borderWidth: 2, borderColor: "rgba(255,255,255,0.85)" },
  date: { color: "rgba(255,255,255,0.75)", fontSize: font.size.xs, marginTop: 12, letterSpacing: 0.3 },
  hello: { color: "rgba(255,255,255,0.9)", fontSize: font.size.md, marginTop: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 1 },
  name: { flexShrink: 1, color: colors.white, fontSize: font.size.xxl, fontWeight: font.weight.bold },
  tag: { backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, maxWidth: 140, marginTop: 3 },
  tagText: { color: colors.white, fontSize: font.size.xs, fontWeight: font.weight.semibold },
});
