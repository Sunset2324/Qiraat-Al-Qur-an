import { Platform } from "react-native";

/**
 * Minta widget digambar ulang dari dalam aplikasi. Hanya Android; di iOS/web tidak melakukan apa-apa.
 * Modul widget dimuat dinamis supaya build web tidak menyentuh native module-nya.
 */
export async function refreshWidget(name: "JadwalShalat" | "Murattal") {
  if (Platform.OS !== "android") return;
  try {
    const { requestWidgetUpdate } = require("react-native-android-widget");
    const { renderWidgetByName } = require("./widgetTaskHandler");
    await requestWidgetUpdate({
      widgetName: name,
      renderWidget: (info: any) => renderWidgetByName(name, info),
    });
  } catch (e) {
    console.warn("[widget] gagal memperbarui", name, e);
  }
}
