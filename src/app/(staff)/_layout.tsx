import { Tabs } from "expo-router";
import { tabIcon, useTabScreenOptions } from "../../components/tabOptions";
import { useUnreadCount } from "../../api/notifications";
import { initReminders } from "../../features/reminders/reminders";
import { useWorkLocation } from "../../features/location/useWorkLocation";

initReminders();

export default function StaffTabs() {
  useWorkLocation();
  const unread = useUnreadCount().data ?? 0;
  const screenOptions = useTabScreenOptions();
  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline"), tabBarBadge: unread > 0 ? unread : undefined }} />
      <Tabs.Screen name="attendance" options={{ title: "Attendance", tabBarIcon: tabIcon("calendar", "calendar-outline") }} />
      <Tabs.Screen name="salary" options={{ title: "Salary", tabBarIcon: tabIcon("wallet", "wallet-outline") }} />
      <Tabs.Screen name="expenses" options={{ title: "Expenses", tabBarIcon: tabIcon("document-text", "document-text-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: tabIcon("person", "person-outline") }} />
    </Tabs>
  );
}
