import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { StaffInput, StaffMember } from "../../api/types";
import { TextField } from "../../components/TextField";
import { cleanAadhaar, cleanAccountNumber, cleanIfsc, cleanPan, groupAadhaar } from "../../lib/identity";
import { colors, font } from "../../theme/theme";

type Errors = Partial<Record<"holder" | "account" | "again" | "ifsc" | "aadhaar" | "pan", string>>;
type Extra = Pick<StaffInput, "bank" | "aadhaar" | "pan">;

// The optional "Bank & ID details" part of the staff form. Everything here can be left empty and filled in later.
// When editing, the saved account number, Aadhaar and PAN are never shown again: the field stays blank and means "keep what is saved".
export function useBankId(initial: StaffMember | undefined, staffName: string) {
  const saved = initial?.bank ?? null;
  const [holder, setHolder] = useState(saved?.holderName ?? "");
  const [bankName, setBankName] = useState(saved?.bankName ?? "");
  const [account, setAccount] = useState("");
  const [again, setAgain] = useState("");
  const [ifsc, setIfsc] = useState(saved?.ifsc ?? "");
  const [aadhaar, setAadhaar] = useState("");
  const [pan, setPan] = useState("");
  const [removeBank, setRemoveBank] = useState(false);
  const [removeAadhaar, setRemoveAadhaar] = useState(false);
  const [removePan, setRemovePan] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const clear = (k: keyof Errors) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  function validate(): { ok: boolean; input: Extra } {
    const e: Errors = {};
    const out: Extra = {};

    if (removeAadhaar) out.aadhaar = null;
    else if (aadhaar.trim()) {
      const c = cleanAadhaar(aadhaar);
      if (!c) e.aadhaar = "Enter a valid 12-digit Aadhaar number";
      else out.aadhaar = c;
    }

    if (removePan) out.pan = null;
    else if (pan.trim()) {
      const c = cleanPan(pan);
      if (!c) e.pan = "Enter a valid PAN, like ABCDE1234F";
      else out.pan = c;
    }

    if (removeBank) {
      out.bank = null;
    } else if (saved) {
      // Editing saved bank details: send only what was changed.
      const patch: NonNullable<StaffInput["bank"]> = {};
      if (holder.trim() !== (saved.holderName ?? "")) {
        if (holder.trim().length < 2) e.holder = "Enter the account holder's name";
        else patch.holderName = holder.trim();
      }
      if (bankName.trim() !== (saved.bankName ?? "")) patch.bankName = bankName.trim() || null;
      if (ifsc.trim().toUpperCase() !== (saved.ifsc ?? "")) {
        const c = cleanIfsc(ifsc);
        if (!c) e.ifsc = "Enter a valid IFSC code, like SBIN0001234";
        else patch.ifsc = c;
      }
      if (account.trim() || again.trim()) {
        const c = cleanAccountNumber(account);
        if (!c) e.account = "Enter a valid account number (9 to 18 digits)";
        else if (cleanAccountNumber(again) !== c) e.again = "The two account numbers do not match";
        else patch.accountNumber = c;
      }
      if (Object.keys(patch).length > 0) out.bank = patch;
    } else if ([holder, bankName, account, again, ifsc].some((v) => v.trim())) {
      // New bank details: the holder, account number and IFSC must all be there.
      const holderName = holder.trim() || staffName.trim();
      const acc = cleanAccountNumber(account);
      const code = cleanIfsc(ifsc);
      if (holderName.length < 2) e.holder = "Enter the account holder's name";
      if (!acc) e.account = account.trim() ? "Enter a valid account number (9 to 18 digits)" : "Needed because another bank field is filled. Clear the bank fields to skip them.";
      else if (cleanAccountNumber(again) !== acc) e.again = "The two account numbers do not match";
      if (!code) e.ifsc = ifsc.trim() ? "Enter a valid IFSC code, like SBIN0001234" : "Needed because another bank field is filled. Clear the bank fields to skip them.";
      if (acc && code && !e.holder && !e.again) out.bank = { holderName, bankName: bankName.trim() || null, accountNumber: acc, ifsc: code };
    }

    setErrors(e);
    return { ok: Object.keys(e).length === 0, input: out };
  }

  const savedNote = (ending: string) => `Saved, ending ${ending}. Leave blank to keep it.`;

  const section: ReactNode = (
    <View>
      <Text style={styles.section}>BANK & ID DETAILS (OPTIONAL)</Text>
      <Text style={styles.hint}>Only you can see these. You can add them now or later. They are stored encrypted.</Text>

      <TextField
        label="Account holder name"
        value={holder}
        onChangeText={(v) => {
          setHolder(v);
          clear("holder");
        }}
        error={errors.holder}
        maxLength={80}
        autoCapitalize="words"
        placeholder={staffName.trim() || "Name as on the bank account"}
        optional
      />
      <TextField label="Bank name" value={bankName} onChangeText={setBankName} maxLength={60} autoCapitalize="words" placeholder="State Bank of India" optional />
      <TextField
        label="Account number"
        value={account}
        onChangeText={(v) => {
          setAccount(v.replace(/\D/g, "").slice(0, 18));
          clear("account");
        }}
        error={errors.account}
        keyboardType="number-pad"
        maxLength={18}
        placeholder={saved ? savedNote(saved.accountMasked.slice(-4)) : "9 to 18 digits"}
        autoComplete="off"
        optional
      />
      <TextField
        label="Re-enter account number"
        value={again}
        onChangeText={(v) => {
          setAgain(v.replace(/\D/g, "").slice(0, 18));
          clear("again");
        }}
        error={errors.again}
        keyboardType="number-pad"
        maxLength={18}
        placeholder="Type it again to avoid mistakes"
        autoComplete="off"
        optional
      />
      <TextField
        label="IFSC code"
        value={ifsc}
        onChangeText={(v) => {
          setIfsc(v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 11));
          clear("ifsc");
        }}
        error={errors.ifsc}
        maxLength={11}
        autoCapitalize="characters"
        placeholder="SBIN0001234"
        optional
      />
      {saved ? <RemoveLink on={removeBank} label="Remove the saved bank details" onToggle={() => setRemoveBank((v) => !v)} /> : null}

      <TextField
        label="Aadhaar number"
        value={aadhaar}
        onChangeText={(v) => {
          setAadhaar(groupAadhaar(v));
          clear("aadhaar");
        }}
        error={errors.aadhaar}
        keyboardType="number-pad"
        maxLength={14}
        placeholder={initial?.aadhaarMasked ? savedNote(initial.aadhaarMasked.slice(-4)) : "1234 5678 9012"}
        autoComplete="off"
        optional
      />
      {initial?.aadhaarMasked ? <RemoveLink on={removeAadhaar} label="Remove the saved Aadhaar number" onToggle={() => setRemoveAadhaar((v) => !v)} /> : null}

      <TextField
        label="PAN number"
        value={pan}
        onChangeText={(v) => {
          setPan(v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10));
          clear("pan");
        }}
        error={errors.pan}
        maxLength={10}
        autoCapitalize="characters"
        placeholder={initial?.panMasked ? savedNote(initial.panMasked.slice(-4)) : "ABCDE1234F"}
        autoComplete="off"
        optional
      />
      {initial?.panMasked ? <RemoveLink on={removePan} label="Remove the saved PAN number" onToggle={() => setRemovePan((v) => !v)} /> : null}
    </View>
  );

  return { section, validate };
}

function RemoveLink({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <Pressable onPress={onToggle} hitSlop={8} accessibilityRole="button" style={styles.remove}>
      <Text style={[styles.removeText, on && { color: colors.danger }]}>{on ? "This will be removed when you save. Undo" : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.muted, letterSpacing: 0.6, marginTop: 8, marginBottom: 4 },
  hint: { fontSize: font.size.xs, color: colors.muted, marginBottom: 12 },
  remove: { alignSelf: "flex-start", marginTop: -6, marginBottom: 14 },
  removeText: { fontSize: font.size.xs, color: colors.primary, fontWeight: font.weight.semibold },
});
