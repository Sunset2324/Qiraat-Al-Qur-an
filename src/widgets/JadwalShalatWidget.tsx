"use no memo";
import React from "react";
import { FlexWidget, TextWidget, OverlapWidget, SvgWidget } from "react-native-android-widget";
import { kawungSvg, kubahSvg } from "./widgetArt";

/** Satu baris waktu shalat yang ditampilkan widget. */
export interface WidgetPrayer {
  label: string;
  time: string;
  next: boolean;
}

/** Ukuran widget (dp) dari widgetInfo; dipakai agar gambar SVG pas memenuhi widget. */
export interface WidgetSize {
  width: number;
  height: number;
}

interface Props {
  title: string;
  city: string | null;
  prayers: WidgetPrayer[];
  nextLine: string | null;
  /** pesan bila jadwal belum bisa ditampilkan (belum pilih lokasi / gagal memuat) */
  message: string | null;
  updated: string;
  size?: WidgetSize;
}

// Warna mengikuti tema aplikasi (hijau tua + emas)
const BG = "#064e3b";
const CARD = "#0b6b50";
const CARD_EDGE = "#138a67";
const GOLD = "#fde68a";
const BATIK = "#fef08a";
const MUTED = "#a7f3d0";

// Ukuran default = ukuran minimum di app.json (250x110dp) bila widgetInfo tidak tersedia
const DEFAULT_SIZE: WidgetSize = { width: 250, height: 110 };
const PAD = 12;
const GAP = 6;
const HEADER_H = 18;
const FOOTER_H = 13;
const TEKS_H = 34; // ruang label + jam di bawah kubah

/** Widget Jadwal Shalat: 5 waktu hari ini dalam kotak berbentuk kubah, waktu berikutnya disorot emas. */
export function JadwalShalatWidget(p: Props) {
  const { width: W, height: H } = p.size ?? DEFAULT_SIZE;
  const n = Math.max(1, p.prayers.length || 5);
  const cellW = Math.max(36, Math.floor((W - PAD * 2 - GAP * (n - 1)) / n));
  // Tinggi kotak mengikuti tinggi widget; minimal cukup untuk teks + kubah kecil
  const cellH = Math.max(TEKS_H + 22, Math.min(110, Math.floor(H - PAD * 2 - HEADER_H - FOOTER_H - 8)));
  const domeH = cellH - TEKS_H;
  // Font menyesuaikan lebar kotak: di ukuran minimum (~40dp) "17:59" ukuran 15 tidak muat
  const fJam = cellW >= 54 ? 15 : cellW >= 46 ? 13 : 11.5;
  const fLabel = cellW >= 54 ? 10.5 : 9;

  return (
    <OverlapWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: "qiraat-al-qur-an://screen/jadwal-shalat/jadwal-shalat" }}
      accessibilityLabel={p.title}
      style={{ height: "match_parent", width: "match_parent", backgroundColor: BG, borderRadius: 20, overflow: "hidden" }}
    >
      {/* Latar batik kawung */}
      <SvgWidget svg={kawungSvg(W, H, { color: BATIK, opacity: 0.2, cell: 34, stroke: 1.8 })} style={{ width: W, height: H }} />

      <FlexWidget
        style={{
          height: "match_parent",
          width: "match_parent",
          padding: PAD,
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <TextWidget
            text={p.city ? `${p.title} · ${p.city}` : p.title}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 13, fontWeight: "700", color: "#ffffff" }}
          />
          {p.nextLine ? (
            <TextWidget text={p.nextLine} maxLines={1} style={{ fontSize: 12, fontWeight: "700", color: GOLD }} />
          ) : (
            <TextWidget text="" style={{ fontSize: 1 }} />
          )}
        </FlexWidget>

        {p.message ? (
          <TextWidget text={p.message} maxLines={3} style={{ fontSize: 13, color: MUTED }} />
        ) : (
          <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
            {p.prayers.map((x) => (
              <OverlapWidget key={x.label} style={{ width: cellW, height: cellH }}>
                <SvgWidget
                  svg={kubahSvg(cellW, cellH, {
                    fill: x.next ? GOLD : CARD,
                    stroke: x.next ? undefined : CARD_EDGE,
                    finial: GOLD,
                    bg: BG,
                    domeH,
                  })}
                  style={{ width: cellW, height: cellH }}
                />
                <FlexWidget
                  style={{
                    width: cellW,
                    height: cellH,
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    paddingBottom: 5,
                  }}
                >
                  <TextWidget text={x.label} maxLines={1} style={{ fontSize: fLabel, fontWeight: "600", color: x.next ? BG : MUTED }} />
                  <TextWidget text={x.time} maxLines={1} style={{ fontSize: fJam, fontWeight: "800", color: x.next ? BG : "#ffffff" }} />
                </FlexWidget>
              </OverlapWidget>
            ))}
          </FlexWidget>
        )}

        <TextWidget text={p.updated} maxLines={1} style={{ fontSize: 10, color: MUTED }} />
      </FlexWidget>
    </OverlapWidget>
  );
}
