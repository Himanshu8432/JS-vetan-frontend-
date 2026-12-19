import { StyleSheet, Text, View } from "react-native";

// Initials avatar with a stable pastel color per name (no photo uploads for now).
const PALETTE = [
  { bg: "#FDE3D1", fg: "#9A4A1E" },
  { bg: "#D8F5F7", fg: "#13717A" },
  { bg: "#E8E0FA", fg: "#5B3FA6" },
  { bg: "#DDF3D6", fg: "#2F7A25" },
  { bg: "#FBE3EC", fg: "#A63A63" },
  { bg: "#FFF0C7", fg: "#8A6410" },
];

export function initials(name: string): string {
  const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

export function pick(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length]!;
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const c = pick(name);
  return (
    <View
      accessibilityLabel={name}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg }]}
    >
      <Text style={{ color: c.fg, fontWeight: "700", fontSize: size * 0.38 }}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
});
