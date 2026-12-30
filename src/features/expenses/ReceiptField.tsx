import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, font, radius } from "../../theme/theme";
import { pickReceipt, type Receipt } from "./receiptPicker";

// The required receipt photo on the claim form: take a photo or choose one, then see it before sending.
// keepSaved: when editing, the saved receipt stays unless a new photo is chosen here.
export function ReceiptField({ value, onChange, error, keepSaved }: { value: Receipt | null; onChange: (r: Receipt | null) => void; error?: string; keepSaved?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function choose(source: "camera" | "gallery") {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const receipt = await pickReceipt(source);
      if (receipt) onChange(receipt);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "The photo could not be used. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const message = problem ?? error;
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{keepSaved ? "Payment receipt" : "Payment receipt (required)"}</Text>
      {keepSaved && !value && !busy ? <Text style={styles.muted}>Your saved receipt is kept. Add a photo only if you want to replace it.</Text> : null}
      {busy ? (
        <View style={[styles.box, styles.center]} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Preparing photo…</Text>
        </View>
      ) : value ? (
        <View style={styles.box}>
          <Image source={{ uri: value.uri }} style={styles.preview} resizeMode="contain" accessibilityLabel="Receipt photo" />
          <View style={styles.actions}>
            <Pressable onPress={() => void choose("camera")} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Retake</Text>
            </Pressable>
            <Pressable onPress={() => void choose("gallery")} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Choose another</Text>
            </Pressable>
            <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityRole="button">
              <Text style={[styles.link, { color: colors.danger }]}>Remove</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          <Pressable onPress={() => void choose("camera")} accessibilityRole="button" accessibilityLabel="Take a photo of the receipt" style={[styles.pick, !!message && styles.pickError]}>
            <Ionicons name="camera-outline" size={24} color={colors.primary} />
            <Text style={styles.pickText}>Take photo</Text>
          </Pressable>
          <Pressable onPress={() => void choose("gallery")} accessibilityRole="button" accessibilityLabel="Choose a receipt from the gallery" style={[styles.pick, !!message && styles.pickError]}>
            <Ionicons name="images-outline" size={24} color={colors.primary} />
            <Text style={styles.pickText}>From gallery</Text>
          </Pressable>
        </View>
      )}
      {message ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  row: { flexDirection: "row", gap: 10 },
  pick: { flex: 1, minHeight: 84, alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderStyle: "dashed", borderColor: colors.primary },
  pickError: { borderColor: colors.danger },
  pickText: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.primary },
  box: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 10 },
  center: { minHeight: 84, alignItems: "center", justifyContent: "center", gap: 6 },
  muted: { fontSize: font.size.sm, color: colors.muted },
  preview: { width: "100%", height: 200, borderRadius: radius.sm, backgroundColor: colors.bg },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 },
  link: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.primary },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 4 },
});
