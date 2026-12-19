import { Ionicons } from "@expo/vector-icons";
import { type ComponentRef, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { useAuth } from "../store/auth";
import { colors, font, radius } from "../theme/theme";

const HERO_PHOTO = require("../../assets/login-hero.jpg");
const LOGO_MARK = require("../../assets/logo-mark-white.png");

type Role = "ADMIN" | "STAFF";

export default function SignIn() {
  const { t } = useTranslation();
  const signIn = useAuth((s) => s.signIn);
  const [role, setRole] = useState<Role>("ADMIN");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Keep the field being typed in above the keyboard (the sheet is taller than the space left).
  const keepInView = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);

  const mobileDigits = mobile.replace(/\D/g, "");
  const canSubmit = mobileDigits.length === 10 && password.length > 0;

  async function submit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError(null);
    try {
      await signIn(mobileDigits, password, role);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ImageBackground source={HERO_PHOTO} resizeMode="cover" style={styles.heroPhoto} accessibilityIgnoresInvertColors>
            <View style={styles.heroTint} />
            <View style={styles.hero}>
              <Image source={LOGO_MARK} style={styles.logoMark} accessibilityLabel="Vetan" />
              <Text style={styles.brand}>VETAN</Text>
              <Text style={styles.slogan}>{t("appSlogan")}</Text>
            </View>
          </ImageBackground>

          <View style={styles.sheet}>
            <Text style={styles.heading}>{t("signIn")}</Text>
            <Text style={styles.sub}>{t("chooseHow")}</Text>

            <View style={styles.toggle} accessibilityRole="tablist">
              {(["ADMIN", "STAFF"] as const).map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: role === r }}
                  onPress={() => setRole(r)}
                  style={[styles.toggleItem, role === r && styles.toggleActive]}
                >
                  <Text style={[styles.toggleText, role === r && styles.toggleTextActive]}>
                    {r === "ADMIN" ? t("admin") : t("staff")}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>{t("mobileNumber")}</Text>
            <View style={styles.field}>
              <Text style={styles.prefix}>+91</Text>
              <View style={styles.divider} />
              <TextInput
                style={styles.input}
                value={mobile}
                onChangeText={(v) => setMobile(v.replace(/[^\d ]/g, "").slice(0, 11))}
                placeholder="98765 43210"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                onFocus={keepInView}
                accessibilityLabel={t("mobileNumber")}
              />
            </View>

            <Text style={styles.label}>{t("password")}</Text>
            <View style={styles.field}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                onFocus={keepInView}
                onSubmitEditing={submit}
                accessibilityLabel={t("password")}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
              >
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={colors.muted} />
              </Pressable>
            </View>

            <Pressable onPress={() => Alert.alert(t("forgotPassword"), t("forgotPasswordHelp"))} style={styles.forgot}>
              <Text style={styles.forgotText}>{t("forgotPassword")}</Text>
            </Pressable>

            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            <Button label={t("signIn")} onPress={submit} loading={loading} disabled={!canSubmit} />

            <Text style={styles.note}>{t("noSignUp")}</Text>
            <View style={styles.footer}>
              <Ionicons name="lock-closed-outline" size={12} color={colors.muted} />
              <Text style={styles.footerText}>{t("privacyNote")}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1 },
  // The photo sits behind the blue: the tint keeps the logo and text readable and the screen on-brand.
  heroPhoto: { backgroundColor: colors.primary },
  heroTint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(11,74,158,0.80)" },
  hero: { padding: 28, paddingTop: 40, paddingBottom: 64 },
  logoMark: { width: 68, height: 88, resizeMode: "contain", marginBottom: 14 },
  brand: { color: colors.white, fontSize: font.size.xl, fontWeight: font.weight.bold, letterSpacing: 7 },
  slogan: { color: "rgba(255,255,255,0.9)", fontSize: 11, fontWeight: "600", letterSpacing: 2.6, marginTop: 4 },
  sheet: {
    marginTop: -28,
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
  },
  heading: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text },
  sub: { fontSize: font.size.sm, color: colors.muted, marginTop: 4, marginBottom: 18 },
  toggle: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  toggleItem: { flex: 1, paddingVertical: 11, alignItems: "center", borderRadius: radius.sm },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.muted },
  toggleTextActive: { color: colors.white },
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6, marginTop: 6 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  prefix: { fontSize: font.size.md, color: colors.text, fontWeight: font.weight.medium },
  divider: { width: 1, height: 22, backgroundColor: colors.border, marginHorizontal: 12 },
  input: { flex: 1, fontSize: font.size.md, color: colors.text, paddingVertical: 12 },
  forgot: { alignSelf: "flex-end", paddingVertical: 12 },
  forgotText: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: radius.sm,
    fontSize: font.size.sm,
    marginBottom: 12,
  },
  note: { textAlign: "center", color: colors.muted, fontSize: font.size.sm, marginTop: 18, paddingHorizontal: 12 },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 22 },
  footerText: { color: colors.muted, fontSize: font.size.xs },
});
