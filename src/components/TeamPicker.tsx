import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCreateTeam, useTeams } from "../api/staff";
import { colors, font, radius } from "../theme/theme";

interface Props {
  label: string;
  value: string | null; // team id
  onChange: (teamId: string | null) => void;
}

// A field that opens a bottom sheet: choose a team, choose "No team", or add a new team.
export function TeamPicker({ label, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const teams = useTeams();
  const createTeam = useCreateTeam();
  const { bottom } = useSafeAreaInsets();

  const selected = teams.data?.find((t) => t.id === value);

  async function add() {
    const name = newName.trim();
    if (name.length < 2) return setError("Enter a team name");
    setError(null);
    try {
      const team = await createTeam.mutateAsync(name);
      onChange(team.id);
      setNewName("");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the team.");
    }
  }

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.name ?? "none"}. Tap to change`}
        style={styles.field}
      >
        <Text style={[styles.value, !selected && { color: colors.muted }]}>{selected?.name ?? "No team"}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: styles.sheet.paddingBottom + bottom }]}>
          <Text style={styles.sheetTitle}>{label}</Text>
          {teams.isLoading ? <ActivityIndicator color={colors.primary} style={{ margin: 16 }} /> : null}
          <ScrollView style={{ maxHeight: 260 }}>
            {[{ id: null, name: "No team" }, ...(teams.data ?? [])].map((t) => (
              <Pressable
                key={t.id ?? "none"}
                onPress={() => {
                  onChange(t.id);
                  setOpen(false);
                }}
                style={styles.option}
                accessibilityRole="button"
              >
                <Text style={styles.optionText}>{t.name}</Text>
                {t.id === value ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="New team or site name"
              placeholderTextColor={colors.muted}
              maxLength={50}
              onSubmitEditing={add}
              accessibilityLabel="New team name"
            />
            <Pressable onPress={add} style={styles.addBtn} accessibilityRole="button" accessibilityLabel="Add team">
              {createTeam.isPending ? <ActivityIndicator color={colors.white} /> : <Text style={styles.addText}>Add</Text>}
            </Pressable>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  value: { fontSize: font.size.md, color: colors.text },
  backdrop: { flex: 1, backgroundColor: "rgba(15,27,45,0.45)" },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 28 },
  sheetTitle: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text, marginBottom: 8 },
  option: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  optionText: { fontSize: font.size.md, color: colors.text },
  addRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  addInput: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 46, fontSize: font.size.md, color: colors.text },
  addBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 18, justifyContent: "center", minWidth: 64, alignItems: "center" },
  addText: { color: colors.white, fontWeight: font.weight.semibold },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 8 },
});
