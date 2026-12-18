import { Alert, Platform } from "react-native";

// Ask "are you sure?" on both Android and the web preview (Alert buttons do not work on web).
export function confirmAction(opts: {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${opts.title}\n\n${opts.message}`)) opts.onConfirm();
    return;
  }
  Alert.alert(opts.title, opts.message, [
    { text: "Cancel", style: "cancel" },
    { text: opts.confirmLabel, style: opts.destructive ? "destructive" : "default", onPress: opts.onConfirm },
  ]);
}
