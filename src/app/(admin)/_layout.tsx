import { Tabs } from "expo-router";
import { useUnreadCount } from "../../api/notifications";
import { tabIcon, useTabScreenOptions } from "../../components/tabOptions";

export default function AdminTabs() {
  const unread = useUnreadCount().data ?? 0;
  const screenOptions = useTabScreenOptions();
  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline"), tabBarBadge: unread > 0 ? unread : undefined }} />
      <Tabs.Screen name="staff" options={{ title: "Staff", tabBarIcon: tabIcon("people", "people-outline") }} />
      <Tabs.Screen name="attendance" options={{ title: "Attendance", tabBarIcon: tabIcon("calendar", "calendar-outline") }} />
      <Tabs.Screen name="ledger" options={{ title: "Ledger", tabBarIcon: tabIcon("wallet", "wallet-outline") }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: tabIcon("ellipsis-vertical", "ellipsis-vertical-outline") }} />
    </Tabs>
  );
}
