import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useHolidays } from "../api/holidays";
import { ScreenHeader } from "../components/ScreenHeader";
import { HolidayRows } from "../features/holidays/HolidayRows";
import { colors, font } from "../theme/theme";

// The company holiday list, read-only (staff). The admin manages it under More > Holidays.
export default function Holidays() {
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data, isLoading, error, refetch, isFetching } = useHolidays(year);
  const shown = data?.year;

  return (
    <View style={styles.page}>
      <ScreenHeader title="Holidays" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}>
        <View style={styles.yearBar}>
          <Pressable onPress={() => shown && setYear(shown - 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous year" style={styles.arrow}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.yearText} accessibilityLiveRegion="polite">
            {shown ?? " "}
          </Text>
          <Pressable onPress={() => shown && setYear(shown + 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next year" style={styles.arrow}>
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>
        {isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : null}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}
        {data ? <HolidayRows items={data.items} today={data.today} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  yearBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 14 },
  arrow: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  yearText: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text, minWidth: 70, textAlign: "center" },
  error: { color: colors.danger, fontSize: font.size.sm, marginBottom: 12 },
});
