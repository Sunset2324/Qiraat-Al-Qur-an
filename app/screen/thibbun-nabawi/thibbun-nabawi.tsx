import { useState, useMemo, useEffect, useDeferredValue, useCallback } from "react";
import { View, Text, FlatList, Pressable, TextInput, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Search, X, ChevronRight, Heart, Activity, Sparkles, Moon, BookOpen } from "lucide-react-native";
import { useTheme } from "../../../src/context/ThemeContext";
import { useLanguage } from "../../../src/context/LanguageContext";
import MedisDisclaimer from "../../../src/components/MedisDisclaimer";
import { KATEGORI_LIST, TEMA_LIST, JUDUL_BUKU, cariTema, TemaMedis } from "../../../src/data/thibbunNabawi";
import { getDaftarSurah } from "../../../src/services/quranService";
import BatikHeader from "../../../src/components/ui/BatikHeader";

const IKON_KATEGORI: Record<string, any> = {
  RUHANI: Heart,
  RAGAWI: Activity,
  HIKMAH_IBADAH: Sparkles,
  ALA_NABI: Moon,
};

export default function ThibbunNabawiScreen() {
  const { isDarkMode, theme } = useTheme();
  const { t, flip } = useLanguage();
  const [query, setQuery] = useState("");
  const [kategoriId, setKategoriId] = useState<string | null>(null);
  const [namaSurah, setNamaSurah] = useState<Record<number, string>>({});

  const mutedColor = isDarkMode ? "#9ca3af" : "#6b6558";
  const accent = isDarkMode ? "#6EE7B7" : "#1F5C45";
  const garis = isDarkMode ? "#2E2E2E" : "#ECE3CB"; // lebih halus dari theme.border
  const ikonBg = isDarkMode ? "rgba(52,211,153,0.10)" : "#EAF3EE";

  // Nama surah hanya pemanis tampilan; kalau gagal dimuat, cukup tampil nomor.
  useEffect(() => {
    getDaftarSurah()
      .then((list: any[]) => {
        const map: Record<number, string> = {};
        list.forEach((s) => (map[s.nomor] = s.namaLatin));
        setNamaSurah(map);
      })
      .catch(() => {});
  }, []);

  const deferredQuery = useDeferredValue(query);
  const hasil = useMemo(() => cariTema(deferredQuery, kategoriId), [deferredQuery, kategoriId]);

  const renderItem = useCallback(
    ({ item }: { item: TemaMedis }) => {
      const Ikon = IKON_KATEGORI[item.kategoriId] ?? BookOpen;
      return (
        <Pressable
          onPress={() => router.push(`/screen/thibbun-nabawi/${item.id}`)}
          // style objek (bukan fungsi): NativeWind membuang style fungsi bila ada className
          style={{ marginBottom: 12, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: garis }}
          className={`${theme.bgCard} active:opacity-80`}
        >
          <View className="flex-row items-center gap-3.5">
            <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: ikonBg, alignItems: "center", justifyContent: "center" }}>
              <Ikon size={18} color={accent} strokeWidth={1.8} />
            </View>
            <View className="flex-1">
              <Text className={`text-[15px] font-semibold leading-[22px] ${theme.text}`}>{item.tema}</Text>
              <Text className={`text-[12px] mt-1 ${theme.textMuted}`}>
                {t("qsShort", { name: namaSurah[item.surah] ?? item.surah, a: item.ayat })}
                {item.halaman ? `  ·  ${t("pageShort", { n: item.halaman })}` : ""}
              </Text>
            </View>
            <ChevronRight size={16} color={mutedColor} style={[flip, { opacity: 0.6 }]} />
          </View>
        </Pressable>
      );
    },
    [theme, accent, garis, ikonBg, mutedColor, namaSurah, t, flip]
  );

  return (
    <SafeAreaView className={`flex-1 ${theme.bg}`} edges={["top"]}>
      {/* HEADER */}
      <BatikHeader motif="medalion" tag={t("healthTag")} title={t("featThibbun")} arabic="الطب النبوي" />

      {/* SEARCH + FILTER (di luar list supaya keyboard tidak tertutup saat mengetik) */}
      <View className="px-6 pt-4">
        <View className={`flex-row items-center px-4 py-3 rounded-2xl border ${theme.border} ${theme.bgCard}`}>
          <Search size={20} color={mutedColor} />
          <TextInput
            placeholder={t("searchTheme")}
            placeholderTextColor={mutedColor}
            className={`flex-1 ml-3 ${theme.text}`}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={10}>
              <X size={18} color={mutedColor} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3 mb-1" keyboardShouldPersistTaps="handled">
          {[null, ...KATEGORI_LIST.map((k) => k.id)].map((id) => {
            const aktif = kategoriId === id;
            const label = id === null ? t("catAll") : t("cat_" + id);
            return (
              <Pressable
                key={id ?? "all"}
                onPress={() => setKategoriId(id)}
                className={`px-4 py-2 rounded-full mr-2 border ${
                  aktif ? "bg-emerald-600 border-emerald-600" : `${theme.bgCard} ${theme.border}`
                }`}
              >
                <Text className={`text-xs font-medium ${aktif ? "text-white" : theme.text}`}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={hasil}
        keyExtractor={(t) => t.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        windowSize={9}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 60 }}
        ListHeaderComponent={
          <View className="mb-4">
            <MedisDisclaimer />
            <Text className={`text-xs mt-4 ${theme.textMuted}`}>
              {t("sourceLine", { book: JUDUL_BUKU, n: hasil.length, m: TEMA_LIST.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-12">
            <Search size={48} color={mutedColor} />
            <Text className={`mt-4 text-center ${theme.textMuted}`}>{t("noThemeMatch")}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}