"use no memo";
import React from "react";
import {
  FlexWidget,
  TextWidget,
  SvgWidget,
  OverlapWidget,
} from "react-native-android-widget";
import { kawungSvg } from "./widgetArt";
import { ACTION_MURATTAL_TOGGLE } from "./widgetStore";

interface Props {
  title: string;
  subtitle: string;
  /** "toggle" = kontrol pemutar yang sedang hidup; "open" = buka aplikasi & putar; "app" = buka aplikasi saja */
  mode: "toggle" | "open" | "app";
  playing: boolean;
  /** deep link untuk mode "open" */
  uri?: string;
  buttonLabel: string;
  /** Ukuran widget (dp) dari widgetInfo, agar latar batik pas memenuhi widget */
  size?: { width: number; height: number };
}

const BG = "#064e3b";
const GOLD = "#fde68a";
const MUTED = "#a7f3d0";
const BATIK = "#fef08a";

const PLAY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="${BG}"/></svg>`;
const PAUSE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="${BG}"/></svg>`;

/** Widget Murattal: surah + qari terakhir, satu tombol putar/jeda. */
export function MurattalWidget(p: Props) {
  const button =
    p.mode === "toggle"
      ? { clickAction: ACTION_MURATTAL_TOGGLE }
      : p.mode === "open" && p.uri
        ? { clickAction: "OPEN_URI", clickActionData: { uri: p.uri } }
        : { clickAction: "OPEN_APP" };
  const W = p.size?.width ?? 250;
  const H = p.size?.height ?? 60;
  return (
    <OverlapWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: BG,
        borderRadius: 20,
        overflow: "hidden",
      }}
    >
      <SvgWidget
        svg={kawungSvg(W, H, {
          color: BATIK,
          opacity: 0.2,
          cell: 30,
          stroke: 1.8,
        })}
        style={{ width: W, height: H }}
      />
      <FlexWidget
        style={{
          height: "match_parent",
          width: "match_parent",
          paddingHorizontal: 12,
          flexDirection: "row",
          alignItems: "center",
          flexGap: 12,
        }}
      >
        <FlexWidget
          {...button}
          accessibilityLabel={p.buttonLabel}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: GOLD,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <SvgWidget
            svg={p.playing ? PAUSE : PLAY}
            style={{ width: 26, height: 26 }}
          />
        </FlexWidget>
        <FlexWidget style={{ flex: 1, flexDirection: "column" }}>
          <TextWidget
            text={p.title}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 15, fontWeight: "800", color: "#ffffff" }}
          />
          <TextWidget
            text={p.subtitle}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 12, color: MUTED }}
          />
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}
