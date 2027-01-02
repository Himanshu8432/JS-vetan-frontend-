import { AttendanceManager } from "../features/attendance/AttendanceManager";

// For a sub admin: the attendance list, limited to the current month. The server enforces the same limits.
export default function TeamAttendance() {
  return <AttendanceManager photosPath="/team-photos" leavePath="/team-leave" subAdmin />;
}
