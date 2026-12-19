import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

/**
 * Hal bersama untuk semua notifikasi lokal aplikasi (adzan, pengingat dzikir, pengingat membaca).
 * Setiap notifikasi membawa data.kind, supaya satu jenis bisa dijadwal ulang tanpa menghapus jenis lain.
 */

export type NotifKind = "adzan" | "dzikir" | "reading";
export type Translate = (key: string, params?: Record<string, string | number>) => string;

export const CHANNEL_REMINDER = "pengingat";

/** Batalkan notifikasi terjadwal satu jenis. Notifikasi lama tanpa `kind` dianggap adzan (versi sebelumnya). */
export async function cancelByKind(kind: NotifKind) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const mine = all.filter((n) => {
    const k = (n.content.data as any)?.kind;
    return k === kind || (kind === "adzan" && !k);
  });
  await Promise.all(mine.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/** Channel Android untuk pengingat (dzikir & membaca): bunyi standar, tidak setinggi adzan. */
export async function ensureReminderChannel(t: Translate) {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_REMINDER, {
    name: t("reminderChannel"),
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: "default",
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
