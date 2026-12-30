import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { formatClock, parseClock, toClock } from "../features/reminders/reminders";
import { colors, font, radius } from "../theme/theme";
import { TextField } from "./TextField";

interface Props {
  label: string;
  value: string; // "HH:MM", 24 hour
  onChange: (hhmm: string) => void;
  error?: string | null;
}

// Android: the system clock dialog. Elsewhere (web preview): a plain HH:MM text box.
export function TimeField({ label, value, onChange, error }: Props) {
  const parsed = parseClock(value);
  if (Platform.OS !== "android") {
    return <TextField label={label} value={value} onChangeText={onChange} error={error} placeholder="HH:MM, for example 18:30" />;
  }
  const open = () => {
    const d = new Date();
    d.setHours(parsed?.hour ?? 18, parsed?.minute ?? 0, 0, 0);
    DateTimePickerAndroid.open({ value: d, mode: "time", is24Hour: false, onValueChange: (_e, picked) => onChange(toClock(picked.getHours(), picked.getMinutes())) });
  };
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${parsed ? formatClock(parsed.hour, parsed.minute) : "not set"}. Tap to change`}
        style={[styles.field, !!error && { borderColor: colors.danger }]}
      >
        <Text style={styles.value}>{parsed ? formatClock(parsed.hour, parsed.minute) : "Select time"}</Text>
        <Ionicons name="time-outline" size={18} color={colors.muted} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  field: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, minHeight: 50 },
  value: { fontSize: font.size.md, color: colors.text },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 5 },
});
