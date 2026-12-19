import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { BookOpen, ChevronRight } from "lucide-react-native";
import { useTheme } from "../../../src/context/ThemeContext";
import { useLanguage } from "../../../src/context/LanguageContext";
import MedisDisclaimer from "../../../src/components/MedisDisclaimer";
import { ARABIC_FONT } from "../../../src/constants/fonts";
import { getTemaById, JUDUL_BUKU } from "../../../src/data/thibbunNabawi";
import { useAyatTema } from "../../../src/hooks/useAyatTema";
import BatikHeader from "../../../src/components/ui/BatikHeader";
import KajianIlmiah from "../../../src/components/thibbun/KajianIlmiah";
import { getJurnalUntukTema } from "../../../src/data/jurnalThibbun";

export default function ThibbunNabawiDetailScreen() {
  const { isDarkMode, theme } = useTheme();
  const { t, flip } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tema = getTemaById(String(id));
  const hasil = useAyatTema(tema?.surah ?? null, tema?.ayat ?? null);

  const accent = isDarkMode ? "#6EE7B7" : "#1F5C45";
  const garis = isDarkMode ? "#2E2E2E" : "#ECE3CB"; // lebih halus dari theme.border
  const pilTautan = isDarkMode ? "rgba(52,211,153,0.10)" : "#EAF3EE";
  const kajian = tema ? getJurnalUntukTema(tema.id) : [];

  const Header = (
    <BatikHeader motif="zaitun"
      tag={(tema ? t("cat_" + tema.kategoriId) : t("healthTag")).toUpperCase()}
      title={t("featThibbun")}
      arabic="الطب النبوي"
    />
  );

  if (!tema) {
    return (
      <SafeAreaView className={`flex-1 ${theme.bg}`} edges={["top"]}>
        {Header}
        <View className="flex-1 items-center justify-center px-6">
          <Text className={`text-center mb-4 ${theme.textMuted}`}>{t("themeNotFound")}</Text>
          <Pressable onPress={() => router.back()} className="px-5 py-2 rounded-full bg-emerald-600 active:opacity-80">
            <Text className="text-white font-semibold">{t("back")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const namaSurah = hasil.status === "ready" ? hasil.surah.namaLatin : `${t("surahWord")} ${tema.surah}`;

  return (
    <SafeAreaView className={`flex-1 ${theme.bg}`} edges={["top"]}>
      {Header}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24, paddingBottom: 60 }}>
        <Text className={`text-2xl font-bold leading-8 mb-2 ${theme.text}`}>{tema.tema}</Text>
        <Text className={`text-xs mb-6 ${theme.textMuted}`}>
          {JUDUL_BUKU}
          {tema.halaman ? ` • ${t("pageShort", { n: tema.halaman })}` : ""}
        </Text>

        {/* Kutipan ayat */}
        <View style={{ borderWidth: 1, borderColor: garis, borderRadius: 20, padding: 20, marginBottom: 16 }} className={theme.bgCard}>
          <Text className={`text-[12px] font-semibold tracking-wide mb-4 ${theme.textSecondary}`}>
            {t("qsShort", { name: namaSurah, a: tema.ayat })}
          </Text>

          {hasil.status === "loading" && (
            <View className="items-center py-8">
              <ActivityIndicator size="small" color={theme.iconColor} />
              <Text className={`text-xs mt-3 ${theme.textMuted}`}>{t("loadingAyah")}</Text>
            </View>
          )}

          {hasil.status === "error" && (
            <View className="items-center py-6">
              <Text className={`text-center text-sm mb-4 ${theme.textMuted}`}>{hasil.message}</Text>
              <Pressable onPress={hasil.retry} className="px-5 py-2 rounded-full bg-emerald-600 active:opacity-80">
                <Text className="text-white font-semibold">{t("retry")}</Text>
              </Pressable>
            </View>
          )}

          {hasil.status === "ready" && (
            <View>
              <Text
                className={theme.text}
                style={{
                  fontFamily: ARABIC_FONT,
                  fontSize: 26,
                  lineHeight: 58,
                  textAlign: "right",
                  writingDirection: "rtl",
                  includeFontPadding: false,
                }}
              >
                {hasil.ayat.teksArab}
              </Text>
              {hasil.ayat.teksLatin ? (
                <Text className={`text-sm italic leading-6 mt-4 ${isDarkMode ? "text-emerald-400" : "text-emerald-700"}`}>
                  {hasil.ayat.teksLatin}
                </Text>
              ) : null}
              {hasil.ayat.teksIndonesia ? (
                <Text className={`text-sm leading-6 mt-3 ${theme.textMuted}`}>{hasil.ayat.teksIndonesia}</Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Tautan ke surah: pil lembut, bukan tombol berbingkai */}
        <Pressable
          onPress={() => router.push(`/screen/surah/${tema.surah}?ayat=${tema.ayat}`)}
          accessibilityRole="link"
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            alignSelf: "flex-start",
            gap: 8,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 999,
            backgroundColor: pilTautan,
            opacity: pressed ? 0.7 : 1,
            marginBottom: 28,
          })}
        >
          <BookOpen size={16} color={accent} />
          <Text style={{ color: accent, fontSize: 13.5, fontWeight: "600" }}>{t("readFullSurah")}</Text>
          <ChevronRight size={15} color={accent} style={flip} />
        </Pressable>

        <KajianIlmiah topik={kajian} />

        <MedisDisclaimer />
      </ScrollView>
    </SafeAreaView>
  );
}