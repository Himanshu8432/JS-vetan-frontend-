import "../i18n";
import { focusManager, MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, AppState, Platform, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { openFromNotification, PUSH_SUPPORTED, registerForPush } from "../features/notifications/push";
import { useAuth } from "../store/auth";
import { colors } from "../theme/theme";

const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
  // Almost anything a person does (a decision, a request, a payment) changes the dashboard and the notifications.
  mutationCache: new MutationCache({
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  }),
});

export default function RootLayout() {
  const { user, ready, hydrate } = useAuth();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // On a phone, "the app came back to the front" is not a browser focus event. Tell the query cache, so lists and the
  // notification badge refresh when someone opens the app again.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
    return () => sub.remove();
  }, []);

  // Once someone is signed in on a phone, it can receive alerts and tapping one opens its screen.
  useEffect(() => {
    if (!PUSH_SUPPORTED || !user) return;
    void registerForPush();
    // Started the app by tapping an alert while it was closed.
    openFromNotification(Notifications.getLastNotificationResponse(), user.role);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => openFromNotification(r, user.role));
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a different person (or role) needs this again
  }, [user?.id, user?.role]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary }}>
        <ActivityIndicator color={colors.white} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="auto" />
        <RootStack role={user?.role} />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

// Its own component because the safe area insets can only be read inside SafeAreaProvider.
function RootStack({ role }: { role: "ADMIN" | "STAFF" | undefined }) {
  const { bottom } = useSafeAreaInsets();
  // Full-screen pages must stop above Android's Back / Home / Recents buttons, or their last button is hidden.
  // The two tab groups are left alone: their tab bar already makes that space.
  const tabs = { contentStyle: { backgroundColor: colors.bg } };

  // Each group is only reachable by the right role. The API enforces the same rules on the server.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg, paddingBottom: bottom } }}>
      <Stack.Protected guard={!role}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={role === "ADMIN"}>
        <Stack.Screen name="(admin)" options={tabs} />
      </Stack.Protected>
      <Stack.Protected guard={role === "STAFF"}>
        <Stack.Screen name="(staff)" options={tabs} />
        <Stack.Screen name="punch" />
        <Stack.Screen name="leave" />
        <Stack.Screen name="advance" />
        <Stack.Screen name="expense" />
        <Stack.Screen name="approvals" />
        <Stack.Screen name="team-attendance" />
        <Stack.Screen name="team-leave" />
        <Stack.Screen name="team-photos" />
        <Stack.Screen name="tasks" />
        <Stack.Screen name="holidays" />
      </Stack.Protected>
      <Stack.Protected guard={!!role}>
        <Stack.Screen name="change-password" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="notifications" />
      </Stack.Protected>
    </Stack>
  );
}
