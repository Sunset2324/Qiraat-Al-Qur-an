import { View, Text, Pressable, ScrollView, Switch, Alert, Modal, Linking, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useState, useCallback } from "react";
import {
  Moon, Sun, Globe, Headphones, Play, 
  Bell, MapPin, Info, Mail, RotateCcw, X, Check, Clock, BookHeart, BookOpen
} from "lucide-react-native";
import { useTheme } from "../../src/context/ThemeContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { clearApiCache } from "../../src/utils/apiCache";
import Ornamen from "../../src/components/ui/Ornamen";
import { useIsTablet } from "../../src/hooks/useIsTablet";
import TabHeader from "../../src/components/ui/TabHeader";
import { WEBSITE_URL, CONTACT_EMAIL } from "../../src/config";
import { hasNotificationPermission, isAdzanEnabled, requestNotificationPermission, setAdzanEnabled, syncAdzanNotifications } from "../../src/services/adzanNotifications";
import { isDzikirNotifEnabled, setDzikirNotifEnabled, syncDzikirNotifications } from "../../src/services/dzikirNotifications";
import { isReadingReminderEnabled, setReadingReminderEnabled, syncReadingReminder } from "../../src/services/readingReminder";

// Buka tautan (https / mailto) di aplikasi luar; kalau gagal, tampilkan alamatnya
const openLink = async (url: string, title: string, fallbackText: string) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(title, fallbackText);
  }
};

export default function SettingsScreen() {
  const { isDarkMode, toggleTheme, theme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const isTablet = useIsTablet();
  const pad = isTablet ? 40 : 24;
  
  const [adhanNotification, setAdhanNotification] = useState(false);
  const [dzikirNotif, setDzikirNotif] = useState(false);
  const [readingReminder, setReadingReminder] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [backgroundPlay, setBackgroundPlay] = useState(true);
  const [lokasiShalat, setLokasiShalat] = useState<string>("");

  // Lokasi dibaca dari pilihan di layar Jadwal Shalat (satu sumber kebenaran)
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem("user_shalat_location")
        .then((s) => {
          const p = s ? JSON.parse(s) : null;
          const kota = p?.kota || p?.kabkota;
          setLokasiShalat(kota && p?.provinsi ? `${kota}, ${p.provinsi}` : "");
        })
        .catch(() => setLokasiShalat(""));
    }, [])
  );
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  // Switch hanya "aktif" kalau pengguna menyalakannya DAN izin notifikasi masih ada
  useFocusEffect(
    useCallback(() => {
      Promise.all([isAdzanEnabled(), hasNotificationPermission()])
        .then(([on, granted]) => setAdhanNotification(on && granted))
        .catch(() => setAdhanNotification(false));
      Promise.all([isDzikirNotifEnabled(), isReadingReminderEnabled(), hasNotificationPermission()])
        .then(([dz, rd, granted]) => {
          setDzikirNotif(dz && granted);
          setReadingReminder(rd && granted);
        })
        .catch(() => {
          setDzikirNotif(false);
          setReadingReminder(false);
        });
    }, [])
  );

  // Android 12+: alarm tepat waktu diatur pengguna di halaman khusus sistem
  const needsExactAlarm = Platform.OS === "android" && Number(Platform.Version) >= 31;
  const openExactAlarmSettings = () => {
    Linking.sendIntent("android.settings.REQUEST_SCHEDULE_EXACT_ALARM").catch(() => Linking.openSettings());
  };

  /** Nyalakan / matikan pengingat dzikir atau membaca; minta izin notifikasi dulu bila perlu. */
  const toggleReminder = async (kind: "dzikir" | "reading", on: boolean) => {
    const setUi = kind === "dzikir" ? setDzikirNotif : setReadingReminder;
    setUi(on);
    try {
      if (on && !(await requestNotificationPermission(t))) {
        setUi(false);
        Alert.alert(t(kind === "dzikir" ? 'dzikirReminder' : 'readingReminder'), t('adzanDeniedMsg'), [
          { text: t('later'), style: "cancel" },
          { text: t('openSettings'), onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      if (kind === "dzikir") {
        await setDzikirNotifEnabled(on);
        await syncDzikirNotifications(t, language);
        if (on && !(await AsyncStorage.getItem("user_shalat_location"))) {
          Alert.alert(t('dzikirReminder'), t('dzikirNeedLocationMsg'), [
            { text: t('later'), style: "cancel" },
            { text: t('prayerLocation'), onPress: () => router.push('/screen/jadwal-shalat/jadwal-shalat') },
          ]);
        }
      } else {
        await setReadingReminderEnabled(on);
        await syncReadingReminder(t);
      }
    } catch (e) {
      console.warn("[pengingat] gagal mengubah pengaturan:", e);
      setUi(false);
    }
  };

  const toggleAdhan = async (on: boolean) => {
    setAdhanNotification(on);
    try {
      if (on && !(await requestNotificationPermission(t))) {
        setAdhanNotification(false);
        Alert.alert(t('adhanNotification'), t('adzanDeniedMsg'), [
          { text: t('later'), style: "cancel" },
          { text: t('openSettings'), onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      await setAdzanEnabled(on);
      await syncAdzanNotifications(t);
      if (!on) return;
      if (!(await AsyncStorage.getItem("user_shalat_location"))) {
        Alert.alert(t('adhanNotification'), t('adzanNeedLocationMsg'), [
          { text: t('later'), style: "cancel" },
          { text: t('prayerLocation'), onPress: () => router.push('/screen/jadwal-shalat/jadwal-shalat') },
        ]);
      } else if (Platform.OS === "android" && Number(Platform.Version) >= 33) {
        Alert.alert(t('adzanAccuracy'), t('adzanAccuracyMsg'), [
          { text: t('later'), style: "cancel" },
          { text: t('openSettings'), onPress: openExactAlarmSettings },
        ]);
      }
    } catch (e) {
      console.warn("[adzan] gagal mengubah pengaturan:", e);
      setAdhanNotification(false);
    }
  };

  const SettingItem = ({ icon: Icon, label, value, onPress, rightElement }: any) => (
    <Pressable 
      onPress={onPress} 
      className={`flex-row items-center justify-between border-b ${theme.border} active:opacity-70`}
      style={{ minHeight: isTablet ? 72 : 60 }}
      accessibilityRole={onPress ? "button" : undefined}
    >
      <View className="flex-row items-center gap-3 flex-1">
        <View className={`h-10 w-10 rounded-full items-center justify-center ${isDarkMode ? "bg-emerald-900/40" : "bg-emerald-100"}`}>
          <Icon size={20} color={isDarkMode ? "#34d399" : "#047857"} />
        </View>
        <View className="flex-1 py-2">
          <Text
            className={`${isTablet ? "text-base" : "text-sm"} font-semibold ${theme.text}`}
            style={{ writingDirection: language === 'ar' ? 'rtl' : 'ltr' }}
          >
            {label}
          </Text>
          {/* Baris yang punya switch: keterangan tampil di bawah judul */}
          {!!rightElement && !!value && (
            <Text className={`text-xs mt-0.5 ${theme.textMuted}`} style={{ writingDirection: language === 'ar' ? 'rtl' : 'ltr' }}>
              {value}
            </Text>
          )}
        </View>
      </View>
      {rightElement || (value ? (
        <Text
          numberOfLines={2}
          className={`${isTablet ? "text-base" : "text-sm"} ${theme.textMuted}`}
          style={{ flexShrink: 1, maxWidth: "45%", textAlign: language === 'ar' ? 'left' : 'right', marginStart: 8 }}
        >
          {value}
        </Text>
      ) : null)}
    </Pressable>
  );

  const getLanguageLabel = () => {
    if (language === 'id') return t('indonesian');
    if (language === 'en') return t('english');
    if (language === 'ar') return t('arabic');
    return t('indonesian');
  };

  const languages = [
    { code: 'id', label: t('indonesian'), flag: '🇮🇩' },
    { code: 'en', label: t('english'), flag: '🇬🇧' },
    { code: 'ar', label: t('arabic'), flag: '🇦🇪' },
  ];

  return (
    <SafeAreaView className={`flex-1 ${theme.bg}`} edges={['top']}>
      {/* Header ringkas: batik + kaligrafi */}
      <TabHeader motif="roset12" title={t('settings')} arabic="الإعدادات" />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 }}>
        <View style={isTablet ? { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", paddingHorizontal: pad - 12 } : undefined}>
        
        {/* THEME & UMUM */}
        <View className={isTablet ? "pt-6" : "px-6 pt-6"} style={isTablet ? { width: "50%", paddingHorizontal: 12 } : undefined}>
          <Text className={`text-xs font-extrabold uppercase tracking-wider mb-3 ml-2 ${theme.textMuted}`}>{t('general')}</Text>
          <View className={`rounded-3xl border ${theme.border} ${theme.bgCard} px-5`}>
            <SettingItem 
              icon={isDarkMode ? Moon : Sun} 
              label={t('darkMode')} 
              rightElement={
                <Switch
                  value={isDarkMode}
                  onValueChange={toggleTheme}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
            <SettingItem 
              icon={Globe} 
              label={t('language')} 
              value={getLanguageLabel()} 
              onPress={() => setShowLanguageModal(true)}
            />
          </View>
        </View>

        {/* AUDIO & PEMUTARAN */}
        <View className={isTablet ? "pt-6" : "px-6 pt-6"} style={isTablet ? { width: "50%", paddingHorizontal: 12 } : undefined}>
          <Text className={`text-xs font-extrabold uppercase tracking-wider mb-3 ml-2 ${theme.textMuted}`}>{t('audioPlayback')}</Text>
          <View className={`rounded-3xl border ${theme.border} ${theme.bgCard} px-5`}>
            <SettingItem 
              icon={Play} 
              label={t('autoPlayNext')} 
              rightElement={
                <Switch
                  value={autoPlay}
                  onValueChange={setAutoPlay}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
            <SettingItem 
              icon={Headphones} 
              label={t('playInBackground')} 
              rightElement={
                <Switch
                  value={backgroundPlay}
                  onValueChange={setBackgroundPlay}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
          </View>
        </View>

        {/* NOTIFIKASI & JADWAL SHALAT */}
        <View className={isTablet ? "pt-6" : "px-6 pt-6"} style={isTablet ? { width: "50%", paddingHorizontal: 12 } : undefined}>
          <Text className={`text-xs font-extrabold uppercase tracking-wider mb-3 ml-2 ${theme.textMuted}`}>{t('notificationPrayer')}</Text>
          <View className={`rounded-3xl border ${theme.border} ${theme.bgCard} px-5`}>
            <SettingItem 
              icon={Bell} 
              label={t('adhanNotification')} 
              rightElement={
                <Switch
                  value={adhanNotification}
                  onValueChange={toggleAdhan}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
            {adhanNotification && needsExactAlarm && (
              <SettingItem 
                icon={Clock} 
                label={t('adzanAccuracy')} 
                onPress={openExactAlarmSettings}
              />
            )}
            <SettingItem 
              icon={BookHeart} 
              label={t('dzikirReminder')} 
              value={t('dzikirReminderDesc')}
              rightElement={
                <Switch
                  value={dzikirNotif}
                  onValueChange={(v) => toggleReminder("dzikir", v)}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
            <SettingItem 
              icon={BookOpen} 
              label={t('readingReminder')} 
              value={t('readingReminderDesc')}
              rightElement={
                <Switch
                  value={readingReminder}
                  onValueChange={(v) => toggleReminder("reading", v)}
                  trackColor={{ false: "#d1d5db", true: "#059669" }}
                  thumbColor="#ffffff"
                />
              }
            />
            <SettingItem 
              icon={MapPin} 
              label={t('prayerLocation')} 
              value={lokasiShalat || t('locationNotSet')}
              onPress={() => router.push('/screen/jadwal-shalat/jadwal-shalat')}
            />
          </View>
        </View>

        {/* TENTANG APLIKASI */}
        <View className={isTablet ? "pt-6 pb-6" : "px-6 pt-6 pb-6"} style={isTablet ? { width: "50%", paddingHorizontal: 12 } : undefined}>
          <Text className={`text-xs font-extrabold uppercase tracking-wider mb-3 ml-2 ${theme.textMuted}`}>{t('about')}</Text>
          <View className={`rounded-3xl border ${theme.border} ${theme.bgCard} px-5`}>
            <SettingItem 
              icon={Info} 
              label={t('appVersion')} 
              value="v1.0.0" 
            />
            <SettingItem 
              icon={RotateCcw} 
              label={t('resetSettings')} 
              onPress={() => {
                setAutoPlay(false);
                setBackgroundPlay(true);
                toggleAdhan(false);
                toggleReminder("dzikir", false);
                toggleReminder("reading", false);
                clearApiCache();
                Alert.alert(t('success'), t('resetMsg'));
              }}
            />
          </View>
        </View>
        </View>
      </ScrollView>

      {/* FOOTER */}
      <View className={`absolute bottom-0 left-0 right-0 ${theme.footerBg || 'bg-emerald-800'} px-6 pt-5 pb-8 overflow-hidden`}>
        <Ornamen motif="arkade" opacity={0.26} />
        <Text className="text-white text-center text-sm font-bold mb-3 tracking-wider">{t('aboutUs')}</Text>
        <View className="flex-row items-center justify-center gap-8">
          <Pressable
            className="items-center active:opacity-70"
            accessibilityRole="link"
            accessibilityLabel={t('contactUs')}
            onPress={() => openLink(`mailto:${CONTACT_EMAIL}`, t('contactUs'), `Email: ${CONTACT_EMAIL}`)}
          >
            <View className="bg-white/20 p-3 rounded-full"><Mail size={24} color="#fff" /></View>
          </Pressable>
          <Pressable
            className="items-center active:opacity-70"
            accessibilityRole="link"
            accessibilityLabel={t('website')}
            onPress={() => openLink(WEBSITE_URL, t('https://alqiraat.app/'), WEBSITE_URL)}
          >
            <View className="bg-white/20 p-3 rounded-full"><Globe size={24} color="#fff" /></View>
          </Pressable>
        </View>
      </View>

      {/* MODAL PEMILIHAN BAHASA */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showLanguageModal}
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 px-6">
          <View className={`w-full rounded-3xl p-6 ${theme.bgCard} border ${theme.border} shadow-lg`}>
            <View className="flex-row justify-between items-center mb-4">
              <Text className={`text-lg font-bold ${theme.text}`}>{t('selectLanguage')}</Text>
              <Pressable onPress={() => setShowLanguageModal(false)}>
                <X size={24} color={theme.mutedColor} />
              </Pressable>
            </View>
            
            <View className="gap-3">
              {languages.map((lang) => (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    setLanguage(lang.code as any);
                    setShowLanguageModal(false);
                  }}
                  className={`flex-row items-center justify-between p-4 rounded-xl border ${
                    language === lang.code ? "border-emerald-500 bg-emerald-500/10" : theme.border
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <Text className="text-2xl">{lang.flag}</Text>
                    <Text className={`text-base font-medium ${language === lang.code ? "text-emerald-600 font-bold" : theme.text}`}>
                      {lang.label}
                    </Text>
                  </View>
                  {language === lang.code && (
                    <Check size={20} color="#059669" />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}