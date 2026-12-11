"use no memo";
import React from "react";
import { FlexWidget, TextWidget } from "react-native-android-widget";

/** Satu baris waktu shalat yang ditampilkan widget. */
export interface WidgetPrayer {
  label: string;
  time: string;
  next: boolean;
}

interface Props {
  title: string;
  city: string | null;
  prayers: WidgetPrayer[];
  nextLine: string | null;
  /** pesan bila jadwal belum bisa ditampilkan (belum pilih lokasi / gagal memuat) */
  message: string | null;
  updated: string;
}

// Warna mengikuti tema aplikasi (hijau tua + emas)
const BG = "#064e3b";
const CARD = "#065f46";
const GOLD = "#fde68a";
const MUTED = "#a7f3d0";

/** Widget Jadwal Shalat: 5 waktu hari ini, waktu berikutnya disorot. Ketuk = buka layar Jadwal Shalat. */
export function JadwalShalatWidget(p: Props) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: "qiraat-al-qur-an://screen/jadwal-shalat/jadwal-shalat" }}
      accessibilityLabel={p.title}
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: BG,
        borderRadius: 20,
        padding: 12,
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
        <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between", flexGap: 6 }}>
          {p.prayers.map((x) => (
            <FlexWidget
              key={x.label}
              style={{
                flex: 1,
                flexDirection: "column",
                alignItems: "center",
                paddingVertical: 6,
                borderRadius: 12,
                backgroundColor: x.next ? GOLD : CARD,
              }}
            >
              <TextWidget text={x.label} maxLines={1} style={{ fontSize: 11, fontWeight: "600", color: x.next ? BG : MUTED }} />
              <TextWidget text={x.time} maxLines={1} style={{ fontSize: 15, fontWeight: "800", color: x.next ? BG : "#ffffff" }} />
            </FlexWidget>
          ))}
        </FlexWidget>
      )}

      <TextWidget text={p.updated} maxLines={1} style={{ fontSize: 10, color: MUTED }} />
    </FlexWidget>
  );
}
