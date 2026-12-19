"use no memo";
import React from "react";
import { FlexWidget, TextWidget, SvgWidget, OverlapWidget } from "react-native-android-widget";
import { ornamenSvg } from "./widgetArt";
import { ACTION_MURATTAL_NEXT, ACTION_MURATTAL_PREV, ACTION_MURATTAL_TOGGLE } from "./widgetStore";

/** Aksi klik untuk satu tombol widget. */
type Klik = { clickAction: string; clickActionData?: Record<string, string> } | null;

interface Props {
  title: string;
  subtitle: string;
  /** "toggle" = kontrol pemutar yang sedang hidup; "open" = buka aplikasi & putar; "app" = buka aplikasi saja */
  mode: "toggle" | "open" | "app";
  playing: boolean;
  /** deep link untuk mode "open" */
  uri?: string;
  buttonLabel: string;
  /** Tombol surah sebelumnya/selanjutnya; null = tidak tersedia (mis. di Al-Fatihah / An-Nas) */
  prev?: Klik;
  next?: Klik;
  prevLabel?: string;
  nextLabel?: string;
  /** Ukuran widget (dp) dari widgetInfo, agar latar batik pas memenuhi widget */
  size?: { width: number; height: number };
}

const BG = "#064e3b";
const GOLD = "#fde68a";
const MUTED = "#a7f3d0";
const BATIK = "#fef08a";
const SOFT = "rgba(255, 255, 255, 0.14)" as const;

const PLAY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="${BG}"/></svg>`;
const PAUSE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="${BG}"/></svg>`;
const ikonLewati = (arah: "prev" | "next", warna: string) =>
  arah === "prev"
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M6 5h2.4v14H6zM19 5v14L9.5 12z" fill="${warna}"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M15.6 5H18v14h-2.4zM5 5v14l9.5-7z" fill="${warna}"/></svg>`;

function TombolLewati({ arah, klik, label }: { arah: "prev" | "next"; klik: Klik; label?: string }) {
  const aktif = !!klik;
  return (
    <FlexWidget
      {...(klik ?? {})}
      accessibilityLabel={label}
      style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: SOFT, justifyContent: "center", alignItems: "center" }}
    >
      <SvgWidget svg={ikonLewati(arah, aktif ? "#ffffff" : "rgba(255,255,255,0.3)")} style={{ width: 18, height: 18 }} />
    </FlexWidget>
  );
}

/** Widget Murattal: surah + qari terakhir, tombol surah sebelumnya, putar/jeda, surah selanjutnya. */
export function MurattalWidget(p: Props) {
  const button =
    p.mode === "toggle"
      ? { clickAction: ACTION_MURATTAL_TOGGLE }
      : p.mode === "open" && p.uri
        ? { clickAction: "OPEN_URI", clickActionData: { uri: p.uri } }
        : { clickAction: "OPEN_APP" };
  const W = p.size?.width ?? 250;
  const H = p.size?.height ?? 60;
  const adaLewati = p.prev !== undefined || p.next !== undefined;

  return (
    <OverlapWidget
      clickAction="OPEN_APP"
      style={{ height: "match_parent", width: "match_parent", backgroundColor: BG, borderRadius: 20, overflow: "hidden" }}
    >
      {/* Ornamen tunggal: pita kawung tipis di tepi bawah */}
      <SvgWidget svg={ornamenSvg("pita", W, H, { color: BATIK, opacity: 0.32 })} style={{ width: W, height: H }} />
      <FlexWidget
        style={{ height: "match_parent", width: "match_parent", paddingHorizontal: 14, flexDirection: "row", alignItems: "center", flexGap: 12 }}
      >
        <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
          <TextWidget text={p.title} maxLines={1} truncate="END" style={{ fontSize: 15, fontWeight: "800", color: "#ffffff" }} />
          <TextWidget text={p.subtitle} maxLines={1} truncate="END" style={{ fontSize: 12, color: MUTED }} />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: "row", alignItems: "center", flexGap: 8 }}>
          {adaLewati ? <TombolLewati arah="prev" klik={p.prev ?? null} label={p.prevLabel} /> : null}
          <FlexWidget
            {...button}
            accessibilityLabel={p.buttonLabel}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: GOLD, justifyContent: "center", alignItems: "center" }}
          >
            <SvgWidget svg={p.playing ? PAUSE : PLAY} style={{ width: 26, height: 26 }} />
          </FlexWidget>
          {adaLewati ? <TombolLewati arah="next" klik={p.next ?? null} label={p.nextLabel} /> : null}
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}
