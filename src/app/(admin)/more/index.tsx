import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccountCard } from "../../../components/AccountCard";
import { colors, font, radius } from "../../../theme/theme";

export default function More() {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>More</Text>

        <View style={styles.menu}>
          <Pressable style={styles.item} onPress={() => router.push("/more/salary")} accessibilityRole="button" accessibilityLabel="Salary report">
            <View style={styles.icon}>
              <Ionicons name="cash-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Salary report</Text>
              <Text style={styles.itemSub}>Monthly pay, advances and payslips</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <Pressable
            style={[styles.item, styles.itemBorder]}
            onPress={() => router.push("/more/expenses")}
            accessibilityRole="button"
            accessibilityLabel="Expenses"
          >
            <View style={styles.icon}>
              <Ionicons name="receipt-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Expenses</Text>
              <Text style={styles.itemSub}>Review claims and see spending by category</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <Pressable
            style={[styles.item, styles.itemBorder]}
            onPress={() => router.push("/more/location")}
            accessibilityRole="button"
            accessibilityLabel="Staff location"
          >
            <View style={styles.icon}>
              <Ionicons name="location-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Staff location</Text>
              <Text style={styles.itemSub}>See where staff who share their location were last</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <Pressable
            style={[styles.item, styles.itemBorder]}
            onPress={() => router.push("/more/tasks")}
            accessibilityRole="button"
            accessibilityLabel="Tasks"
          >
            <View style={styles.icon}>
              <Ionicons name="checkbox-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Tasks</Text>
              <Text style={styles.itemSub}>Give staff work and follow it up</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <Pressable
            style={[styles.item, styles.itemBorder]}
            onPress={() => router.push("/more/holidays")}
            accessibilityRole="button"
            accessibilityLabel="Holidays"
          >
            <View style={styles.icon}>
              <Ionicons name="sunny-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Holidays</Text>
              <Text style={styles.itemSub}>Company holidays everyone can see</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <AccountCard />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginBottom: 16 },
  menu: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 60 },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  itemTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  itemSub: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
});
