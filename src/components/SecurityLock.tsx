import { View, Text, Pressable } from "react-native";
import { ShieldAlert } from "lucide-react-native";
import { useSecurity } from "../context/SecurityContext";
import { guardReasons } from "../security/guard";
import { useLanguage } from "../context/LanguageContext";

/** Layar penuh yang menutup aplikasi selama VPN/proxy atau mode pengembang/debugging terdeteksi. */
export default function SecurityLock() {
  const { locked, recheck, status } = useSecurity();
  const { t, language } = useLanguage();
  if (!locked) return null;

  const reasons = guardReasons(status); // kosong di production
  const rtl = language === "ar";
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        elevation: 20,
        backgroundColor: "#7F1D1D",
        alignItems: "center",
        justifyContent: "center",
        padding: 28,
      }}
    >
      <ShieldAlert size={64} color="#fff" />
      <Text style={{ color: "#fff", fontWeight: "800", fontSize: 22, marginTop: 18, textAlign: "center" }}>
        {t("guardLockTitle")}
      </Text>
      <Text
        style={{ color: "#fff", fontSize: 15, lineHeight: 22, marginTop: 10, textAlign: rtl ? "right" : "center" }}
      >
        {t("guardLockMsg")}
      </Text>
      {reasons.length > 0 && (
        <Text style={{ color: "#fff", fontSize: 12, marginTop: 10, opacity: 0.85 }}>{`[preview] ${reasons.join(", ")}`}</Text>
      )}
      <Pressable
        onPress={recheck}
        accessibilityRole="button"
        style={{ marginTop: 24, backgroundColor: "#fff", paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12 }}
      >
        <Text style={{ color: "#7F1D1D", fontWeight: "700", fontSize: 15 }}>{t("guardRecheck")}</Text>
      </Pressable>
    </View>
  );
}
