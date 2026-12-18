import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// English only for now. Add another language by adding a resource here (for example `hi`)
// and an option in the Language setting on the Profile screen.
i18n.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  resources: {
    en: {
      translation: {
        appSlogan: "A COMPLETE SOLUTION",
        appTagline: "Attendance, advances & salary — all in one place.",
        signIn: "Sign in",
        chooseHow: "Choose how you'd like to continue",
        admin: "Admin",
        staff: "Staff",
        mobileNumber: "Mobile number",
        password: "Password",
        forgotPassword: "Forgot password?",
        forgotPasswordHelp: "Please ask your admin to reset your password.",
        noSignUp: "Staff without an account are added by their admin — no self sign-up.",
        privacyNote: "Secure business platform — staff data stays private",
        logOut: "Log out",
      },
    },
  },
});

export default i18n;
