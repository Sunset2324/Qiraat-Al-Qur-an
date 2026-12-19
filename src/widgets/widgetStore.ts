import AsyncStorage from "@react-native-async-storage/async-storage";
import { DICT, LANG_INDEX, type Language } from "../i18n/translations";

/**
 * Data yang dibaca widget layar utama (Android). Widget dirender di headless JS task,
 * jadi tidak bisa memakai context React: semua yang dibutuhkan disimpan di AsyncStorage.
 */

export const WIDGET_JADWAL = "JadwalShalat";
export const WIDGET_MURATTAL = "Murattal";

/** Aksi klik khusus widget murattal (ditangani widgetTaskHandler). */
export const ACTION_MURATTAL_TOGGLE = "MURATTAL_TOGGLE";
export const ACTION_MURATTAL_PREV = "MURATTAL_PREV";
export const ACTION_MURATTAL_NEXT = "MURATTAL_NEXT";

const MURATTAL_KEY = "widget_murattal_v1";

export interface MurattalWidgetState {
  surah: number;
  surahName: string;
  reciterName?: string;
  mushafId?: string;
  /** true = sedang bunyi; false = dijeda / berhenti */
  playing: boolean;
  /** true = ada sesi di pemutar aplikasi (aplikasi masih hidup) */
  active: boolean;
}

export async function saveMurattalState(s: MurattalWidgetState) {
  try {
    await AsyncStorage.setItem(MURATTAL_KEY, JSON.stringify(s));
  } catch {}
}

export async function loadMurattalState(): Promise<MurattalWidgetState | null> {
  try {
    const raw = await AsyncStorage.getItem(MURATTAL_KEY);
    return raw ? (JSON.parse(raw) as MurattalWidgetState) : null;
  } catch {
    return null;
  }
}

/** Penerjemah sederhana untuk headless task (bahasa dari kunci yang sama dengan LanguageContext). */
export async function loadT() {
  let lang: Language = "id";
  try {
    const saved = await AsyncStorage.getItem("app_language");
    if (saved === "id" || saved === "en" || saved === "ar") lang = saved;
  } catch {}
  const t = (key: string, params?: Record<string, string | number>) => {
    const row = DICT[key];
    let s = row ? row[LANG_INDEX[lang]] || row[1] || row[0] : key;
    if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(String(params[k]));
    return s;
  };
  return { t, lang };
}
