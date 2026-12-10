import "react-native-gesture-handler";
import "./src/globals.css";
import { Platform } from "react-native";

// Widget layar utama Android (jadwal shalat & murattal) dirender oleh headless JS task.
if (Platform.OS === "android") {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  const { widgetTaskHandler } = require("./src/widgets/widgetTaskHandler");
  registerWidgetTaskHandler(widgetTaskHandler);
}

import "expo-router/entry";
