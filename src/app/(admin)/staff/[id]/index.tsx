import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useDeleteStaff, useResetPassword, useStaffMember, useUpdateStaff } from "../../../../api/staff";
import { Avatar } from "../../../../components/Avatar";
import { Button } from "../../../../components/Button";
import { ScreenHeader } from "../../../../components/ScreenHeader";
import { StatusPill } from "../../../../components/StatusPill";
import { TempPasswordModal } from "../../../../components/TempPasswordModal";
import { BankIdCard } from "../../../../features/staff/BankIdCard";
import { confirmAction } from "../../../../lib/confirm";
import { ago, mapsUrl } from "../../../../features/location/format";
import { STATUS_META } from "../../../../lib/attendanceStyle";
import { formatDate, formatDayLong, weekdayShort } from "../../../../lib/date";
import { formatInr, formatMobile } from "../../../../lib/format";
import { colors, font, radius } from "../../../../theme/theme";
import { goBack } from "../../../../lib/nav";

export default function StaffProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: s, isLoading, error, refetch } = useStaffMember(id);
  const update = useUpdateStaff(id);
  const reset = useResetPassword(id);
  const remove = useDeleteStaff(id);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Staff Profile" />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }

  if (!s) {
    return (
      <View style={styles.page}>
        <ScreenHeader title="Staff Profile" />
        <View style={{ padding: 32, alignItems: "center" }}>
          <Text style={styles.sectionLabel}>{error?.message ?? "Staff member not found."}</Text>
          <Button label="Try again" onPress={() => refetch()} variant="outline" style={{ marginTop: 12 }} />
        </View>
      </View>
    );
  }

  const inactive = s.status === "INACTIVE";
  const details: [string, string][] = [
    ["Employee ID", s.employeeCode],
    ["Mobile", `+91 ${formatMobile(s.mobile)}`],
    ["Team / site", s.team ?? "—"],
    ["Joined", formatDate(s.joinedOn)],
    ["Address", s.address ?? "—"],
  ];

  return (
    <View style={styles.page}>
      <ScreenHeader
        title="Staff Profile"
        right={
          <Pressable onPress={() => router.push(`/staff/${s.id}/edit`)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Edit staff">
            <Ionicons name="create-outline" size={22} color={colors.text} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={styles.hero}>
          <Avatar name={s.name} size={80} />
          <Text style={styles.name}>{s.name}</Text>
          <Text style={styles.sub}>
            {s.designation}
            {s.team ? ` · ${s.team}` : ""}
          </Text>
          <View style={styles.pills}>
            <StatusPill label={inactive ? "Inactive" : "Active"} tone={inactive ? "neutral" : "success"} />
            {s.isSubAdmin ? <StatusPill label="Sub admin" tone="warning" /> : null}
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:+91${s.mobile}`)} accessibilityRole="button" accessibilityLabel={`Call ${s.name}`}>
              <Ionicons name="call-outline" size={16} color={colors.primary} />
              <Text style={styles.actionText}>Call</Text>
            </Pressable>
            <Pressable
              style={styles.action}
              onPress={() => Linking.openURL(`https://wa.me/91${s.mobile}`)}
              accessibilityRole="button"
              accessibilityLabel={`Message ${s.name} on WhatsApp`}
            >
              <Ionicons name="chatbubble-outline" size={16} color={colors.primary} />
              <Text style={styles.actionText}>Message</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatInr(s.payType === "DAILY" ? s.dailyWagePaise : s.monthlySalaryPaise)}</Text>
            <Text style={styles.statLabel}>{s.payType === "DAILY" ? "Wage per day" : "Monthly salary"}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{s.attendance.percent === null ? "–" : `${s.attendance.percent}%`}</Text>
            <Text style={styles.statLabel}>Attendance this month</Text>
          </View>
        </View>

        <Pressable
          style={styles.dueRow}
          onPress={() => router.push(`/ledger/${s.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Advance due ${formatInr(s.advanceDuePaise)}. Open ledger`}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.statLabel}>Advance due</Text>
            <Text style={[styles.statValue, s.advanceDuePaise > 0 && { color: colors.warning }]}>{formatInr(s.advanceDuePaise)}</Text>
          </View>
          <Text style={styles.dueLink}>Ledger</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </Pressable>

        <Text style={styles.sectionLabel}>THIS WEEK</Text>
        <View style={[styles.card, styles.week]}>
          {s.attendance.week.map((d) => {
            const meta = d.status ? STATUS_META[d.status] : null;
            const future = d.date > s.attendance.today;
            return (
              <View key={d.date} style={styles.weekDay} accessible accessibilityLabel={`${formatDayLong(d.date)}: ${meta?.label ?? (future ? "upcoming" : "not marked")}`}>
                <Text style={styles.weekName}>{weekdayShort(d.date).charAt(0)}</Text>
                <View style={[styles.weekDot, { backgroundColor: meta ? meta.bg : "transparent", borderColor: meta ? meta.bg : colors.border, opacity: future ? 0.5 : 1 }]}>
                  {meta ? <Text style={{ color: meta.fg, fontWeight: font.weight.bold, fontSize: font.size.xs }}>{meta.short}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>LAST KNOWN LOCATION</Text>
        <View style={[styles.card, styles.locRow]}>
          <Ionicons name="location-outline" size={20} color={colors.primary} />
          {s.location.position ? (
            <>
              <Text style={styles.locText}>
                Seen {ago(s.location.position.at)}
                {s.location.position.source === "check-in" ? " (at check-in)" : ""}
              </Text>
              <Pressable
                onPress={() => void Linking.openURL(mapsUrl(s.location.position!.lat, s.location.position!.lng))}
                hitSlop={10}
                accessibilityRole="link"
                accessibilityLabel="Open location in Maps"
              >
                <Text style={styles.dueLink}>Open in Maps</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.locText}>No location yet today.</Text>
          )}
        </View>

        <Text style={styles.sectionLabel}>DETAILS</Text>
        <View style={styles.card}>
          {details.map(([k, v], i) => (
            <View key={k} style={[styles.row, i > 0 && styles.rowBorder]}>
              <Text style={styles.key}>{k}</Text>
              <Text style={styles.value}>{v}</Text>
            </View>
          ))}
        </View>

        <BankIdCard staff={s} />

        {actionError ? (
          <View style={styles.error} accessibilityLiveRegion="polite">
            <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{actionError}</Text>
          </View>
        ) : null}

        {!inactive ? (
          <Button
            label={s.isSubAdmin ? "Remove as sub admin" : "Make sub admin"}
            variant="outline"
            loading={update.isPending}
            style={{ marginTop: 20 }}
            onPress={() =>
              confirmAction({
                title: s.isSubAdmin ? "Remove as sub admin?" : "Make this person a sub admin?",
                message: s.isSubAdmin
                  ? `${s.name} will no longer approve claims. If there is no other sub admin, claims come straight to you.`
                  : `Other staff's expense claims will go to ${s.name} first. You see a claim only after it is approved there.`,
                confirmLabel: s.isSubAdmin ? "Remove" : "Make sub admin",
                onConfirm: () => run(() => update.mutateAsync({ isSubAdmin: !s.isSubAdmin })),
              })
            }
          />
        ) : null}

        <Button
          label="Reset password"
          variant="outline"
          loading={reset.isPending}
          style={{ marginTop: 10 }}
          onPress={() =>
            confirmAction({
              title: "Reset password?",
              message: `${s.name} will be signed out and need the new temporary password to sign in.`,
              confirmLabel: "Reset",
              onConfirm: () => run(async () => setTempPassword((await reset.mutateAsync()).temporaryPassword)),
            })
          }
        />
        <Button
          label={inactive ? "Reactivate staff" : "Deactivate staff"}
          variant={inactive ? "outline" : "danger-soft"}
          loading={update.isPending}
          style={{ marginTop: 10 }}
          onPress={() =>
            confirmAction({
              title: inactive ? "Reactivate this person?" : "Deactivate this person?",
              message: inactive
                ? `${s.name} will be able to sign in again.`
                : `${s.name} will be signed out and can no longer sign in. Their records are kept.`,
              confirmLabel: inactive ? "Reactivate" : "Deactivate",
              destructive: !inactive,
              onConfirm: () => run(() => update.mutateAsync({ status: inactive ? "ACTIVE" : "INACTIVE" })),
            })
          }
        />
        <Button
          label="Delete staff"
          variant="danger-soft"
          loading={remove.isPending}
          style={{ marginTop: 10 }}
          onPress={() =>
            confirmAction({
              title: `Delete ${s.name}?`,
              message: `This permanently deletes ${s.name} and all of their attendance, advances, expenses and salary records. It cannot be undone.\n\nTo keep the records, choose Deactivate instead.`,
              confirmLabel: "Delete",
              destructive: true,
              onConfirm: () =>
                run(async () => {
                  await remove.mutateAsync();
                  goBack("/staff");
                }),
            })
          }
        />
      </ScrollView>

      <TempPasswordModal visible={!!tempPassword} name={s.name} mobile={s.mobile} password={tempPassword ?? ""} onDone={() => setTempPassword(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  hero: { alignItems: "center", paddingVertical: 8, marginBottom: 12 },
  name: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginTop: 10 },
  sub: { fontSize: font.size.sm, color: colors.muted, marginTop: 2 },
  pills: { flexDirection: "row", gap: 8, marginTop: 8 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
  action: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  actionText: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  week: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, marginBottom: 18 },
  weekDay: { alignItems: "center", gap: 6 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, marginBottom: 18 },
  locText: { flex: 1, fontSize: font.size.sm, color: colors.text },
  weekName: { fontSize: font.size.xs, color: colors.muted },
  weekDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", gap: 10, marginBottom: 10 },
  dueRow: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 18 },
  dueLink: { color: colors.primary, fontWeight: font.weight.semibold, fontSize: font.size.sm },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, alignItems: "center" },
  statValue: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  statLabel: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  sectionLabel: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 13, gap: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  key: { fontSize: font.size.sm, color: colors.muted },
  value: { fontSize: font.size.sm, color: colors.text, fontWeight: font.weight.semibold, flexShrink: 1, textAlign: "right" },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginTop: 16 },
});
