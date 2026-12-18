import { Ionicons } from "@expo/vector-icons";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, font } from "../theme/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Height of the tab bar itself, without the space Android keeps for its Back / Home / Recents buttons.
const TAB_BAR_HEIGHT = 68;
const TAB_BAR_PADDING = 6;

// Shared bottom tab bar look for both the admin and staff apps (matches the mockups).
export function useTabScreenOptions() {
  // The app draws behind Android's buttons, so the bar must grow by their height or it ends up underneath them.
  // A fixed height or paddingBottom here replaces the navigator's own allowance, so both add the inset again.
  const { bottom } = useSafeAreaInsets();  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelStyle: { fontSize: font.size.xs, fontWeight: "500" as const },
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      height: TAB_BAR_HEIGHT + bottom,
      paddingTop: TAB_BAR_PADDING,
      paddingBottom: TAB_BAR_PADDING + bottom,
    },
  };
}

export const tabIcon =
  (active: IconName, inactive: IconName) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={focused ? active : inactive} size={22} color={color as string} />
  );
