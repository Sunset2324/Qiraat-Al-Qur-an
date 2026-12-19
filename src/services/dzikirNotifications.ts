import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { getJadwalShalat } from "./quranService";
import { findTodaySchedule } from "../utils/jadwalShalat";
import { LOKASI_KEY, toMinutes } from "../hooks/useJadwalHariIni";
import { DZIKIR_SUNNAH, pick } from "../data/dzikirSunnah";
import { CHANNEL_REMINDER, cancelByKind, ensureReminderChannel, hhmm, type Translate } from "./notifShared";

/**
 * Pengingat dzikir & doa: 4 kali sehari, 30 menit SEBELUM waktu shalat.
 *   pagi   -> sebelum Subuh   (dzikir pagi)
 *   siang  -> sebelum Dzuhur  (doa harian bergilir)
 *   petang -> sebelum Ashar   (dzikir petang)
 *   malam  -> sebelum Isya    (doa harian bergilir)
 * 6 hari x 4 = 24 notifikasi (adzan 35 + ini 24 + pengingat membaca 1 = 60, di bawah batas 64 iOS).
 */

const ENABLED_KEY = "dzikir_notif_enabled";
const DAYS_AHEAD = 6;
const MINUTES_BEFORE = 30;

const SLOTS = [
  { slot: "pagi", prayerKey: "subuh", prayerLabel: "p_subuh", titleKey: "dzkTitlePagi", kat: "pagi" },
  { slot: "siang", prayerKey: "dzuhur", prayerLabel: "p_dzuhur", titleKey: "dzkTitleSiang", kat: "doa" },
  { slot: "petang", prayerKey: "ashar", prayerLabel: "p_ashar", titleKey: "dzkTitlePetang", kat: "petang" },
  { slot: "malam", prayerKey: "isya", prayerLabel: "p_isya", titleKey: "dzkTitleMalam", kat: "doa" },
] as const;

/** Default mati: aktif setelah pengguna menyalakannya di Pengaturan. */
export const isDzikirNotifEnabled = async () => (await AsyncStorage.getItem(ENABLED_KEY)) === "1";
export const setDzikirNotifEnabled = (on: boolean) => AsyncStorage.setItem(ENABLED_KEY, on ? "1" : "0");

const dayIndex = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

async function run(t: Translate, lang: string): Promise<void> {
  const granted = (await Notifications.getPermissionsAsync()).granted;
  if (!(await isDzikirNotifEnabled()) || !granted) return cancelByKind("dzikir");

  const saved = await AsyncStorage.getItem(LOKASI_KEY);
  const p = saved ? JSON.parse(saved) : null;
  const provinsi: string | undefined = p?.provinsi;
  const kota: string | undefined = p?.kota || p?.kabkota;
  if (!provinsi || !kota) return cancelByKind("dzikir");

  const now = new Date();
  const months = new Map<string, unknown>();
  const items: { date: Date; title: string; body: string; url: string }[] = [];
  try {
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const monthId = `${day.getFullYear()}-${day.getMonth() + 1}`;
      if (!months.has(monthId)) months.set(monthId, await getJadwalShalat(provinsi, kota, day.getMonth() + 1, day.getFullYear()));
      const row = findTodaySchedule(months.get(monthId), day);
      if (!row) continue;
      for (const s of SLOTS) {
        const min = toMinutes(row[s.prayerKey] ?? (s.prayerKey === "dzuhur" ? row.dhuhur : undefined));
        if (min === null) continue;
        const prayerAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(min / 60), min % 60);
        const date = new Date(prayerAt.getTime() - MINUTES_BEFORE * 60000);
        if (date <= now) continue;
        // Bacaan dipilih dari data dzikir bawaan, bergilir per hari
        const pool = DZIKIR_SUNNAH.filter((d) => d.kat === s.kat);
        const pickItem = pool.length ? pool[(dayIndex(day) + (s.slot === "malam" ? 7 : 0)) % pool.length] : null;
        const judul = pickItem ? pick(pickItem.judul, lang as any) : "";
        const prayer = t(s.prayerLabel);
        items.push({
          date,
          title: t(s.titleKey),
          body: t(s.kat === "doa" ? "dzkBodyDoa" : "dzkBodyDzikir", { prayer, time: hhmm(prayerAt), judul }),
          // pagi/petang -> daftar dzikir sesuai waktu; siang/malam -> langsung ke doa yang disarankan
          url: s.kat === "doa" && pickItem ? `/screen/dzikir-doa/detail/${pickItem.id}` : `/screen/dzikir-doa/dzikir-doa?tab=${s.kat}`,
        });
      }
    }
  } catch (e) {
    console.warn("[dzikir] gagal mengambil jadwal:", e);
  }
  // Offline / gagal total: biarkan pengingat yang sudah terpasang
  if (items.length === 0) return;

  await ensureReminderChannel(t);
  await cancelByKind("dzikir");
  for (const it of items) {
    await Notifications.scheduleNotificationAsync({
      content: { title: it.title, body: it.body, sound: "default", data: { kind: "dzikir", url: it.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: it.date, channelId: CHANNEL_REMINDER },
    });
  }
}

let queue: Promise<void> = Promise.resolve();
/** Samakan pengingat dzikir dengan pengaturan, lokasi, dan bahasa. Berurutan; tidak pernah melempar error. */
export function syncDzikirNotifications(t: Translate, lang: string): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  queue = queue.then(() => run(t, lang)).catch((e) => console.warn("[dzikir] gagal menjadwalkan:", e));
  return queue;
}
