import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReceipt } from "../../api/expenses";
import type { Expense } from "../../api/types";
import { colors, font } from "../../theme/theme";

// "View receipt" on a claim, opening the photo full screen. Tap the photo to zoom in and out.
export function ReceiptLink({ claim }: { claim: Pick<Expense, "id" | "hasReceipt"> }) {
  const [open, setOpen] = useState(false);
  if (!claim.hasReceipt) return <Text style={styles.none}>No receipt on file</Text>;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="View receipt" style={styles.link}>
        <Ionicons name="receipt-outline" size={16} color={colors.primary} />
        <Text style={styles.linkText}>View receipt</Text>
      </Pressable>
      {open ? <ReceiptModal id={claim.id} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ReceiptModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading, error } = useReceipt(id);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [zoomed, setZoomed] = useState(false);
  const scale = zoomed ? 2.5 : 1;
  const frame = { width: width * scale, height: (height - insets.top - insets.bottom - 64) * scale };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bar}>
          <Text style={styles.title}>Receipt</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close receipt">
            <Ionicons name="close" size={26} color={colors.white} />
          </Pressable>
        </View>
        {isLoading ? <ActivityIndicator color={colors.white} style={{ marginTop: 60 }} /> : null}
        {error ? (
          <Text style={styles.problem} accessibilityRole="alert">
            {error.message}
          </Text>
        ) : null}
        {data ? (
          <ScrollView>
            <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
              <Pressable onPress={() => setZoomed((z) => !z)} accessibilityRole="button" accessibilityLabel={zoomed ? "Zoom out" : "Zoom in"}>
                <Image source={{ uri: `data:image/jpeg;base64,${data.image}` }} style={frame} resizeMode="contain" accessibilityLabel="Receipt photo" />
              </Pressable>
            </ScrollView>
          </ScrollView>
        ) : null}
        {data ? <Text style={styles.hint}>{zoomed ? "Tap to zoom out" : "Tap the photo to zoom in"}</Text> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, marginTop: 6, alignSelf: "flex-start" },
  linkText: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.primary },
  none: { fontSize: font.size.xs, color: colors.muted, marginTop: 6 },
  page: { flex: 1, backgroundColor: "#000" },
  bar: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  title: { color: colors.white, fontSize: font.size.md, fontWeight: font.weight.semibold },
  problem: { color: colors.white, fontSize: font.size.sm, textAlign: "center", padding: 24 },
  hint: { position: "absolute", bottom: 24, alignSelf: "center", color: "#C9D2E0", fontSize: font.size.xs },
});
