"use no memo";
import React from "react";
import { FlexWidget, TextWidget, OverlapWidget, SvgWidget } from "react-native-android-widget";
import { ornamenSvg, kubahSvg } from "./widgetArt";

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
  /** Catatan motivasi kecil (shalat tepat waktu); disembunyikan bila widget terlalu pendek */
  note?: string | null;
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
const CELL_W_MAX = 50; // lebar maksimum satu kubah (dp)
const NOTE_H = 30; // ruang catatan motivasi (2 baris kecil)

/** Widget Jadwal Shalat: 5 waktu hari ini dalam kotak berbentuk kubah, waktu berikutnya disorot emas. */
export function JadwalShalatWidget(p: Props) {
  const { width: W, height: H } = p.size ?? DEFAULT_SIZE;
  const n = Math.max(1, p.prayers.length || 5);
  // Kotak kubah dibuat ramping: lebar dibatasi, sisa ruang dibagi rata di antara kubah
  const cellW = Math.max(36, Math.min(CELL_W_MAX, Math.floor((W - PAD * 2 - GAP * (n - 1)) / n)));
  // Catatan motivasi hanya tampil bila tinggi widget cukup (> ukuran minimum)
  const showNote = !!p.note && !p.message && H >= 150;
  const ruang = H - PAD * 2 - HEADER_H - FOOTER_H - 8 - (showNote ? NOTE_H : 0);
  // Tinggi kotak mengikuti ruang, tapi tidak lebih dari ~1,45x lebarnya supaya proporsi kubah tetap
  const cellH = Math.max(TEKS_H + 22, Math.min(110, Math.round(cellW * 1.45), Math.floor(ruang)));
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
      {/* Ornamen tunggal: medalion bintang delapan di sudut kanan atas (ruang kosong) */}
      <SvgWidget svg={ornamenSvg("medalion", W, H, { color: BATIK, opacity: 0.22 })} style={{ width: W, height: H }} />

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
          <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-around", alignItems: "flex-end" }}>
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

        {showNote ? (
          <TextWidget
            text={p.note as string}
            maxLines={2}
            truncate="END"
            style={{ fontSize: 10.5, fontStyle: "italic", color: GOLD, textAlign: "center", width: "match_parent" }}
          />
        ) : null}

        <TextWidget text={p.updated} maxLines={1} style={{ fontSize: 10, color: MUTED }} />
      </FlexWidget>
    </OverlapWidget>
  );
}
