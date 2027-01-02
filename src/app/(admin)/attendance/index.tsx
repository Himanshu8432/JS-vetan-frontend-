import { AttendanceManager } from "../../../features/attendance/AttendanceManager";

export default function AdminAttendance() {
  return <AttendanceManager photosPath="/attendance/photos" leavePath="/attendance/leave" />;
}
