// @ts-ignore NativeWind's global stylesheet is loaded at runtime.
import "../src/globals.css";

import { Slot, useSegments, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, Text, TextInput, Platform, PermissionsAndroid, Alert, AppState, useWindowDimensions } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect, useRef } from "react";
import { setAudioModeAsync } from "expo-audio";
import { useIsTablet } from "../src/hooks/useIsTablet";
import { useFonts, AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran";
import { ThemeProvider, useTheme } from "../src/context/ThemeContext";
import { LanguageProvider, useLanguage } from "../src/context/LanguageContext";
import { syncAdzanNotifications } from "../src/services/adzanNotifications";
import { syncDzikirNotifications } from "../src/services/dzikirNotifications";
import { syncReadingReminder } from "../src/services/readingReminder";
import * as Notifications from "expo-notifications";
import { PlayerProvider, usePlayer } from "../src/context/PlayerContext";
import MiniPlayer from "../src/components/MiniPlayer";
import SecurityBanner from "../src/components/SecurityBanner";
import SecurityLock from "../src/components/SecurityLock";
import { SecurityProvider } from "../src/context/SecurityContext";
import ErrorBoundary, { IS_PREVIEW } from "../src/components/ErrorBoundary";
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

// Batasi pembesaran font sistem agar layout tidak pecah di HP dengan font scale besar
// (teks tetap membesar sampai 1.3x demi aksesibilitas).
(Text as any).defaultProps = { ...((Text as any).defaultProps || {}), maxFontSizeMultiplier: 1.3 };
(TextInput as any).defaultProps = { ...((TextInput as any).defaultProps || {}), maxFontSizeMultiplier: 1.3 };

// Nonaktifkan strict mode warning di development
configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false, 
});

// Hanya build PREVIEW: tampilkan error JS yang tak tertangkap (mis. di event handler / promise) sebagai
// peringatan di layar, alih-alih app langsung tertutup. Production tetap memakai perilaku bawaan.
declare const ErrorUtils: any;
if (IS_PREVIEW && typeof ErrorUtils !== "undefined" && !(globalThis as any).__previewErrHandler) {
  (globalThis as any).__previewErrHandler = true;
  ErrorUtils.setGlobalHandler((e: any, isFatal?: boolean) => {
    try {
      Alert.alert(
        `[preview] ${isFatal ? "FATAL" : "error"}`,
        `${e?.name ?? "Error"}: ${e?.message ?? String(e)}\n\n${String(e?.stack ?? "").split("\n").slice(0, 8).join("\n")}`
      );
    } catch {
      /* abaikan */
    }
  });
}

// Mini player di luar tab (di dalam tab, dia ditaruh di atas tab bar oleh app/(tabs)/_layout.tsx).
// Disembunyikan hanya di splash. Layar surah juga menampilkannya.
function GlobalMiniPlayer() {
  const segments = useSegments() as string[];
  const { session } = usePlayer();
  const isTablet = useIsTablet();
  if (!session) return null;
  // HP: pemutar mini ada di tab bar bawah. Tablet: tab bar jadi sidebar, jadi tampil di sini.
  if (segments.length === 0 || (segments[0] === "(tabs)" && !isTablet)) return null;
  return <MiniPlayer withSafeBottom />;
}

function RootLayoutContent() {
  const { isDarkMode } = useTheme();
  const { t, language } = useLanguage();

  // Perpanjang jadwal notifikasi (adzan, pengingat dzikir) dan geser pengingat membaca 24 jam ke depan
  // saat app dibuka, kembali ke depan, atau bahasa berganti
  useEffect(() => {
    const syncAll = () => {
      syncAdzanNotifications(t);
      syncDzikirNotifications(t, language);
      syncReadingReminder(t);
    };
    syncAll();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") syncAll();
    });
    return () => sub.remove();
  }, [t, language]);

  // Notifikasi diketuk (termasuk yang membuka app dari keadaan tertutup) -> buka layar tujuannya
  const lastResponse = Platform.OS === "web" ? null : Notifications.useLastNotificationResponse();
  const handledRef = useRef<string | null>(null);
  useEffect(() => {
    if (!lastResponse) return;
    const id = lastResponse.notification.request.identifier;
    const url = (lastResponse.notification.request.content.data as any)?.url;
    if (handledRef.current === id || typeof url !== "string" || !url.startsWith("/")) return;
    handledRef.current = id;
    // beri waktu navigator siap saat cold start
    setTimeout(() => router.push(url as any), 300);
  }, [lastResponse]);

  // ─────────────────────────────────────────────────────────
  // 🎵 KONFIGURASI AUDIO GLOBAL (Background & Notifikasi Media)
  // ─────────────────────────────────────────────────────────
  // Orientasi: HP (sisi terpendek < 600 dp) dikunci portrait; tablet/foldable bebas rotasi
  // (Android 16 mengabaikan kunci orientasi di layar besar, jadi tata letak harus siap berotasi).
  const { width: winW, height: winH } = useWindowDimensions();
  const isLargeScreen = Math.min(winW, winH) >= 600;
  useEffect(() => {
    (async () => {
      try {
        if (isLargeScreen) await ScreenOrientation.unlockAsync();
        else await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      } catch {
        // gagal mengatur orientasi = biarkan default, jangan ganggu aplikasi
      }
    })();
  }, [isLargeScreen]);

  useEffect(() => {
    const setupAudio = async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true, // tetap bunyi meski HP mode silent (iOS)
          shouldPlayInBackground: true, // tetap jalan saat app di-minimize
          interruptionMode: "doNotMix", // wajib doNotMix agar kontrol lock screen/notifikasi aktif
        });
      } catch (error) {
        console.error("Gagal mengatur mode audio:", error);
      }
    };

    // Android 13+: notifikasi media butuh izin POST_NOTIFICATIONS
    const requestNotifPermission = async () => {
      if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
        try {
          await PermissionsAndroid.request("android.permission.POST_NOTIFICATIONS" as any);
        } catch (error) {
          console.warn("Gagal meminta izin notifikasi:", error);
        }
      }
    };

    setupAudio();
    requestNotifPermission();
  }, []);

  return (
    <View className={`flex-1 ${isDarkMode ? "bg-[#1a1a1a]" : "bg-[#fbf8ef]"}`}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />
      <SecurityBanner />
      <SecurityLock />
      {/* Tablet/layar lebar: konten dibatasi 1180 dp dan di tengah, HP tetap penuh */}
      <View className="flex-1" style={{ width: "100%", maxWidth: 1180, alignSelf: "center" }}>
        <View className="flex-1">
          <ErrorBoundary>
            <Slot />
          </ErrorBoundary>
        </View>
        <GlobalMiniPlayer />
      </View>
    </View>
  );
}

export default function RootLayout() {
  // Muat font Arab sebelum menampilkan app. Kalau gagal dimuat, app tetap jalan
  // dengan font sistem (error dianggap sudah selesai).
  const [fontsLoaded, fontError] = useFonts({
    AmiriQuran_400Regular,
    UthmanicHafs: require("../assets/fonts/UthmanicHafs.otf"),
  });
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: "#fbf8ef" }} />;
  }

  return (
    <ThemeProvider>
      <LanguageProvider>
        <SecurityProvider>
          <PlayerProvider>
            <RootLayoutContent />
          </PlayerProvider>
        </SecurityProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}