import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { useStaffMember, useUpdateStaff } from "../../../../api/staff";
import { ScreenHeader } from "../../../../components/ScreenHeader";
import { StaffForm } from "../../../../features/staff/StaffForm";
import { colors } from "../../../../theme/theme";
import { goBack } from "../../../../lib/nav";

export default function EditStaff() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const member = useStaffMember(id);
  const update = useUpdateStaff(id);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Edit Staff" />
      {member.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : member.data ? (
        <StaffForm
          initial={member.data}
          submitLabel="Save changes"
          onSubmit={async (values) => {
            await update.mutateAsync(values);
            goBack("/staff");
          }}
        />
      ) : (
        <Text style={{ margin: 24, color: colors.muted }}>{member.error?.message ?? "Staff member not found."}</Text>
      )}
    </View>
  );
}
