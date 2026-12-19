import { useState } from "react";
import { Alert, KeyboardAvoidingView, ScrollView, Text, View } from "react-native";
import { api, type ApiUser } from "../api/client";
import { Button } from "../components/Button";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextField } from "../components/TextField";
import { useAuth } from "../store/auth";
import { colors } from "../theme/theme";
import { goBack } from "../lib/nav";

// The admin's own details. The mobile number is the sign-in ID, so changing it asks for the current password.
export default function EditProfile() {
  const user = useAuth((s) => s.user);
  const [name, setName] = useState(user?.name ?? "");
  const [mobile, setMobile] = useState(user?.mobile ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!user) return null;

  const mobileDigits = mobile.replace(/\D/g, "").slice(-10);
  const mobileChanged = mobileDigits !== user.mobile;
  const nameChanged = name.trim() !== user.name;
  const changed = mobileChanged || nameChanged;

  async function save() {
    if (saving || !user) return;
    if (name.trim().length < 2) return setError("Enter your full name.");
    if (!/^[6-9]\d{9}$/.test(mobileDigits)) return setError("Enter a valid 10-digit mobile number.");
    if (mobileChanged && !password) return setError("Enter your current password to change the mobile number.");
    setError(null);
    setSaving(true);
    try {
      const updated = await api<ApiUser>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          ...(nameChanged ? { name: name.trim() } : {}),
          ...(mobileChanged ? { mobile: mobileDigits, currentPassword: password } : {}),
        }),
      });
      useAuth.setState({ user: updated });
      Alert.alert("Saved", mobileChanged ? "Use your new mobile number the next time you sign in." : "Your details were updated.");
      goBack("/more");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your details.");
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Edit my details" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <TextField label="Full name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" autoComplete="name" />
          <TextField
            label="Mobile number"
            prefix="+91"
            value={mobile}
            onChangeText={(v) => setMobile(v.replace(/[^\d ]/g, "").slice(0, 11))}
            keyboardType="number-pad"
            autoComplete="tel"
          />
          {mobileChanged ? (
            <TextField
              label="Current password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
            />
          ) : null}
          {error ? (
            <View style={{ backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 12 }} accessibilityLiveRegion="polite">
              <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text>
            </View>
          ) : null}
          <Button label="Save" onPress={save} loading={saving} disabled={!changed} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
