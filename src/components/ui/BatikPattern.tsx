import React from "react";
import { Platform, View, type LayoutChangeEvent } from "react-native";
import Svg, { Defs, Pattern, G, Ellipse, Circle, Rect } from "react-native-svg";

type Props = {
  /** Default: memenuhi seluruh bidang induk (diukur dengan onLayout). Isi angka untuk ukuran tetap. */
  width?: number | string;
  height?: number | string;
  color?: string;
  opacity?: number;
  /** Ukuran satu sel motif kawung (px). Disesuaikan sedikit agar kolom pas dengan lebar bidang. */
  cell?: number;
  strokeWidth?: number;
};

let uid = 0;

// Penguat global agar motif terlihat jelas di semua layar tanpa mengubah tiap pemanggil.
// Garis ~1,8x lebih tebal, opasitas ~2x (dibatasi supaya tetap jadi latar, bukan isi).
const STROKE_BOOST = 1.8;
const OPACITY_BOOST = 2;
const OPACITY_MAX = 0.5;

/**
 * Hitung ukuran sel & offset supaya motif memenuhi bidang tanpa terpotong di tepi:
 * - jumlah kolom dibulatkan, lalu sel diskalakan agar kolom pas persis dengan lebar
 * - sisa tinggi (bila tidak pas) dibagi rata atas-bawah, jadi potongan simetris
 */
export function fitKawung(w: number, h: number, cell: number) {
  const cols = Math.max(1, Math.round(w / cell));
  const c = w / cols;
  const rows = Math.max(1, Math.ceil(h / c));
  const offY = (h - rows * c) / 2; // <= 0: motif dipusatkan secara vertikal
  return { c, offY };
}

/** Motif batik kawung sebagai latar dekoratif (tidak menangkap sentuhan). */
export default function BatikPattern({ width, height, color = "#fef08a", opacity = 0.15, cell = 40, strokeWidth = 1 }: Props) {
  const id = React.useMemo(() => `kawung${uid++}`, []);
  const fixed = typeof width === "number" && typeof height === "number";
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(fixed ? { w: width as number, h: height as number } : null);

  // Ukur bidang induk dalam piksel. Ukuran persen ("100%") pada react-native-svg di Android
  // kadang hanya menutup sebagian bidang, sehingga motif terlihat terpotong.
  const onLayout = React.useCallback(
    (e: LayoutChangeEvent) => {
      if (fixed) return;
      const { width: w, height: h } = e.nativeEvent.layout;
      setSize((prev) => (prev && Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h }));
    },
    [fixed]
  );

  const sw = strokeWidth * STROKE_BOOST;
  const op = Math.min(OPACITY_MAX, opacity * OPACITY_BOOST);
  const a11y =
    Platform.OS === "web"
      ? ({ "aria-hidden": true } as object)
      : { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const };

  const box = fixed
    ? { position: "absolute" as const, left: 0, top: 0, width: width as number, height: height as number }
    : { position: "absolute" as const, left: 0, top: 0, right: 0, bottom: 0 };

  let svg: React.ReactNode = null;
  if (size && size.w > 0 && size.h > 0) {
    const { c, offY } = fitKawung(size.w, size.h, cell);
    const h2 = c / 2;
    const q = c / 4;
    svg = (
      <Svg width={size.w} height={size.h} style={{ opacity: op }}>
        <Defs>
          <Pattern id={id} x={0} y={offY} width={c} height={c} patternUnits="userSpaceOnUse">
            <G fill="none" stroke={color} strokeWidth={sw}>
              <Ellipse cx={h2} cy={q} rx={c * 0.2} ry={q} />
              <Ellipse cx={h2} cy={h2 + q} rx={c * 0.2} ry={q} />
              <Ellipse cx={q} cy={h2} rx={q} ry={c * 0.2} />
              <Ellipse cx={h2 + q} cy={h2} rx={q} ry={c * 0.2} />
            </G>
            <Circle cx={h2} cy={h2} r={c * 0.06} fill={color} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width={size.w} height={size.h} fill={`url(#${id})`} />
      </Svg>
    );
  }

  return (
    <View pointerEvents="none" onLayout={onLayout} style={box} {...a11y}>
      {svg}
    </View>
  );
}
