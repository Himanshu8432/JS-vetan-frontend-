import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, font, radius } from "../theme/theme";

export type SlipKind = "SALARY" | "EXPENSE" | "BOTH";

type IconName = ComponentProps<typeof Ionicons>["name"];

const OPTIONS: { kind: SlipKind; icon: IconName; title: string; body: string }[] = [
  { kind: "SALARY", icon: "wallet-outline", title: "Salary slip", body: "Pay, loss of pay and advance recovery for the month." },
  { kind: "EXPENSE", icon: "receipt-outline", title: "Expense slip", body: "The approved expense claims for the month." },
  { kind: "BOTH", icon: "documents-outline", title: "Salary and expenses together", body: "One report with the salary slip, the expense slip and a combined total." },
];

interface Props {
  visible: boolean;
  monthText: string; // e.g. "November 2026"
  onClose: () => void;
  onChoose: (kind: SlipKind) => void;
}

// Asks which document to download. The person must pick one.
export function SlipChoiceModal({ visible, monthText, onClose, onChoose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={styles.title}>Download for {monthText}</Text>
          <Text style={styles.sub}>Choose what you want.</Text>
          {OPTIONS.map((o) => (
            <Pressable
              key={o.kind}
              onPress={() => onChoose(o.kind)}
              accessibilityRole="button"
              accessibilityLabel={`${o.title}. ${o.body}`}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.primarySoft }]}
            >
              <View style={styles.icon}>
                <Ionicons name={o.icon} size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optTitle}>{o.title}</Text>
                <Text style={styles.optBody}>{o.body}</Text>
              </View>
              <Ionicons name="download-outline" size={20} color={colors.muted} />
            </Pressable>
          ))}
          <Pressable onPress={onClose} accessibilityRole="button" style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 20 },
  sheet: { width: "100%", maxWidth: 380, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16 },
  title: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  sub: { fontSize: font.size.sm, color: colors.muted, marginTop: 2, marginBottom: 12 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, marginBottom: 10, minHeight: 64 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  optTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  optBody: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  cancel: { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 2 },
  cancelText: { fontSize: font.size.md, color: colors.muted, fontWeight: font.weight.semibold },
});
