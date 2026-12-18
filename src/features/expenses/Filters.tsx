import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStaffList } from "../../api/staff";
import { Avatar } from "../../components/Avatar";
import { DateField } from "../../components/DateField";
import { addDays, formatDate, isoToLocalDate, isValidIso, todayIso } from "../../lib/date";
import { colors, font, radius } from "../../theme/theme";

export interface PersonFilter {
  id: string;
  name: string;
}
export interface DateRange {
  from: string;
  to: string;
}

export const rangeLabel = (r: DateRange) => (r.from === r.to ? formatDate(r.from) : `${formatDate(r.from)} – ${formatDate(r.to)}`);

// Short enough for the chip; the header above shows the full dates with the year.
const chipLabel = (r: DateRange) => rangeLabel(r).replace(/ \d{4}/g, "");

// The two filters under the month bar: one person, and a range of expense dates.
export function FilterBar({
  person,
  onPerson,
  range,
  onRange,
}: {
  person: PersonFilter | null;
  onPerson: (p: PersonFilter | null) => void;
  range: DateRange | null;
  onRange: (r: DateRange | null) => void;
}) {
  const [pickingPerson, setPickingPerson] = useState(false);
  const [editingDates, setEditingDates] = useState(false);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Chip
          icon="person-outline"
          label={person?.name ?? "All staff"}
          active={!!person}
          onPress={() => setPickingPerson(true)}
          onClear={person ? () => onPerson(null) : undefined}
          accessibilityLabel={`Staff filter: ${person?.name ?? "all staff"}. Tap to change`}
        />
        <Chip
          icon="calendar-outline"
          label={range ? chipLabel(range) : "Choose dates"}
          active={!!range}
          onPress={() => setEditingDates((v) => !v)}
          onClear={range ? () => onRange(null) : undefined}
          accessibilityLabel={`Date filter: ${range ? rangeLabel(range) : "none"}. Tap to change`}
        />
      </View>
      {editingDates ? (
        <DatePanel
          initial={range}
          onApply={(r) => {
            onRange(r);
            setEditingDates(false);
          }}
          onClose={() => setEditingDates(false)}
        />
      ) : null}
      {pickingPerson ? (
        <PersonSheet
          selected={person?.id ?? null}
          onPick={(p) => {
            onPerson(p);
            setPickingPerson(false);
          }}
          onClose={() => setPickingPerson(false)}
        />
      ) : null}
    </View>
  );
}

function Chip({ icon, label, active, onPress, onClear, accessibilityLabel }: { icon: "person-outline" | "calendar-outline"; label: string; active: boolean; onPress: () => void; onClear?: () => void; accessibilityLabel: string }) {
  return (
    <View style={[styles.chip, active && styles.chipOn]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.chipMain}>
        <Ionicons name={icon} size={16} color={active ? colors.primary : colors.muted} />
        <Text style={[styles.chipText, active && { color: colors.primary }]} numberOfLines={1}>
          {label}
        </Text>
        {!onClear ? <Ionicons name="chevron-down" size={14} color={colors.muted} /> : null}
      </Pressable>
      {onClear ? (
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear filter" style={styles.clear}>
          <Ionicons name="close-circle" size={18} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

function DatePanel({ initial, onApply, onClose }: { initial: DateRange | null; onApply: (r: DateRange) => void; onClose: () => void }) {
  const today = todayIso();
  const [from, setFrom] = useState(initial?.from ?? addDays(today, -6));
  const [to, setTo] = useState(initial?.to ?? today);
  const [error, setError] = useState<string | null>(null);

  function apply(r: DateRange) {
    if (!isValidIso(r.from) || !isValidIso(r.to)) return setError("Enter both dates as YYYY-MM-DD.");
    if (r.from > r.to) return setError("The start date must not be after the end date.");
    onApply(r);
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.panelNote}>Dates are the dates of the expenses.</Text>
      <View style={styles.quick}>
        {[
          ["Today", 0],
          ["Last 7 days", 6],
          ["Last 30 days", 29],
        ].map(([label, back]) => (
          <Pressable key={label as string} onPress={() => apply({ from: addDays(today, -(back as number)), to: today })} accessibilityRole="button" style={styles.quickChip}>
            <Text style={styles.quickText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <DateField label="From" value={from} onChange={setFrom} maximumDate={isoToLocalDate(today)} />
      <DateField label="To" value={to} onChange={setTo} maximumDate={isoToLocalDate(today)} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.panelActions}>
        <Pressable onPress={onClose} accessibilityRole="button" style={[styles.panelBtn, styles.panelCancel]}>
          <Text style={[styles.panelBtnText, { color: colors.muted }]}>Cancel</Text>
        </Pressable>
        <Pressable onPress={() => apply({ from, to })} accessibilityRole="button" style={[styles.panelBtn, { backgroundColor: colors.primary }]}>
          <Text style={[styles.panelBtnText, { color: colors.white }]}>Apply</Text>
        </Pressable>
      </View>
    </View>
  );
}

// A bottom sheet with everyone, searchable, to pick one person (or all staff).
function PersonSheet({ selected, onPick, onClose }: { selected: string | null; onPick: (p: PersonFilter | null) => void; onClose: () => void }) {
  const [search, setSearch] = useState("");
  const staff = useStaffList("", "ALL");
  const { bottom } = useSafeAreaInsets();
  const q = search.trim().toLowerCase();
  const people = (staff.data?.items ?? []).filter((s) => !q || s.name.toLowerCase().includes(q) || s.designation.toLowerCase().includes(q));

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: 20 + bottom }]}>
        <Text style={styles.sheetTitle}>Show expenses of</Text>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search staff" placeholderTextColor={colors.muted} accessibilityLabel="Search staff" style={styles.search} />
        {staff.isLoading ? <ActivityIndicator color={colors.primary} style={{ margin: 16 }} /> : null}
        <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
          {!q ? (
            <Pressable onPress={() => onPick(null)} accessibilityRole="button" style={styles.option}>
              <Text style={[styles.optionText, { fontWeight: font.weight.semibold }]}>All staff</Text>
              {selected === null ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          ) : null}
          {people.map((s) => (
            <Pressable key={s.id} onPress={() => onPick({ id: s.id, name: s.name })} accessibilityRole="button" accessibilityLabel={s.name} style={styles.option}>
              <Avatar name={s.name} size={32} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.optionText}>{s.name}</Text>
                <Text style={styles.optionSub}>{s.status === "INACTIVE" ? `${s.designation} · Inactive` : s.designation}</Text>
              </View>
              {selected === s.id ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          ))}
          {staff.data && people.length === 0 ? <Text style={styles.optionSub}>No one matches.</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 16, paddingBottom: 10 },
  row: { flexDirection: "row", gap: 10 },
  chip: { flex: 1, flexDirection: "row", alignItems: "center", minHeight: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, paddingLeft: 12, paddingRight: 6 },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  chipMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 },
  chipText: { flexShrink: 1, fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  clear: { paddingLeft: 4, paddingRight: 2 },
  panel: { marginTop: 10, backgroundColor: colors.bg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12 },
  panelNote: { fontSize: font.size.xs, color: colors.muted, marginBottom: 8 },
  quick: { flexDirection: "row", gap: 8, marginBottom: 12 },
  quickChip: { paddingHorizontal: 12, minHeight: 36, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  quickText: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.primary },
  error: { color: colors.danger, fontSize: font.size.xs, marginBottom: 8 },
  panelActions: { flexDirection: "row", gap: 10 },
  panelBtn: { flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  panelCancel: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  panelBtnText: { fontWeight: font.weight.semibold, fontSize: font.size.sm },
  backdrop: { flex: 1, backgroundColor: "rgba(15,27,45,0.45)" },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  sheetTitle: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text, marginBottom: 10 },
  search: { backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 44, fontSize: font.size.md, color: colors.text, marginBottom: 6 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.border },
  optionText: { fontSize: font.size.md, color: colors.text },
  optionSub: { fontSize: font.size.xs, color: colors.muted },
});
