import { useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, I18nManager } from "react-native";
import { QURAN_FONT } from "../../constants/fonts";
import { analyzeTajweed, tajweedColor, type TajweedSegment } from "../../utils/tajweedColor";
import BatikPattern from "../ui/BatikPattern";
import type { MushafLine, MushafWord } from "../../utils/mushafLines";

const BASMALA = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
const REF = 40; // ukuran huruf saat mengukur lebar baris
const MIN_GAP = 0.12; // jarak antar kata minimum, relatif terhadap ukuran huruf
const LINE_HEIGHT = 2;
// Baris yang jauh lebih pendek dari baris terpanjang (penutup surah) diletakkan di tengah
const SHORT_LINE = 0.7;

type AyahLine = Extract<MushafLine, { type: "ayah" }>;

/** Warna tajwid dihitung per ayat (hukum bisa melintasi kata), lalu dipotong per kata. */
function tajweedByWord(lines: AyahLine[]) {
  const ayat = new Map<string, MushafWord[]>();
  for (const l of lines) for (const w of l.words) if (!w.e) ayat.set(w.k, [...(ayat.get(w.k) ?? []), w]);
  const out = new Map<MushafWord, TajweedSegment[]>();
  for (const words of ayat.values()) {
    const segs = analyzeTajweed(words.map((w) => w.t).join(" "));
    let si = 0;
    let used = 0;
    const ambil = (n: number) => {
      const got: TajweedSegment[] = [];
      while (n > 0 && si < segs.length) {
        const part = segs[si].text.slice(used, used + n);
        got.push({ text: part, rule: segs[si].rule });
        n -= part.length;
        used += part.length;
        if (used >= segs[si].text.length) {
          si++;
          used = 0;
        }
      }
      return got;
    };
    words.forEach((w, i) => {
      if (i) ambil(1); // spasi pemisah
      out.set(w, ambil(w.t.length));
    });
  }
  return out;
}

interface Props {
  lines: MushafLine[];
  /** lebar yang tersedia untuk satu baris */
  width: number;
  /** 1 = pas selebar layar; >1 diperbesar dan digeser mendatar (baris tidak pernah dipecah) */
  zoom: number;
  isDark: boolean;
  tajweed: boolean;
  textColor: string;
  accent: string;
  surahName: (n: number) => string;
}

/** Satu halaman mushaf, baris demi baris. Pasang `key` per halaman supaya lebarnya diukur ulang. */
export default function MushafLines({ lines, width, zoom, isDark, tajweed, textColor, accent, surahName }: Props) {
  const ayahLines = useMemo(() => lines.filter((l): l is AyahLine => l.type === "ayah"), [lines]);
  const colors = useMemo(() => (tajweed ? tajweedByWord(ayahLines) : null), [ayahLines, tajweed]);
  const measured = useRef<number[]>([]);
  const [widths, setWidths] = useState<number[] | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const onMeasure = (i: number, w: number) => {
    measured.current[i] = w;
    if (measured.current.filter((x) => x > 0).length === ayahLines.length) setWidths([...measured.current]);
  };

  const max = widths ? Math.max(...widths) : 0;
  const fontSize = max ? ((REF * (width - 4)) / max) * zoom : 0;
  const lineWidth = width * zoom;
  const rowDirection = I18nManager.isRTL ? "row" : "row-reverse"; // kata pertama selalu di kanan

  const word = (w: MushafWord, key: number, size: number) => (
    <Text
      key={key}
      allowFontScaling={false}
      style={{
        fontFamily: QURAN_FONT,
        fontSize: size,
        lineHeight: size * LINE_HEIGHT,
        includeFontPadding: false,
        color: w.e ? accent : textColor,
      }}
    >
      {colors?.get(w)?.map((s, i) =>
        s.rule ? (
          <Text key={i} style={{ color: tajweedColor(s.rule, isDark) }}>
            {s.text}
          </Text>
        ) : (
          s.text
        )
      ) ?? w.t}
    </Text>
  );

  let ayahIndex = -1;
  const page = (
    <View style={{ width: lineWidth }}>
      {lines.map((l, i) => {
        if (l.type === "surah")
          return (
            <View
              key={i}
              className={`rounded-2xl overflow-hidden items-center justify-center ${isDark ? "bg-emerald-900" : "bg-emerald-800"}`}
              style={{ height: fontSize * LINE_HEIGHT }}
            >
              <BatikPattern cell={42} opacity={0.14} />
              <Text allowFontScaling={false} style={{ fontFamily: QURAN_FONT, fontSize, color: "#fde68a", includeFontPadding: false }}>
                {surahName(l.surah)}
              </Text>
            </View>
          );
        if (l.type === "basmala")
          return (
            <Text
              key={i}
              allowFontScaling={false}
              style={{ fontFamily: QURAN_FONT, fontSize, lineHeight: fontSize * LINE_HEIGHT, color: textColor, textAlign: "center", includeFontPadding: false }}
            >
              {BASMALA}
            </Text>
          );
        ayahIndex++;
        const centered = lines.length <= 8 || (widths?.[ayahIndex] ?? max) < max * SHORT_LINE;
        return (
          <View
            key={i}
            accessible
            style={{
              flexDirection: rowDirection,
              justifyContent: centered ? "center" : "space-between",
              alignItems: "center",
              height: fontSize * LINE_HEIGHT,
              columnGap: fontSize * MIN_GAP,
            }}
          >
            {l.words.map((w, j) => word(w, j, fontSize))}
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={{ width, overflow: "hidden" }}>
      {/* Ukur lebar asli tiap baris (tak terlihat) sebelum menentukan ukuran huruf */}
      {!widths && (
        <View
          style={{ position: "absolute", opacity: 0, width: 4000 }}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          {ayahLines.map((l, i) => (
            <View
              key={i}
              style={{ flexDirection: "row", alignSelf: "flex-start", columnGap: REF * MIN_GAP }}
              onLayout={(e) => onMeasure(i, e.nativeEvent.layout.width)}
            >
              {l.words.map((w, j) => word(w, j, REF))}
            </View>
          ))}
        </View>
      )}
      {!widths ? (
        <View style={{ height: width }} />
      ) : zoom > 1 ? (
        <ScrollView
          ref={scrollRef}
          horizontal
          // mulai dari sisi kanan, tempat baris Arab dimulai
          onContentSizeChange={() => !I18nManager.isRTL && scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {page}
        </ScrollView>
      ) : (
        <View style={{ alignItems: "center" }}>{page}</View>
      )}
    </View>
  );
}
