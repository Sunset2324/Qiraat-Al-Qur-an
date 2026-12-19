"use no memo";
import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { JadwalShalatWidget, type WidgetPrayer, type WidgetSize } from "./JadwalShalatWidget";
import { MurattalWidget } from "./MurattalWidget";
import { ACTION_MURATTAL_NEXT, ACTION_MURATTAL_PREV, ACTION_MURATTAL_TOGGLE, WIDGET_JADWAL, WIDGET_MURATTAL, loadMurattalState, loadT, saveMurattalState } from "./widgetStore";
import { murattalBridge } from "./murattalBridge";
import { getJadwalShalat } from "../services/quranService";
import { findTodaySchedule } from "../utils/jadwalShalat";
import { LOKASI_KEY, PRAYER_KEYS, computeNext, toMinutes } from "../hooks/useJadwalHariIni";

const pad2 = (n: number) => String(n).padStart(2, "0");

async function renderJadwal(size?: WidgetSize) {
  const { t } = await loadT();
  const now = new Date();
  const updated = t("widgetUpdated", { time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}` });
  let city: string | null = null;
  try {
    const saved = await AsyncStorage.getItem(LOKASI_KEY);
    const p = saved ? JSON.parse(saved) : null;
    const provinsi = p?.provinsi;
    const kota = p?.kota || p?.kabkota;
    if (!provinsi || !kota) {
      return <JadwalShalatWidget title={t("featPrayer")} city={null} prayers={[]} nextLine={null} message={t("widgetSetLocation")} updated={updated} size={size} />;
    }
    city = String(kota);
    // Sumber & cache yang sama dengan aplikasi (cachedRequest)
    const data = await getJadwalShalat(provinsi, kota, now.getMonth() + 1, now.getFullYear());
    const row = findTodaySchedule(data, now);
    if (!row) throw new Error("not_today");
    const next = computeNext(row, now);
    const prayers: WidgetPrayer[] = PRAYER_KEYS.map((k) => {
      const raw = row[k.key] ?? (k.key === "dzuhur" ? row.dhuhur : undefined);
      const min = toMinutes(raw);
      const time = min === null ? "--:--" : `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;
      return { label: t(k.label), time, next: !!next && next.labelKey === k.label };
    });
    const nextLine = next ? t("widgetNext", { name: t(next.tomorrow ? "p_subuhTomorrow" : next.labelKey), time: next.time }) : null;
    // Catatan motivasi bergiliran per hari (widgetMotiv1..6)
    const hariKe = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    const note = t(`widgetMotiv${(hariKe % 6) + 1}`);
    return (
      <JadwalShalatWidget title={t("featPrayer")} city={city} prayers={prayers} nextLine={nextLine} message={null} updated={updated} note={note} size={size} />
    );
  } catch {
    return <JadwalShalatWidget title={t("featPrayer")} city={city} prayers={[]} nextLine={null} message={t("widgetLoadFailed")} updated={updated} size={size} />;
  }
}

async function renderMurattal(size?: WidgetSize) {
  const { t } = await loadT();
  const s = await loadMurattalState();
  // Kontrol langsung hanya bila pemutar aplikasi masih hidup di runtime ini
  const live = !!murattalBridge.current?.hasSession();
  if (!s) {
    return <MurattalWidget title={t("widgetMurattal")} subtitle={t("widgetMurattalEmpty")} mode="app" playing={false} buttonLabel={t("widgetOpenApp")} size={size} />;
  }
  const subtitle = s.reciterName ? s.reciterName : t("widgetMurattal");
  const openUri = (n: number) =>
    `qiraat-al-qur-an://screen/surah/${n}?${s.mushafId ? `mushafId=${encodeURIComponent(s.mushafId)}&` : ""}autoplay=1`;
  // Surah sebelumnya/selanjutnya: kontrol langsung bila pemutar hidup, selain itu buka & putar surah itu
  const lewati = (n: number, aksi: string) =>
    n < 1 || n > 114 ? null : live && s.active ? { clickAction: aksi } : { clickAction: "OPEN_URI", clickActionData: { uri: openUri(n) } };
  const nav = {
    prev: lewati(s.surah - 1, ACTION_MURATTAL_PREV),
    next: lewati(s.surah + 1, ACTION_MURATTAL_NEXT),
    prevLabel: t("widgetPrevSurah"),
    nextLabel: t("widgetNextSurah"),
  };
  if (live && s.active) {
    return (
      <MurattalWidget
        title={s.surahName}
        subtitle={subtitle}
        mode="toggle"
        playing={s.playing}
        buttonLabel={s.playing ? t("cmpPause") : t("widgetPlay")}
        {...nav}
        size={size}
      />
    );
  }
  return (
    <MurattalWidget
      title={s.surahName}
      subtitle={subtitle}
      mode="open"
      playing={false}
      uri={openUri(s.surah)}
      buttonLabel={t("widgetPlay")}
      {...nav}
      size={size}
    />
  );
}

/** Dipakai juga oleh updateWidgets.ts (requestWidgetUpdate dari dalam aplikasi). */
export async function renderWidgetByName(name: string, info?: { width?: number; height?: number }) {
  // Ukuran dari widgetInfo (dp); tanpa info, komponen memakai ukuran minimum dari app.json
  const size = info?.width && info?.height ? { width: Math.round(info.width), height: Math.round(info.height) } : undefined;
  return name === WIDGET_MURATTAL ? renderMurattal(size) : renderJadwal(size);
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const name = props.widgetInfo.widgetName;
  switch (props.widgetAction) {
    case "WIDGET_ADDED":
    case "WIDGET_UPDATE":
    case "WIDGET_RESIZED":
      props.renderWidget(await renderWidgetByName(name, props.widgetInfo));
      break;
    case "WIDGET_CLICK":
      if (name === WIDGET_MURATTAL && props.clickAction === ACTION_MURATTAL_TOGGLE) {
        const ctl = murattalBridge.current;
        if (ctl?.hasSession()) {
          ctl.toggle();
          // tampilkan ikon baru seketika; PlayerContext menyimpan status sebenarnya sesudahnya
          const s = await loadMurattalState();
          if (s) await saveMurattalState({ ...s, playing: !s.playing });
        } else {
          // Aplikasi sudah tidak hidup: tandai tidak aktif supaya tombol berganti jadi "buka & putar"
          const s = await loadMurattalState();
          if (s) await saveMurattalState({ ...s, active: false, playing: false });
        }
      }
      if (name === WIDGET_MURATTAL && (props.clickAction === ACTION_MURATTAL_PREV || props.clickAction === ACTION_MURATTAL_NEXT)) {
        const ctl = murattalBridge.current;
        const s = await loadMurattalState();
        const n = s ? s.surah + (props.clickAction === ACTION_MURATTAL_PREV ? -1 : 1) : 0;
        if (ctl?.hasSession() && s && n >= 1 && n <= 114) {
          // PlayerContext menyimpan surah baru & menggambar ulang widget setelah surah termuat
          await ctl.playSurah(n);
        } else if (s) {
          await saveMurattalState({ ...s, active: false, playing: false });
        }
      }
      props.renderWidget(await renderWidgetByName(name, props.widgetInfo));
      break;
    default:
      break;
  }
}

export { WIDGET_JADWAL, WIDGET_MURATTAL };
