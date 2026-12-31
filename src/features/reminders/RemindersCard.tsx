import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { TimeField } from "../../components/TimeField";
import { confirmAction } from "../../lib/confirm";
import { useAuth } from "../../store/auth";
import { colors, font, radius } from "../../theme/theme";
import { applyReminders, askPermission, DEFAULT_LABEL, formatClock, loadReminders, parseClock, REMINDERS_SUPPORTED, saveReminders, sortReminders, type Reminder } from "./reminders";

// Daily alerts the person sets for themselves, for example to remember to check out. Staff Profile tab.
export function RemindersCard() {
  const userId = useAuth((s) => s.user?.id);
  const [list, setList] = useState<Reminder[]>([]);
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState("18:00");
  const [label, setLabel] = useState(DEFAULT_LABEL);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Load what was saved and make sure the phone is still scheduled for it (a reinstall or a cleared schedule is healed here).
  useEffect(() => {
    if (!userId) return;
    void loadReminders(userId).then((l) => {
      setList(l);
      void applyReminders(l).catch(() => undefined);
    });
  }, [userId]);

  const commit = useCallback(
    async (next: Reminder[]) => {
      if (!userId) return;
      const sorted = sortReminders(next);
      setList(sorted);
      await saveReminders(userId, sorted);
      await applyReminders(sorted);
    },
    [userId],
  );

  function openAdd() {
    setTime("18:00");
    setLabel(DEFAULT_LABEL);
    setError(null);
    setAdding(true);
  }

  async function save() {
    const t = parseClock(time);
    if (!t) return setError("Enter a time like 18:30.");
    if (!label.trim()) return setError("Write what the reminder should say.");
    if (list.some((r) => r.hour === t.hour && r.minute === t.minute)) return setError("You already have a reminder at that time.");
    if (!(await askPermission())) {
      setAdding(false);
      setNotice("Notifications are turned off for Vetan. Turn them on in your phone's settings, then add the reminder again.");
      return;
    }
    setNotice(null);
    setAdding(false);
    await commit([...list, { id: `${Date.now()}`, hour: t.hour, minute: t.minute, label: label.trim(), enabled: true }]);
  }

  async function toggle(r: Reminder, on: boolean) {
    if (on && !(await askPermission())) {
      setNotice("Notifications are turned off for Vetan. Turn them on in your phone's settings.");
      return;
    }
    setNotice(null);
    await commit(list.map((x) => (x.id === r.id ? { ...x, enabled: on } : x)));
  }

  function remove(r: Reminder) {
    confirmAction({
      title: "Delete this reminder?",
      message: `${formatClock(r.hour, r.minute)} · ${r.label}`,
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: () => void commit(list.filter((x) => x.id !== r.id)),
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <Ionicons name="alarm-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Reminders</Text>
          <Text style={styles.sub}>An alarm every day at the time you choose, for example to remember to check out. It rings even on silent.</Text>
        </View>
      </View>

      {!REMINDERS_SUPPORTED ? <Text style={styles.note}>Reminders work in the phone app.</Text> : null}
      {notice ? <Text style={styles.warn}>{notice}</Text> : null}

      {list.map((r) => (
        <View key={r.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.time, !r.enabled && { color: colors.muted }]}>{formatClock(r.hour, r.minute)}</Text>
            <Text style={styles.label} numberOfLines={2}>
              {r.label} · every day
            </Text>
          </View>
          <Switch
            value={r.enabled}
            onValueChange={(v) => void toggle(r, v)}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel={`Reminder at ${formatClock(r.hour, r.minute)}`}
          />
          <Pressable onPress={() => remove(r)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete reminder at ${formatClock(r.hour, r.minute)}`} style={styles.del}>
            <Ionicons name="trash-outline" size={20} color={colors.muted} />
          </Pressable>
        </View>
      ))}

      {REMINDERS_SUPPORTED ? <Button label="Add reminder" variant="outline" onPress={openAdd} style={{ marginTop: 12 }} /> : null}

      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAdding(false)} accessibilityLabel="Close">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>New reminder</Text>
            <Text style={styles.sheetSub}>It repeats every day at this time.</Text>
            <TimeField label="Time" value={time} onChange={(v) => { setError(null); setTime(v); }} />
            <TextField label="Message" value={label} onChangeText={(v) => { setError(null); setLabel(v); }} maxLength={80} error={error} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button label="Cancel" variant="outline" onPress={() => setAdding(false)} style={{ flex: 1 }} />
              <Button label="Save" onPress={() => void save()} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 16 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  note: { fontSize: font.size.sm, color: colors.muted, marginTop: 10 },
  warn: { fontSize: font.size.sm, color: colors.danger, backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 10, marginTop: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12 },
  time: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  label: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  del: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 20 },
  sheet: { width: "100%", maxWidth: 380, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16 },
  sheetTitle: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  sheetSub: { fontSize: font.size.sm, color: colors.muted, marginTop: 2, marginBottom: 14 },
});
