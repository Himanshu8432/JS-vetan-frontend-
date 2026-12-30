import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccountCard } from "../../components/AccountCard";
import { RemindersCard } from "../../features/reminders/RemindersCard";
import { LocationCard } from "../../features/location/LocationCard";
import { colors, font } from "../../theme/theme";

export default function Profile() {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Profile</Text>
        <LocationCard />
        <RemindersCard />
        <AccountCard />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginBottom: 16 },
});
