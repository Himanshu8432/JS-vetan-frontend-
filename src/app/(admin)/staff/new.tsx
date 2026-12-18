import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useCreateStaff } from "../../../api/staff";
import type { StaffMember } from "../../../api/types";
import { ScreenHeader } from "../../../components/ScreenHeader";
import { TempPasswordModal } from "../../../components/TempPasswordModal";
import { StaffForm } from "../../../features/staff/StaffForm";
import { colors } from "../../../theme/theme";

export default function AddStaff() {
  const create = useCreateStaff();
  const [created, setCreated] = useState<{ staff: StaffMember; password: string } | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Add Staff" />
      <StaffForm
        submitLabel="Save staff details"
        onSubmit={async (values) => {
          const res = await create.mutateAsync(values);
          setCreated({ staff: res.staff, password: res.temporaryPassword });
        }}
      />
      <TempPasswordModal
        visible={!!created}
        name={created?.staff.name ?? ""}
        mobile={created?.staff.mobile ?? ""}
        password={created?.password ?? ""}
        onDone={() => {
          const id = created?.staff.id;
          setCreated(null);
          if (id) router.replace(`/staff/${id}`);
        }}
      />
    </View>
  );
}
