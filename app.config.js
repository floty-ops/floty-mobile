export default {
  name: "FlotyMobile",
  displayName: "FlotyMobile",
  expo: {
    name: "FlotyMobile",
    slug: "floty-mobile",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.floty.mobile"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.floty.mobile"
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    extra: {
      // Environment variables
      apiUrl: process.env.EXPO_PUBLIC_API_URL || "http://localhost:3006",
      socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL || "http://localhost:3006",
      mapboxToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN || "",
      environment: process.env.EXPO_PUBLIC_ENV || "development",
    },
    plugins: [
      // Add any plugins here
    ]
  }
}; 