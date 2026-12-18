import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { usePunch } from "../api/attendance";
import { Button } from "../components/Button";
import { ScreenHeader } from "../components/ScreenHeader";
import { getPlaceName, getPunchPosition, requestLocationPermission, getLocationAccess, type Fix } from "../lib/location";
import { colors, font, radius } from "../theme/theme";

// Small on purpose: enough to recognise a face, about 25 KB to store.
const PHOTO_WIDTH = 400;

type Spot =
  | { state: "finding" }
  | { state: "ready"; fix: Fix; place: string | null }
  | { state: "blocked" } // permission refused
  | { state: "failed" }; // allowed, but no position

// Finds out where the phone is while the camera is open, so the person sees the place that will be saved.
function useSpot(enabled: boolean) {
  const [spot, setSpot] = useState<Spot>({ state: "finding" });
  const running = useRef(false);
  const spotRef = useRef(spot);
  spotRef.current = spot;

  const find = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setSpot({ state: "finding" });
    if (!(await requestLocationPermission())) setSpot({ state: "blocked" });
    else {
      const fix = await getPunchPosition();
      if (!fix) setSpot({ state: "failed" });
      else {
        setSpot({ state: "ready", fix, place: null });
        const place = await getPlaceName(fix);
        setSpot({ state: "ready", fix, place });
      }
    }
    running.current = false;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void find();
    // Coming back from the phone's settings: try again.
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active" || spotRef.current.state === "ready") return;
      void getLocationAccess().then((a) => a === "granted" && void find());
    });
    return () => sub.remove();
  }, [enabled, find]);

  return { spot, find };
}

// Check in or check out: take a selfie, and that is the punch. The photo and the place go to the admin.
export default function Punch() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const out = kind === "out";
  const punch = usePunch(out ? "check-out" : "check-in");
  const [permission, askPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [shot, setShot] = useState<string | null>(null); // the picture just taken, shown while it is sent
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asked = useRef(false);
  // Location is asked for only after the camera, so two permission boxes never appear at once.
  const { spot, find } = useSpot(!!permission?.granted);

  useEffect(() => {
    if (!permission || permission.granted || !permission.canAskAgain || asked.current) return;
    asked.current = true;
    void askPermission();
  }, [permission, askPermission]);

  const label = out ? "check out" : "check in";

  async function take() {
    if (!camera.current || busy || spot.state !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      // Read the position again at the moment of the photo; the one on screen is the fallback.
      const atShot = getPunchPosition(4_000);
      const picture = await camera.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      setShot(picture.uri);
      const resized = await ImageManipulator.manipulate(picture.uri).resize({ width: PHOTO_WIDTH }).renderAsync();
      const small = await resized.saveAsync({ format: SaveFormat.JPEG, compress: 0.5, base64: true });
      if (!small.base64) throw new Error("The photo could not be prepared. Please try again.");
      const fix = (await atShot) ?? spot.fix;
      const place = (await getPlaceName(fix)) ?? spot.place;
      await punch.mutateAsync({ photo: small.base64, lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM, place });
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (e) {
      setShot(null);
      setBusy(false);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  }

  const openSettings = () => void Linking.openSettings();

  return (
    <View style={styles.page}>
      <ScreenHeader title={out ? "Check out" : "Check in"} />
      <View style={styles.body}>
        {!permission ? (
          <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
        ) : !permission.granted ? (
          <View style={styles.message}>
            <Ionicons name="camera-outline" size={40} color={colors.muted} />
            <Text style={styles.messageTitle}>Allow the camera</Text>
            <Text style={styles.messageBody}>Your photo is needed to {label}.</Text>
            <Button
              label={permission.canAskAgain || Platform.OS === "web" ? "Allow camera" : "Open phone settings"}
              onPress={() => (permission.canAskAgain || Platform.OS === "web" ? void askPermission() : openSettings())}
              style={{ marginTop: 16, alignSelf: "stretch" }}
            />
          </View>
        ) : (
          <>
            <View style={styles.cameraBox}>
              <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="front" onCameraReady={() => setCameraReady(true)} />
              {shot ? <Image source={{ uri: shot }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
            </View>

            <View style={styles.spot} accessibilityLiveRegion="polite">
              {spot.state === "finding" ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Ionicons name="location-outline" size={20} color={spot.state === "ready" ? colors.success : colors.warning} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.spotText}>
                  {spot.state === "finding"
                    ? "Getting your location…"
                    : spot.state === "ready"
                      ? (spot.place ?? `${spot.fix.lat.toFixed(5)}, ${spot.fix.lng.toFixed(5)}`)
                      : spot.state === "blocked"
                        ? `Location is not allowed. It is needed to ${label}.`
                        : "Could not get your location. Turn location on, or move near a window."}
                </Text>
                {spot.state === "ready" && spot.fix.accuracyM != null ? (
                  <Text style={styles.spotSub}>Accurate to about {Math.round(spot.fix.accuracyM)} m</Text>
                ) : null}
              </View>
              {spot.state === "blocked" || spot.state === "failed" ? (
                <Pressable onPress={() => void find()} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.link}>Try again</Text>
                </Pressable>
              ) : null}
            </View>
            {spot.state === "blocked" && Platform.OS !== "web" ? (
              <Button label="Open phone settings" variant="outline" onPress={openSettings} style={{ marginBottom: 10 }} />
            ) : null}

            {error ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={{ color: colors.danger, fontSize: font.size.sm }}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.notice}>
              Your photo and location are saved with your attendance for your admin. Photos are deleted after 60 days.
              {out ? " After checking out you cannot check in again today." : ""}
            </Text>
            <Button
              label={out ? "Take photo and check out" : "Take photo and check in"}
              onPress={() => void take()}
              loading={busy}
              disabled={!cameraReady || spot.state !== "ready"}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: 16 },
  cameraBox: { flex: 1, borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#0F1B2D" },
  spot: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, marginTop: 12, marginBottom: 10, minHeight: 52 },
  spotText: { fontSize: font.size.sm, color: colors.text },
  spotSub: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  link: { color: colors.primary, fontSize: font.size.sm, fontWeight: font.weight.semibold },
  error: { backgroundColor: colors.dangerSoft, padding: 12, borderRadius: 8, marginBottom: 10 },
  notice: { fontSize: font.size.xs, color: colors.muted, marginBottom: 10 },
  message: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  messageTitle: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text, marginTop: 12 },
  messageBody: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, textAlign: "center" },
});
