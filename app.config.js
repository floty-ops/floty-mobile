export default {
  name: "FlotyMobile",
  displayName: "FlotyMobile",
  expo: {
    name: "FlotyMobile",
    slug: "floty-mobile",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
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
        foregroundImage: "./android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.floty.mobile"
    },
    web: {
      favicon: "./android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"
    },
    extra: {
      // Environment variables
      apiUrl: process.env.EXPO_PUBLIC_API_URL || "http://localhost:3006",
      socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL || "http://localhost:3006",
      mapboxToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN || "",
      environment: process.env.EXPO_PUBLIC_ENV || "development",
    },
    plugins: [
      ["expo-image-picker", {
        photosPermission: "Allow Floty to access your photos to update your profile picture."
      }]
    ]
  }
}; 
