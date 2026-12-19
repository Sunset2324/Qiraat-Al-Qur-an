import { useState } from "react";
import { View, Text, Pressable, Linking, StyleSheet } from "react-native";
import { ArrowUpRight, FlaskConical, TriangleAlert } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  TopikJurnal,
  Jurnal,
  TingkatBukti,
  labelSumber,
} from "../../data/jurnalThibbun";

const BATAS_AWAL = 3; // rujukan yang tampil sebelum "Lihat lainnya"

// Warna lembut per tingkat bukti: [bg terang, teks terang, bg gelap, teks gelap]
const WARNA_TINGKAT: Record<TingkatBukti, [string, string, string, string]> = {
  kuat: ["#EAF3EE", "#164A38", "rgba(52,211,153,0.12)", "#6EE7B7"],
  sedang: ["#E7EEF5", "#2B4C6F", "rgba(96,165,250,0.12)", "#93C5FD"],
  terbatas: ["#F6EEDA", "#7A5A12", "rgba(251,191,36,0.12)", "#FCD34D"],
  praklinis: ["#EFE9DC", "#6B6558", "rgba(156,163,175,0.14)", "#D1D5DB"],
  peringatan: ["#F8E4E1", "#8A2E25", "rgba(248,113,113,0.14)", "#FCA5A5"],
};

function useWarna() {
  const { isDarkMode } = useTheme();
  return {
    isDarkMode,
    garis: isDarkMode ? "#2E2E2E" : "#ECE3CB", // border & pemisah yang lebih halus dari theme.border
    tekan: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(31,92,69,0.05)",
    aksen: isDarkMode ? "#6EE7B7" : "#1F5C45",
  };
}

function PilTingkat({ tingkat }: { tingkat: TingkatBukti }) {
  const { t } = useLanguage();
  const { isDarkMode } = useTheme();
  const [bgT, fgT, bgG, fgG] = WARNA_TINGKAT[tingkat];
  const bg = isDarkMode ? bgG : bgT;
  const fg = isDarkMode ? fgG : fgT;
  return (
    <View style={[s.pil, { backgroundColor: bg }]}>
      <View style={[s.titik, { backgroundColor: fg }]} />
      <Text style={[s.pilTeks, { color: fg }]}>{t("ev_" + tingkat)}</Text>
    </View>
  );
}

function BarisJurnal({ j, pertama }: { j: Jurnal; pertama: boolean }) {
  const { theme } = useTheme();
  const { garis, tekan, aksen } = useWarna();
  const meta = [j.jurnal, j.tahun, j.jenis].filter(Boolean).join(" · ");

  const buka = async () => {
    try {
      await Linking.openURL(j.url);
    } catch {
      // URL gagal dibuka (mis. tidak ada browser); diam saja, tidak ada yang perlu dipulihkan.
    }
  };

  return (
    <>
      {!pertama ? <View style={{ height: 1, backgroundColor: garis }} /> : null}
      <Pressable
        onPress={buka}
        accessibilityRole="link"
        accessibilityLabel={`${j.judul}. ${labelSumber(j.url)}`}
        style={({ pressed }) => [
          s.baris,
          pressed && { backgroundColor: tekan },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={2}
            className={`text-[13.5px] font-medium leading-5 ${theme.text}`}
          >
            {j.judul}
          </Text>
          {meta ? (
            <Text className={`text-[11.5px] mt-1 ${theme.textMuted}`}>
              {meta}
            </Text>
          ) : null}
          {j.temuan ? (
            <Text
              className={`text-[12.5px] leading-[19px] mt-1.5 ${theme.textMuted}`}
            >
              {j.temuan}
            </Text>
          ) : null}
        </View>
        <View style={s.sumber}>
          <Text style={[s.sumberTeks, { color: aksen }]}>
            {labelSumber(j.url)}
          </Text>
          <ArrowUpRight size={13} color={aksen} strokeWidth={2} />
        </View>
      </Pressable>
    </>
  );
}

function KartuTopik({ topik }: { topik: TopikJurnal }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { isDarkMode, garis, aksen } = useWarna();
  const [semua, setSemua] = useState(false);

  const peringatan = topik.tingkat === "peringatan";
  const daftar = semua ? topik.jurnal : topik.jurnal.slice(0, BATAS_AWAL);
  const sisa = topik.jurnal.length - BATAS_AWAL;
  const [bgT, fgT, bgG, fgG] = WARNA_TINGKAT[topik.tingkat];

  return (
    <View style={[s.kartu, { borderColor: garis }]} className={theme.bgCard}>
      <View style={s.kepala}>
        <Text className={`flex-1 text-[15px] font-semibold ${theme.text}`}>
          {topik.nama}
        </Text>
        <PilTingkat tingkat={topik.tingkat} />
      </View>

      {topik.catatan ? (
        <View
          style={[
            s.catatan,
            peringatan
              ? { backgroundColor: isDarkMode ? bgG : bgT }
              : {
                  backgroundColor: isDarkMode
                    ? "rgba(255,255,255,0.03)"
                    : "#F8F3E6",
                },
          ]}
        >
          {peringatan ? (
            <TriangleAlert
              size={14}
              color={isDarkMode ? fgG : fgT}
              style={{ marginTop: 2 }}
            />
          ) : null}
          <Text
            style={{
              flex: 1,
              fontSize: 12.5,
              lineHeight: 19,
              color: peringatan ? (isDarkMode ? fgG : fgT) : undefined,
            }}
            className={peringatan ? undefined : theme.textMuted}
          >
            {topik.catatan}
          </Text>
        </View>
      ) : null}

      <View style={{ marginTop: 4 }}>
        {daftar.map((j, i) => (
          <BarisJurnal key={j.url} j={j} pertama={i === 0} />
        ))}
      </View>

      {sisa > 0 ? (
        <Pressable
          onPress={() => setSemua((v) => !v)}
          hitSlop={8}
          style={s.lainnya}
        >
          <Text style={{ color: aksen, fontSize: 12.5, fontWeight: "600" }}>
            {semua ? t("kajianLess") : t("kajianMore", { n: sisa })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Bagian "Kajian ilmiah" di detail tema Thibbun Nabawi. Tidak merender apa pun bila belum ada rujukan. */
export default function KajianIlmiah({ topik }: { topik: TopikJurnal[] }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { aksen } = useWarna();
  if (topik.length === 0) return null;

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={s.judulBagian}>
        <FlaskConical size={15} color={aksen} />
        <Text
          className={`text-[12px] font-semibold tracking-wider uppercase ${theme.textSecondary}`}
        >
          {t("kajianIlmiah")}
        </Text>
      </View>
      {topik.map((tp) => (
        <KartuTopik key={tp.id} topik={tp} />
      ))}
      <Text className={`text-[11.5px] leading-[17px] mt-1 ${theme.textMuted}`}>
        {t("kajianNote")}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  judulBagian: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  kartu: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
    marginBottom: 14,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: 10 },
  pil: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  titik: { width: 6, height: 6, borderRadius: 3 },
  pilTeks: { fontSize: 11, fontWeight: "600" },
  catatan: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
  },
  baris: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 12,
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  sumber: { flexDirection: "row", alignItems: "center", gap: 2, paddingTop: 2 },
  sumberTeks: { fontSize: 11.5, fontWeight: "600" },
  lainnya: { paddingVertical: 10, alignSelf: "flex-start" },
});
