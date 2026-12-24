import type { ExpoConfig } from "expo/config";

// النطاق وعنوان الخادم يُضبطان عند البناء (انظر docs/deployment.md)
const api = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";
const domain = new URL(api).hostname;
const published = api.startsWith("https://");
if (process.env.EAS_BUILD_PROFILE === "production" && !published) throw new Error("اضبط EXPO_PUBLIC_API_URL على عنوان https قبل بناء نسخة المتجر");

const config: ExpoConfig = {
  name: "متاح",
  slug: "mtaah",
  scheme: "mtaah",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/images/ios-1024.png",
  primaryColor: "#1F3FBC",
  ios: {
    bundleIdentifier: "com.mtaah.app",
    supportsTablet: true,
    usesAppleSignIn: true,
    icon: { light: "./assets/images/ios-1024.png", dark: "./assets/images/ios-dark-1024.png", tinted: "./assets/images/ios-tinted-1024.png" },
    associatedDomains: published ? [`applinks:${domain}`] : undefined,
    infoPlist: { CFBundleDevelopmentRegion: "ar", CFBundleLocalizations: ["ar"], ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: "com.mtaah.app",
    adaptiveIcon: { backgroundColor: "#1F3FBC", foregroundImage: "./assets/images/android-adaptive-foreground.png", monochromeImage: "./assets/images/android-monochrome.png" },
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
    blockedPermissions: ["android.permission.RECORD_AUDIO", "android.permission.SYSTEM_ALERT_WINDOW"],
    intentFilters: published ? [{ action: "VIEW", autoVerify: true, data: [{ scheme: "https", host: domain, pathPrefix: "/listing/" }, { scheme: "https", host: domain, pathPrefix: "/user/" }], category: ["BROWSABLE", "DEFAULT"] }] : undefined,
  },
  web: { output: "single", bundler: "metro" },
  plugins: [
    "expo-router",
    ["expo-localization", { forcesRTL: true, supportedLocales: ["ar"] }],
    ["expo-splash-screen", { image: "./assets/images/splash.png", imageWidth: 220, backgroundColor: "#1F3FBC" }],
    ["expo-image-picker", { photosPermission: "يحتاج متاح إلى صورك لتضيفها إلى إعلانك.", cameraPermission: "يحتاج متاح إلى الكاميرا لتصوير السلعة التي تعرضها.", microphonePermission: false }],
    ["expo-notifications", { icon: "./assets/images/android-monochrome.png", color: "#1F3FBC", defaultChannel: "default" }],
    "expo-apple-authentication",
    ["expo-secure-store", { faceIDPermission: false }],
    "expo-web-browser",
    "expo-font",
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: { eas: { projectId: process.env.EAS_PROJECT_ID } },
};
export default config;
