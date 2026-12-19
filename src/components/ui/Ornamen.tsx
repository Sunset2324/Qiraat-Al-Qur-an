import React from "react";
import { I18nManager, Platform, View, type LayoutChangeEvent } from "react-native";
import Svg, { G, Path, Circle, Ellipse, Line, Polygon, Rect } from "react-native-svg";

/**
 * Ornamen tunggal untuk header, card, dan latar: SATU motif di ruang kosong (sudut, sisi kanan,
 * atau tepi bawah), bukan motif berulang yang menutupi seluruh bidang.
 *
 * - Ukuran mengikuti tinggi bidang (diukur dengan onLayout dalam piksel), jadi pas di HP, tablet,
 *   dan landscape tanpa tepi yang terpotong tidak rata.
 * - Di layout RTL (bahasa Arab) ornamen dicerminkan ke sisi kiri, mengikuti letak kaligrafi.
 * - Motif strip (pita, arkade, gelombang) memakai jumlah ulangan bulat yang pas dengan lebar.
 */
export type Motif =
  | "medalion" // B: bintang delapan di sudut kanan atas
  | "pita" // C: pita kawung tipis di tepi bawah
  | "mihrab" // D: lengkung mihrab di sisi kanan
  | "kubah"
  | "siluetMasjid"
  | "bulanBintang"
  | "lentera"
  | "menara"
  | "sulur"
  | "roset12"
  | "kawungTunggal"
  | "gelombang"
  | "arkade"
  | "kompas"
  | "buku"
  | "zaitun"
  | "tasbih"
  | "matahari"
  | "qalam"
  | "bingkaiSudut"
  | "rehal"
  | "jamPasir"
  | "bingkaiSurah";

/** Letak motif berbentuk bintang/roset (medalion, roset12, kompas, kawungTunggal). */
export type Letak = "kananAtas" | "kanan" | "kananBawah" | "tengah";

type Props = {
  motif: Motif;
  color?: string;
  opacity?: number;
  strokeWidth?: number;
  /** Pengali ukuran motif (1 = default). */
  skala?: number;
  /** Batas ukuran satuan motif (px), berguna di card yang tinggi. */
  maks?: number;
  letak?: Letak;
  /** Ukuran tetap (mis. sidebar tablet). Tanpa ini, bidang induk diukur otomatis. */
  width?: number;
  height?: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const pts = (arr: [number, number][]) => arr.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
const rad = (d: number) => (d * Math.PI) / 180;

/** Persegi diputar (dipakai untuk bintang 8 & 12). `s` = setengah sisi. */
const persegi = (cx: number, cy: number, s: number, rot: number): [number, number][] =>
  [0, 1, 2, 3].map((k) => {
    const a = rad(rot + 45 + k * 90);
    return [cx + s * Math.SQRT2 * Math.cos(a), cy + s * Math.SQRT2 * Math.sin(a)];
  });

/** Bintang n-sudut: titik luar R, titik dalam r. */
const bintang = (cx: number, cy: number, n: number, R: number, r: number, rot = -90): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = rad(rot + (i * 180) / n);
    const d = i % 2 === 0 ? R : r;
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
  });

/** Bulan sabit: lingkaran luar dikurangi busur dalam yang lebih landai (terbuka ke kanan). */
const sabit = (cx: number, cy: number, r: number) =>
  `M ${r1(cx)} ${r1(cy - r)} A ${r1(r)} ${r1(r)} 0 1 0 ${r1(cx)} ${r1(cy + r)} A ${r1(r * 1.25)} ${r1(r * 1.25)} 0 0 1 ${r1(cx)} ${r1(cy - r)} Z`;

/** Lengkung runcing (pointed arch) dari kiri-bawah ke kanan-bawah. */
const lengkung = (x0: number, x1: number, yBawah: number, yPegas: number, yPuncak: number) => {
  const cx = (x0 + x1) / 2;
  const w = x1 - x0;
  return `M ${r1(x0)} ${r1(yBawah)} V ${r1(yPegas)} C ${r1(x0)} ${r1(yPegas - (yPegas - yPuncak) * 0.55)} ${r1(cx - w * 0.22)} ${r1(yPuncak + (yPegas - yPuncak) * 0.18)} ${r1(cx)} ${r1(yPuncak)} C ${r1(cx + w * 0.22)} ${r1(yPuncak + (yPegas - yPuncak) * 0.18)} ${r1(x1)} ${r1(yPegas - (yPegas - yPuncak) * 0.55)} ${r1(x1)} ${r1(yPegas)} V ${r1(yBawah)}`;
};

/** Satu bunga kawung (4 kelopak + titik tengah). */
function bungaKawung(cx: number, cy: number, c: number, warna: string, key: string) {
  const q = c / 4;
  return (
    <G key={key}>
      <Ellipse cx={cx} cy={cy - q} rx={c * 0.2} ry={q} />
      <Ellipse cx={cx} cy={cy + q} rx={c * 0.2} ry={q} />
      <Ellipse cx={cx - q} cy={cy} rx={q} ry={c * 0.2} />
      <Ellipse cx={cx + q} cy={cy} rx={q} ry={c * 0.2} />
      <Circle cx={cx} cy={cy} r={c * 0.06} fill={warna} stroke="none" />
    </G>
  );
}

function titikPusat(letak: Letak, W: number, H: number, u: number): [number, number] {
  switch (letak) {
    case "tengah":
      return [W / 2, H / 2];
    case "kanan":
      return [W - u * 0.55, H / 2];
    case "kananBawah":
      return [W - u * 0.3, H - u * 0.3];
    default:
      return [W - u * 0.27, u * 0.27];
  }
}

/** Gambar motif pada bidang W x H. `u` = satuan ukuran (umumnya tinggi bidang). */
function gambar(motif: Motif, W: number, H: number, u: number, warna: string, letak: Letak): React.ReactNode {
  switch (motif) {
    case "medalion": {
      const [cx, cy] = titikPusat(letak, W, H, u);
      const s = u * 0.5;
      return (
        <>
          <Polygon points={pts(persegi(cx, cy, s, 0))} />
          <Polygon points={pts(persegi(cx, cy, s, 45))} />
          <Circle cx={cx} cy={cy} r={s * 0.71} />
          <Polygon points={pts(persegi(cx, cy, s * 0.5, 0))} />
          <Polygon points={pts(persegi(cx, cy, s * 0.5, 45))} />
          <Circle cx={cx} cy={cy} r={s * 0.19} />
        </>
      );
    }
    case "roset12": {
      const [cx, cy] = titikPusat(letak, W, H, u);
      const s = u * 0.5;
      return (
        <>
          {[0, 30, 60].map((r) => (
            <Polygon key={r} points={pts(persegi(cx, cy, s, r))} />
          ))}
          <Circle cx={cx} cy={cy} r={s * 0.62} />
          <Polygon points={pts(bintang(cx, cy, 12, s * 0.5, s * 0.36))} />
          <Circle cx={cx} cy={cy} r={s * 0.14} />
        </>
      );
    }
    case "kompas": {
      const [cx, cy] = titikPusat(letak, W, H, u);
      const R = u * 0.62;
      const titik: [number, number][] = Array.from({ length: 16 }, (_, i) => {
        const a = rad(-90 + i * 22.5);
        const d = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.62 : R * 0.2;
        return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
      });
      return (
        <>
          <Circle cx={cx} cy={cy} r={R * 0.78} />
          <Circle cx={cx} cy={cy} r={R * 0.9} strokeDasharray="2 6" />
          <Polygon points={pts(titik)} />
          <Circle cx={cx} cy={cy} r={R * 0.08} fill={warna} />
        </>
      );
    }
    case "kawungTunggal": {
      const [cx, cy] = titikPusat(letak === "kananAtas" ? "kanan" : letak, W, H, u);
      return bungaKawung(cx, cy, u * 1.05, warna, "k");
    }
    case "pita": {
      const hs = Math.max(12, Math.min(16, H * 0.12));
      const cols = Math.max(1, Math.round(W / hs));
      const c = W / cols;
      const y = H - c / 2;
      return (
        <>
          <Line x1={0} y1={H - c - 1.5} x2={W} y2={H - c - 1.5} strokeWidth={1} />
          {Array.from({ length: cols }, (_, i) => bungaKawung(c / 2 + i * c, y, c, warna, `p${i}`))}
        </>
      );
    }
    case "mihrab": {
      const aw = Math.min(W * 0.36, u * 1.05);
      const x1 = W - Math.max(10, u * 0.1);
      const x0 = x1 - aw;
      const cx = (x0 + x1) / 2;
      const g = aw * 0.1;
      return (
        <>
          <Path d={lengkung(x0, x1, H + 2, H * 0.53, H * 0.05)} />
          <Path d={lengkung(x0 + g, x1 - g, H + 2, H * 0.55, H * 0.15)} />
          <Circle cx={cx} cy={H * 0.03} r={Math.max(2, u * 0.022)} fill={warna} />
        </>
      );
    }
    case "kubah": {
      const bw = u * 1.25;
      const x1 = W - u * 0.12;
      const x0 = x1 - bw;
      const cx = (x0 + x1) / 2;
      const base = H - u * 0.18;
      const top = H - u * 0.85;
      return (
        <>
          <Path
            d={`M ${r1(x0)} ${r1(H + 2)} V ${r1(base)} C ${r1(x0 - bw * 0.04)} ${r1(base - (base - top) * 0.6)} ${r1(cx - bw * 0.22)} ${r1(top + (base - top) * 0.15)} ${r1(cx)} ${r1(top)} C ${r1(cx + bw * 0.22)} ${r1(top + (base - top) * 0.15)} ${r1(x1 + bw * 0.04)} ${r1(base - (base - top) * 0.6)} ${r1(x1)} ${r1(base)} V ${r1(H + 2)}`}
          />
          <Line x1={x0 - bw * 0.08} y1={base} x2={x1 + bw * 0.08} y2={base} />
          <Line x1={cx} y1={top} x2={cx} y2={top - u * 0.12} />
          <Path d={sabit(cx, top - u * 0.17, u * 0.05)} fill={warna} stroke="none" />
        </>
      );
    }
    case "siluetMasjid": {
      // Latar layar penuh (splash): satu siluet masjid di bagian bawah tengah
      const cx = W / 2;
      const bw = Math.min(W * 0.62, u * 1.1);
      const base = H - bw * 0.12;
      const top = base - bw * 0.42;
      const mw = bw * 0.07;
      const menaraH = bw * 0.72;
      const menara = (mx: number, k: string) => (
        <G key={k}>
          <Rect x={mx - mw / 2} y={base - menaraH} width={mw} height={menaraH + 4} />
          <Line x1={mx - mw * 0.85} y1={base - menaraH * 0.62} x2={mx + mw * 0.85} y2={base - menaraH * 0.62} />
          <Path d={`M ${r1(mx - mw / 2)} ${r1(base - menaraH)} L ${r1(mx)} ${r1(base - menaraH - mw * 1.6)} L ${r1(mx + mw / 2)} ${r1(base - menaraH)}`} />
        </G>
      );
      return (
        <>
          <Path d={lengkung(cx - bw * 0.28, cx + bw * 0.28, base, base - bw * 0.16, top)} />
          <Line x1={cx - bw * 0.36} y1={base} x2={cx + bw * 0.36} y2={base} />
          <Line x1={cx} y1={top} x2={cx} y2={top - bw * 0.08} />
          <Path d={sabit(cx, top - bw * 0.11, bw * 0.03)} fill={warna} stroke="none" />
          {menara(cx - bw * 0.44, "a")}
          {menara(cx + bw * 0.44, "b")}
        </>
      );
    }
    case "bulanBintang": {
      const r = u * 0.3;
      const cx = W - u * 0.62;
      const cy = u * 0.44;
      return (
        <>
          <Path d={sabit(cx, cy, r)} />
          <Polygon points={pts(bintang(cx + r * 0.9, cy - r * 0.55, 5, r * 0.32, r * 0.13))} />
          <Circle cx={cx + r * 1.6} cy={cy + r * 0.5} r={Math.max(1.5, u * 0.018)} fill={warna} />
          <Circle cx={cx - r * 1.5} cy={cy - r * 0.6} r={Math.max(1.2, u * 0.014)} fill={warna} />
        </>
      );
    }
    case "lentera": {
      const cx = W - u * 0.5;
      const lw = u * 0.34;
      const y0 = u * 0.2;
      const y1 = y0 + u * 0.58;
      return (
        <>
          <Line x1={cx} y1={0} x2={cx} y2={y0 - lw * 0.35} />
          <Circle cx={cx} cy={y0 - lw * 0.42} r={lw * 0.07} />
          <Path d={`M ${r1(cx - lw * 0.32)} ${r1(y0)} L ${r1(cx)} ${r1(y0 - lw * 0.35)} L ${r1(cx + lw * 0.32)} ${r1(y0)} Z`} />
          <Path d={`M ${r1(cx - lw / 2)} ${r1(y0 + lw * 0.1)} H ${r1(cx + lw / 2)} V ${r1(y1)} H ${r1(cx - lw / 2)} Z`} />
          <Line x1={cx - lw * 0.62} y1={y0 + lw * 0.1} x2={cx + lw * 0.62} y2={y0 + lw * 0.1} />
          <Path d={lengkung(cx - lw * 0.26, cx + lw * 0.26, y1 - lw * 0.18, y0 + (y1 - y0) * 0.5, y0 + lw * 0.32)} />
          <Path d={`M ${r1(cx - lw * 0.42)} ${r1(y1)} L ${r1(cx)} ${r1(y1 + lw * 0.32)} L ${r1(cx + lw * 0.42)} ${r1(y1)}`} />
          <Circle cx={cx} cy={y1 + lw * 0.42} r={lw * 0.06} fill={warna} />
        </>
      );
    }
    case "menara": {
      const menara = (mx: number, h: number, mw: number, k: string) => {
        const top = H - h;
        return (
          <G key={k}>
            <Path d={`M ${r1(mx - mw / 2)} ${r1(H + 2)} V ${r1(top + mw)} H ${r1(mx + mw / 2)} V ${r1(H + 2)}`} />
            <Line x1={mx - mw * 0.9} y1={top + h * 0.38} x2={mx + mw * 0.9} y2={top + h * 0.38} />
            <Line x1={mx - mw * 0.75} y1={top + mw} x2={mx + mw * 0.75} y2={top + mw} />
            <Path d={lengkung(mx - mw / 2, mx + mw / 2, top + mw, top + mw * 0.6, top - mw * 0.6)} />
            <Line x1={mx} y1={top - mw * 0.6} x2={mx} y2={top - mw * 1.2} />
          </G>
        );
      };
      return (
        <>
          {menara(W - u * 0.3, u * 0.82, u * 0.11, "a")}
          {menara(W - u * 0.62, u * 0.6, u * 0.09, "b")}
        </>
      );
    }
    case "sulur": {
      // Sulur arabesk: tangkai melengkung dari sudut kanan bawah + daun & spiral
      const x = W;
      const y = H;
      const k = u;
      const daun = (px: number, py: number, rot: number, s: number, key: string) => {
        const a = rad(rot);
        const ex = px + Math.cos(a) * s;
        const ey = py + Math.sin(a) * s;
        const nx = -Math.sin(a) * s * 0.32;
        const ny = Math.cos(a) * s * 0.32;
        const mx = (px + ex) / 2;
        const my = (py + ey) / 2;
        return <Path key={key} d={`M ${r1(px)} ${r1(py)} Q ${r1(mx + nx)} ${r1(my + ny)} ${r1(ex)} ${r1(ey)} Q ${r1(mx - nx)} ${r1(my - ny)} ${r1(px)} ${r1(py)} Z`} />;
      };
      return (
        <>
          <Path d={`M ${r1(x + 2)} ${r1(y - k * 0.12)} C ${r1(x - k * 0.45)} ${r1(y - k * 0.12)} ${r1(x - k * 0.55)} ${r1(y - k * 0.7)} ${r1(x - k * 0.95)} ${r1(y - k * 0.62)}`} />
          <Path d={`M ${r1(x - k * 0.95)} ${r1(y - k * 0.62)} C ${r1(x - k * 1.2)} ${r1(y - k * 0.56)} ${r1(x - k * 1.18)} ${r1(y - k * 0.3)} ${r1(x - k * 1.02)} ${r1(y - k * 0.32)} C ${r1(x - k * 0.92)} ${r1(y - k * 0.34)} ${r1(x - k * 0.94)} ${r1(y - k * 0.46)} ${r1(x - k * 1.02)} ${r1(y - k * 0.45)}`} />
          <Path d={`M ${r1(x - k * 0.55)} ${r1(y - k * 0.4)} C ${r1(x - k * 0.5)} ${r1(y - k * 0.78)} ${r1(x - k * 0.25)} ${r1(y - k * 0.9)} ${r1(x - k * 0.12)} ${r1(y - k * 0.86)}`} />
          {daun(x - k * 0.3, y - k * 0.13, -140, k * 0.22, "d1")}
          {daun(x - k * 0.7, y - k * 0.5, -60, k * 0.2, "d2")}
          {daun(x - k * 0.38, y - k * 0.75, -20, k * 0.18, "d3")}
          {daun(x - k * 0.12, y - k * 0.86, 30, k * 0.14, "d4")}
        </>
      );
    }
    case "gelombang": {
      const n = Math.max(2, Math.round(W / Math.max(28, H * 0.9)));
      const p = W / n;
      const amp = Math.min(5, H * 0.07);
      const baris = (y: number, key: string) => {
        let d = `M 0 ${r1(y)}`;
        for (let i = 0; i < n; i++) d += ` q ${r1(p / 4)} ${r1(-amp)} ${r1(p / 2)} 0 t ${r1(p / 2)} 0`;
        return <Path key={key} d={d} />;
      };
      return (
        <>
          {baris(H - amp * 1.6, "a")}
          {baris(H - amp * 3.6, "b")}
        </>
      );
    }
    case "arkade": {
      const aw = Math.max(22, Math.min(30, H * 0.3));
      const n = Math.max(1, Math.round(W / aw));
      const w = W / n;
      const tinggi = Math.min(22, H * 0.2, w * 0.9);
      return (
        <>
          {Array.from({ length: n }, (_, i) => (
            <Path key={i} d={lengkung(i * w + w * 0.12, (i + 1) * w - w * 0.12, H + 2, H - tinggi * 0.45, H - tinggi)} />
          ))}
        </>
      );
    }
    case "buku": {
      const bw = u * 1.05;
      const cx = W - u * 0.62;
      const yb = H - u * 0.16;
      const yt = yb - bw * 0.36;
      const kiri = `M ${r1(cx)} ${r1(yb)} C ${r1(cx - bw * 0.18)} ${r1(yb - bw * 0.08)} ${r1(cx - bw * 0.35)} ${r1(yb - bw * 0.06)} ${r1(cx - bw / 2)} ${r1(yb)} V ${r1(yt)} C ${r1(cx - bw * 0.35)} ${r1(yt - bw * 0.06)} ${r1(cx - bw * 0.18)} ${r1(yt - bw * 0.08)} ${r1(cx)} ${r1(yt)} Z`;
      const kanan = `M ${r1(cx)} ${r1(yb)} C ${r1(cx + bw * 0.18)} ${r1(yb - bw * 0.08)} ${r1(cx + bw * 0.35)} ${r1(yb - bw * 0.06)} ${r1(cx + bw / 2)} ${r1(yb)} V ${r1(yt)} C ${r1(cx + bw * 0.35)} ${r1(yt - bw * 0.06)} ${r1(cx + bw * 0.18)} ${r1(yt - bw * 0.08)} ${r1(cx)} ${r1(yt)} Z`;
      return (
        <>
          <Path d={kiri} />
          <Path d={kanan} />
          {[0.3, 0.5, 0.7].map((f) => (
            <G key={f}>
              <Line x1={cx - bw * 0.42} y1={yt + (yb - yt) * f} x2={cx - bw * 0.08} y2={yt + (yb - yt) * f - bw * 0.02} strokeWidth={0.8} />
              <Line x1={cx + bw * 0.08} y1={yt + (yb - yt) * f - bw * 0.02} x2={cx + bw * 0.42} y2={yt + (yb - yt) * f} strokeWidth={0.8} />
            </G>
          ))}
        </>
      );
    }
    case "zaitun": {
      // Ranting zaitun melengkung dari kanan bawah dengan daun berselang & dua buah
      const x0 = W - u * 0.08;
      const y0 = H - u * 0.08;
      const x1 = W - u * 1.15;
      const y1 = u * 0.2;
      const daun = (t: number, sisi: number, key: string) => {
        const px = x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * u * 0.1;
        const py = y0 + (y1 - y0) * t;
        const a = Math.atan2(y1 - y0, x1 - x0) + sisi * rad(55);
        const s = u * 0.2 * (1 - t * 0.35);
        const ex = px + Math.cos(a) * s;
        const ey = py + Math.sin(a) * s;
        const nx = -Math.sin(a) * s * 0.3;
        const ny = Math.cos(a) * s * 0.3;
        const mx = (px + ex) / 2;
        const my = (py + ey) / 2;
        return <Path key={key} d={`M ${r1(px)} ${r1(py)} Q ${r1(mx + nx)} ${r1(my + ny)} ${r1(ex)} ${r1(ey)} Q ${r1(mx - nx)} ${r1(my - ny)} ${r1(px)} ${r1(py)} Z`} />;
      };
      return (
        <>
          <Path d={`M ${r1(x0)} ${r1(y0)} Q ${r1((x0 + x1) / 2 + u * 0.2)} ${r1((y0 + y1) / 2)} ${r1(x1)} ${r1(y1)}`} />
          {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t, i) => daun(t, i % 2 ? 1 : -1, `d${i}`))}
          <Ellipse cx={x0 - u * 0.32} cy={y0 - u * 0.16} rx={u * 0.05} ry={u * 0.065} fill={warna} />
          <Ellipse cx={x0 - u * 0.45} cy={y0 - u * 0.42} rx={u * 0.045} ry={u * 0.06} fill={warna} />
        </>
      );
    }
    case "tasbih": {
      // Untaian tasbih melengkung dari tepi atas ke sisi kanan + rumbai
      const cx = W - u * 0.15;
      const cy = -u * 0.1;
      const R = u * 0.78;
      const n = 15;
      const br = Math.max(2, u * 0.035);
      const manik = Array.from({ length: n }, (_, i) => {
        const a = rad(95 + (i * 80) / (n - 1));
        return <Circle key={i} cx={cx + R * Math.cos(a)} cy={cy + R * Math.sin(a)} r={i === Math.floor(n / 2) ? br * 1.5 : br} />;
      });
      const ax = cx + R * Math.cos(rad(175));
      const ay = cy + R * Math.sin(rad(175));
      return (
        <>
          {manik}
          <Line x1={cx + R * Math.cos(rad(135))} y1={cy + R * Math.sin(rad(135))} x2={cx + R * Math.cos(rad(135)) - u * 0.02} y2={cy + R * Math.sin(rad(135)) + u * 0.22} />
          <Path d={`M ${r1(ax)} ${r1(ay)} l ${r1(-u * 0.05)} ${r1(u * 0.14)} M ${r1(ax)} ${r1(ay)} l 0 ${r1(u * 0.16)} M ${r1(ax)} ${r1(ay)} l ${r1(u * 0.05)} ${r1(u * 0.14)}`} />
        </>
      );
    }
    case "matahari": {
      const cx = W - u * 0.55;
      const cy = H + u * 0.05;
      const r = u * 0.34;
      return (
        <>
          <Path d={`M ${r1(cx - r)} ${r1(cy)} A ${r1(r)} ${r1(r)} 0 0 1 ${r1(cx + r)} ${r1(cy)}`} />
          <Path d={`M ${r1(cx - r * 0.65)} ${r1(cy)} A ${r1(r * 0.65)} ${r1(r * 0.65)} 0 0 1 ${r1(cx + r * 0.65)} ${r1(cy)}`} strokeDasharray="2 4" />
          {Array.from({ length: 9 }, (_, i) => {
            const a = rad(180 + 10 + i * 20);
            const panjang = i % 2 === 0 ? r * 0.55 : r * 0.32;
            return <Line key={i} x1={cx + Math.cos(a) * r * 1.18} y1={cy + Math.sin(a) * r * 1.18} x2={cx + Math.cos(a) * (r * 1.18 + panjang)} y2={cy + Math.sin(a) * (r * 1.18 + panjang)} />;
          })}
        </>
      );
    }
    case "qalam": {
      // Pena kalam miring + goresan tinta melengkung
      const tx = W - u * 1.0;
      const ty = H - u * 0.28;
      const ex = W - u * 0.18;
      const ey = u * 0.08;
      const a = Math.atan2(ey - ty, ex - tx);
      const nx = -Math.sin(a) * u * 0.05;
      const ny = Math.cos(a) * u * 0.05;
      const bx = tx + Math.cos(a) * u * 0.2;
      const by = ty + Math.sin(a) * u * 0.2;
      return (
        <>
          <Path d={`M ${r1(tx)} ${r1(ty)} L ${r1(bx + nx)} ${r1(by + ny)} L ${r1(ex + nx)} ${r1(ey + ny)} L ${r1(ex - nx)} ${r1(ey - ny)} L ${r1(bx - nx)} ${r1(by - ny)} Z`} />
          <Line x1={tx} y1={ty} x2={bx} y2={by} strokeWidth={0.8} />
          <Path d={`M ${r1(tx - u * 0.02)} ${r1(ty + u * 0.06)} C ${r1(tx - u * 0.25)} ${r1(ty + u * 0.22)} ${r1(tx - u * 0.55)} ${r1(ty - u * 0.05)} ${r1(tx - u * 0.75)} ${r1(ty + u * 0.12)}`} strokeWidth={2.2} />
          <Circle cx={tx - u * 0.86} cy={ty + u * 0.16} r={Math.max(1.6, u * 0.025)} fill={warna} />
        </>
      );
    }
    case "bingkaiSudut": {
      const s = Math.min(u * 0.42, 42);
      const sudut = (x: number, y: number, sx: number, sy: number, key: string) => (
        <G key={key}>
          <Path d={`M ${r1(x)} ${r1(y + sy * s)} V ${r1(y)} H ${r1(x + sx * s)}`} />
          <Path d={`M ${r1(x + sx * 5)} ${r1(y + sy * s * 0.7)} V ${r1(y + sy * 5)} H ${r1(x + sx * s * 0.7)}`} />
          <Path d={`M ${r1(x + sx * 5)} ${r1(y + sy * 5)} Q ${r1(x + sx * s * 0.45)} ${r1(y + sy * 5)} ${r1(x + sx * s * 0.42)} ${r1(y + sy * s * 0.42)} Q ${r1(x + sx * 5)} ${r1(y + sy * s * 0.45)} ${r1(x + sx * 5)} ${r1(y + sy * 5)} Z`} />
        </G>
      );
      const m = 6;
      return (
        <>
          {sudut(W - m, m, -1, 1, "ka")}
          {sudut(W - m, H - m, -1, -1, "kb")}
          {sudut(m, H - m, 1, -1, "kib")}
        </>
      );
    }
    case "rehal": {
      // Rehal (penyangga mushaf): dua papan bersilang + mushaf terbuka di atasnya
      const cx = W - u * 0.6;
      const yb = H - u * 0.08;
      const s = u * 0.5;
      return (
        <>
          <Line x1={cx - s * 0.8} y1={yb} x2={cx + s * 0.5} y2={yb - s * 0.95} />
          <Line x1={cx + s * 0.8} y1={yb} x2={cx - s * 0.5} y2={yb - s * 0.95} />
          <Path d={`M ${r1(cx - s * 0.95)} ${r1(yb - s * 1.25)} Q ${r1(cx - s * 0.45)} ${r1(yb - s * 1.4)} ${r1(cx)} ${r1(yb - s * 1.05)} Q ${r1(cx + s * 0.45)} ${r1(yb - s * 1.4)} ${r1(cx + s * 0.95)} ${r1(yb - s * 1.25)}`} />
          <Path d={`M ${r1(cx - s * 0.95)} ${r1(yb - s * 1.25)} L ${r1(cx - s * 0.62)} ${r1(yb - s * 0.72)} Q ${r1(cx - s * 0.3)} ${r1(yb - s * 0.88)} ${r1(cx)} ${r1(yb - s * 0.62)} Q ${r1(cx + s * 0.3)} ${r1(yb - s * 0.88)} ${r1(cx + s * 0.62)} ${r1(yb - s * 0.72)} L ${r1(cx + s * 0.95)} ${r1(yb - s * 1.25)}`} />
          <Line x1={cx} y1={yb - s * 1.05} x2={cx} y2={yb - s * 0.62} />
        </>
      );
    }
    case "jamPasir": {
      const cx = W - u * 0.55;
      const t = u * 0.14;
      const b = H - u * 0.14;
      const w = u * 0.4;
      const m = (t + b) / 2;
      return (
        <>
          <Line x1={cx - w * 0.65} y1={t} x2={cx + w * 0.65} y2={t} strokeWidth={2} />
          <Line x1={cx - w * 0.65} y1={b} x2={cx + w * 0.65} y2={b} strokeWidth={2} />
          <Path d={`M ${r1(cx - w / 2)} ${r1(t)} C ${r1(cx - w / 2)} ${r1(m - u * 0.12)} ${r1(cx - w * 0.08)} ${r1(m - u * 0.05)} ${r1(cx - w * 0.08)} ${r1(m)} C ${r1(cx - w * 0.08)} ${r1(m + u * 0.05)} ${r1(cx - w / 2)} ${r1(m + u * 0.12)} ${r1(cx - w / 2)} ${r1(b)}`} />
          <Path d={`M ${r1(cx + w / 2)} ${r1(t)} C ${r1(cx + w / 2)} ${r1(m - u * 0.12)} ${r1(cx + w * 0.08)} ${r1(m - u * 0.05)} ${r1(cx + w * 0.08)} ${r1(m)} C ${r1(cx + w * 0.08)} ${r1(m + u * 0.05)} ${r1(cx + w / 2)} ${r1(m + u * 0.12)} ${r1(cx + w / 2)} ${r1(b)}`} />
          <Path d={`M ${r1(cx - w * 0.36)} ${r1(b - 2)} Q ${r1(cx)} ${r1(b - u * 0.16)} ${r1(cx + w * 0.36)} ${r1(b - 2)} Z`} fill={warna} />
          <Line x1={cx} y1={m} x2={cx} y2={b - u * 0.12} strokeDasharray="1.5 3" />
        </>
      );
    }
    case "bingkaiSurah": {
      // Kepala surah gaya mushaf: roset kecil di kedua ujung, kosong di tengah untuk nama surah
      const s = Math.min(H * 0.32, 26);
      const roset = (cx: number, key: string) => (
        <G key={key}>
          <Polygon points={pts(persegi(cx, H / 2, s, 0))} />
          <Polygon points={pts(persegi(cx, H / 2, s, 45))} />
          <Circle cx={cx} cy={H / 2} r={s * 0.45} />
        </G>
      );
      const kiri = s * 1.7;
      const kanan = W - s * 1.7;
      return (
        <>
          {roset(kiri, "a")}
          {roset(kanan, "b")}
          <Line x1={kiri + s * 1.5} y1={H / 2} x2={kiri + s * 3.2} y2={H / 2} />
          <Line x1={kanan - s * 1.5} y1={H / 2} x2={kanan - s * 3.2} y2={H / 2} />
        </>
      );
    }
    default:
      return null;
  }
}

/** Ornamen dekoratif (tidak menangkap sentuhan, disembunyikan dari pembaca layar). */
export default function Ornamen({
  motif,
  color = "#fef08a",
  opacity = 0.3,
  strokeWidth = 1.6,
  skala = 1,
  maks,
  letak = "kananAtas",
  width,
  height,
}: Props) {
  const fixed = typeof width === "number" && typeof height === "number";
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(fixed ? { w: width as number, h: height as number } : null);

  // Ukur bidang induk dalam piksel; ukuran persen pada react-native-svg di Android bisa tidak penuh.
  const onLayout = React.useCallback(
    (e: LayoutChangeEvent) => {
      if (fixed) return;
      const { width: w, height: h } = e.nativeEvent.layout;
      setSize((p) => (p && Math.abs(p.w - w) < 0.5 && Math.abs(p.h - h) < 0.5 ? p : { w, h }));
    },
    [fixed]
  );

  const a11y =
    Platform.OS === "web"
      ? ({ "aria-hidden": true } as object)
      : { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const };
  const box = fixed
    ? { position: "absolute" as const, left: 0, top: 0, width: width as number, height: height as number }
    : { position: "absolute" as const, left: 0, top: 0, right: 0, bottom: 0 };

  let isi: React.ReactNode = null;
  if (size && size.w > 0 && size.h > 0) {
    const { w, h } = size;
    // Satuan ukuran: tinggi bidang, dibatasi lebar (sidebar sempit) dan `maks` (card tinggi)
    const u = Math.min(h, w * 0.6, maks ?? Infinity) * skala;
    const cermin = I18nManager.isRTL ? `translate(${w} 0) scale(-1 1)` : undefined;
    isi = (
      <Svg width={w} height={h} style={{ opacity }}>
        <G transform={cermin} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          {gambar(motif, w, h, u, color, letak)}
        </G>
      </Svg>
    );
  }

  return (
    <View pointerEvents="none" onLayout={onLayout} style={box} {...a11y}>
      {isi}
    </View>
  );
}
