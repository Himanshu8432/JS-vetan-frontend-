import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useExpenseSettings, useUpdateExpenseSettings } from "../../api/expenses";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { colors, font, radius } from "../../theme/theme";

// The admin sets how many expense claims one person may submit in a day. There is no other cap.
export function DailyLimitModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <LimitForm onClose={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Mounted only while the dialog is open, so it always starts from the saved value.
function LimitForm({ onClose }: { onClose: () => void }) {
  const settings = useExpenseSettings();
  const update = useUpdateExpenseSettings();
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const text = typed ?? (settings.data ? String(settings.data.dailyLimit) : "");

  function save() {
    const n = Number(text);
    if (!/^\d+$/.test(text.trim()) || n < 1 || n > 500) {
      setError("Enter a whole number from 1 to 500.");
      return;
    }
    setError(null);
    update.mutate(n, { onSuccess: onClose, onError: (e) => setError(e.message) });
  }

  return (
    <>
      <Text style={styles.title}>Daily claim limit</Text>
      <Text style={styles.body}>The most expense claims one person can submit in a day. There is no other limit.</Text>
      <TextField label="Claims per person per day" value={text} onChangeText={(v) => setTyped(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={3} error={error} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="Cancel" variant="outline" onPress={onClose} style={{ flex: 1 }} />
        <Button label="Save" onPress={save} loading={update.isPending} disabled={settings.isLoading} style={{ flex: 1 }} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 20 },
  sheet: { width: "100%", maxWidth: 380, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16 },
  title: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  body: { fontSize: font.size.sm, color: colors.muted, marginTop: 4, marginBottom: 14 },
});
