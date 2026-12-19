import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { CHANNEL_REMINDER, cancelByKind, ensureReminderChannel, type Translate } from "./notifShared";

/**
 * Pengingat membaca: muncul bila aplikasi tidak dibuka selama 24 jam penuh.
 * Caranya: setiap kali aplikasi dibuka / kembali ke depan, pengingat lama dibatalkan dan
 * dijadwalkan ulang 24 jam dari sekarang. Selama pengguna rutin membuka aplikasi, notifikasi
 * ini tidak pernah sampai.
 */

const ENABLED_KEY = "reading_reminder_enabled";
const AFTER_MS = 24 * 60 * 60 * 1000;

export const isReadingReminderEnabled = async () => (await AsyncStorage.getItem(ENABLED_KEY)) === "1";
export const setReadingReminderEnabled = (on: boolean) => AsyncStorage.setItem(ENABLED_KEY, on ? "1" : "0");

async function run(t: Translate): Promise<void> {
  await cancelByKind("reading");
  const granted = (await Notifications.getPermissionsAsync()).granted;
  if (!(await isReadingReminderEnabled()) || !granted) return;
  await ensureReminderChannel(t);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: t("readTitle"),
      body: t("readBody"),
      sound: "default",
      data: { kind: "reading", url: "/mushaf" },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + AFTER_MS), channelId: CHANNEL_REMINDER },
  });
}

let queue: Promise<void> = Promise.resolve();
export function syncReadingReminder(t: Translate): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  queue = queue.then(() => run(t)).catch((e) => console.warn("[reading] gagal menjadwalkan:", e));
  return queue;
}
