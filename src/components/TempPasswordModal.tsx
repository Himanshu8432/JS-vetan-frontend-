import { Modal, Share, StyleSheet, Text, View } from "react-native";
import { colors, font, radius } from "../theme/theme";
import { Button } from "./Button";

interface Props {
  visible: boolean;
  name: string;
  mobile: string;
  password: string;
  onDone: () => void;
}

// Shown once after creating a staff member or resetting a password. The server never stores or returns it again.
export function TempPasswordModal({ visible, name, mobile, password, onDone }: Props) {
  async function share() {
    try {
      await Share.share({
        message: `Vetan app login for ${name}\nMobile: ${mobile}\nTemporary password: ${password}\nPlease change it after you sign in.`,
      });
    } catch {
      // sharing is optional; the password is also on screen
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title}>Temporary password</Text>
          <Text style={styles.body}>
            Give this to {name}. It is shown only once, so note it down or share it now. They should change it after signing in.
          </Text>
          <View style={styles.box}>
            <Text style={styles.mobile}>+91 {mobile}</Text>
            <Text selectable style={styles.password} accessibilityLabel={`Temporary password ${password.split("").join(" ")}`}>
              {password}
            </Text>
          </View>
          <Button label="Share" onPress={share} variant="outline" style={{ marginBottom: 10 }} />
          <Button label="Done" onPress={onDone} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,27,45,0.5)", justifyContent: "center", padding: 24 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20 },
  title: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  body: { fontSize: font.size.sm, color: colors.muted, marginTop: 6, marginBottom: 16, lineHeight: 19 },
  box: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 16, alignItems: "center", marginBottom: 16 },
  mobile: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  password: { fontSize: 28, fontWeight: font.weight.bold, color: colors.primary, letterSpacing: 3 },
});
