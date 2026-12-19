import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../store/auth";
import { colors, font, radius } from "../theme/theme";
import { Avatar } from "./Avatar";
import { Button } from "./Button";

// Signed-in user's details plus Log out. Used by the staff Profile tab and the admin More tab.
export function AccountCard() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  if (!user) return null;

  const rows: [string, string][] = [
    ["Employee ID", user.employeeCode ?? "—"],
    ["Mobile", `+91 ${user.mobile}`],
    ["Role", user.role === "ADMIN" ? "Admin" : (user.designation ?? "Staff")],
    ["Team", user.team ?? "—"],
  ];

  return (
    <View>
      <View style={styles.header}>
        <Avatar name={user.name} size={72} />
        <Text style={styles.name}>{user.name}</Text>
        {user.role === "ADMIN" ? (
          <Pressable onPress={() => router.push("/edit-profile")} style={styles.edit} accessibilityRole="button" accessibilityLabel="Edit my details">
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.card}>
        {rows.map(([k, v], i) => (
          <View key={k} style={[styles.row, i > 0 && styles.rowBorder]}>
            <Text style={styles.key}>{k}</Text>
            <Text style={styles.value}>{v}</Text>
          </View>
        ))}
      </View>
      <Button label="Change password" onPress={() => router.push("/change-password")} variant="outline" style={{ marginTop: 20 }} />
      <Button label={t("logOut")} onPress={() => void signOut()} variant="danger-soft" style={{ marginTop: 10 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginBottom: 20 },
  name: { marginTop: 10, fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  edit: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, paddingHorizontal: 16, minHeight: 36, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  editText: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 13 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  key: { fontSize: font.size.sm, color: colors.muted },
  value: { fontSize: font.size.sm, color: colors.text, fontWeight: font.weight.semibold },
});
