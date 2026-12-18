import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextField } from "../components/TextField";
import { useAuth } from "../store/auth";
import { colors } from "../theme/theme";

export default function ChangePassword() {
  const signOut = useAuth((s) => s.signOut);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    if (next.length < 8) return setError("The new password must be at least 8 characters.");
    if (next !== confirm) return setError("The two new passwords do not match.");
    if (next === current) return setError("Choose a password different from the current one.");
    setError(null);
    setSaving(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      // The server signs out every session after a password change, so sign in again with the new one.
      await signOut();
      Alert.alert("Password changed", "Please sign in with your new password.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the password.");
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Change password" />
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <TextField label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
        <TextField label="New password" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
        <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
        {error ? (
          <View style={{ backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 }} accessibilityLiveRegion="polite">
            <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text>
          </View>
        ) : null}
        <Button label="Change password" onPress={save} loading={saving} disabled={!current || !next || !confirm} />
      </ScrollView>
    </View>
  );
}
