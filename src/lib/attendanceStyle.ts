import type { AttendanceStatus } from "../api/types";
import { colors } from "../theme/theme";

// One place for how each attendance status looks, so the admin list, the staff calendar and the profile all agree.
export const STATUS_META: Record<AttendanceStatus, { label: string; short: string; bg: string; fg: string }> = {
  PRESENT: { label: "Present", short: "P", bg: colors.successSoft, fg: colors.success },
  ABSENT: { label: "Absent", short: "A", bg: colors.dangerSoft, fg: colors.danger },
  LEAVE: { label: "Leave", short: "L", bg: "#E9EDF3", fg: colors.muted },
};
