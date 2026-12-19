import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { getJadwalShalat } from "./quranService";
import { findTodaySchedule } from "../utils/jadwalShalat";
import { LOKASI_KEY, PRAYER_KEYS, toMinutes } from "../hooks/useJadwalHariIni";
import { cancelByKind, ensureReminderChannel } from "./notifShared";

const ENABLED_KEY = "adzan_notif_enabled";
const SCHEDULED_FOR_KEY = "adzan_notif_lokasi"; // lokasi dari jadwal yang sedang terpasang
const CHANNEL_ID = "adzan";
// 7 hari x 5 waktu = 35 notifikasi (di bawah batas 64 milik iOS). Diperpanjang tiap app dibuka.
const DAYS_AHEAD = 7;

type Translate = (key: string, params?: Record<string, string | number>) => string;

if (Platform.OS !== "web") {
  // Tanpa handler ini notifikasi tidak tampil saat app sedang terbuka.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Default mati: notifikasi baru aktif setelah pengguna menyalakannya sendiri. */
export const isAdzanEnabled = async () => (await AsyncStorage.getItem(ENABLED_KEY)) === "1";

export const setAdzanEnabled = (on: boolean) => AsyncStorage.setItem(ENABLED_KEY, on ? "1" : "0");

export const hasNotificationPermission = async () => (await Notifications.getPermissionsAsync()).granted;

const ensureChannel = async (name: string) => {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name,
    importance: Notifications.AndroidImportance.HIGH,
    sound: "default",
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
};

export async function requestNotificationPermission(t: Translate): Promise<boolean> {
  // Android 13+: dialog izin baru muncul kalau sudah ada minimal satu channel.
  await ensureChannel(t("adhanNotification"));
  await ensureReminderChannel(t);
  if (await hasNotificationPermission()) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function run(t: Translate): Promise<void> {
  const cancel = async () => {
    // Hanya notifikasi adzan: pengingat dzikir & membaca dijadwalkan terpisah dan tidak boleh ikut terhapus
    await cancelByKind("adzan");
    await AsyncStorage.removeItem(SCHEDULED_FOR_KEY);
  };

  if (!(await isAdzanEnabled()) || !(await hasNotificationPermission())) return cancel();

  const saved = await AsyncStorage.getItem(LOKASI_KEY);
  const p = saved ? JSON.parse(saved) : null;
  const provinsi: string | undefined = p?.provinsi;
  const kota: string | undefined = p?.kota || p?.kabkota;
  if (!provinsi || !kota) return cancel();

  // Jadwal lokasi lama tidak boleh tetap berbunyi setelah lokasi diganti, sekalipun pengambilan gagal.
  const lokasiId = `${provinsi}|${kota}`;
  const previous = await AsyncStorage.getItem(SCHEDULED_FOR_KEY);
  if (previous && previous !== lokasiId) await cancel();

  const now = new Date();
  const months = new Map<string, unknown>();
  const upcoming: { date: Date; labelKey: string; time: string }[] = [];

  try {
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const monthId = `${day.getFullYear()}-${day.getMonth() + 1}`;
      if (!months.has(monthId)) {
        months.set(monthId, await getJadwalShalat(provinsi, kota, day.getMonth() + 1, day.getFullYear()));
      }
      const row = findTodaySchedule(months.get(monthId), day);
      if (!row) continue;
      for (const prayer of PRAYER_KEYS) {
        const min = toMinutes(row[prayer.key] ?? (prayer.key === "dzuhur" ? row.dhuhur : undefined));
        if (min === null) continue;
        // Jam jadwal dianggap sama dengan zona waktu HP.
        const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(min / 60), min % 60);
        if (date <= now) continue;
        const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
        upcoming.push({ date, labelKey: prayer.label, time });
      }
    }
  } catch (e) {
    // Gagal ambil bulan berikutnya: tetap pasang yang sudah didapat.
    console.warn("[adzan] gagal mengambil jadwal:", e);
  }
  // Tidak dapat apa-apa (mis. offline): biarkan jadwal yang sudah terpasang.
  if (upcoming.length === 0) return;

  await ensureChannel(t("adhanNotification"));
  await cancel();
  await AsyncStorage.setItem(SCHEDULED_FOR_KEY, lokasiId);
  for (const item of upcoming) {
    const prayer = t(item.labelKey);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t("adzanTitle", { prayer }),
        body: t("adzanBody", { prayer, time: item.time, city: kota }),
        sound: "default",
        data: { kind: "adzan", url: "/screen/jadwal-shalat/jadwal-shalat" },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.date, channelId: CHANNEL_ID },
    });
  }
}

let queue: Promise<void> = Promise.resolve();

/**
 * Samakan notifikasi terpasang dengan pengaturan, lokasi, dan bahasa saat ini.
 * Dijalankan berurutan supaya dua panggilan tidak saling menimpa. Tidak pernah melempar error.
 */
export function syncAdzanNotifications(t: Translate): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  queue = queue.then(() => run(t)).catch((e) => console.warn("[adzan] gagal menjadwalkan:", e));
  return queue;
}
