import { Stack } from "expo-router";

// The attendance list and the leave requests screen live inside the Attendance tab.
export default function AttendanceStack() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
