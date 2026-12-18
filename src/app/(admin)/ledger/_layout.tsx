import { Stack } from "expo-router";

// The ledger summary, a person's ledger, the add-entry form and the advance requests all live inside the Ledger tab.
export default function LedgerStack() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
