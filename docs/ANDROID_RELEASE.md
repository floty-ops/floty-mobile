# Android release builds

## Build

```bash
npm run build:android          # APKs + Play Store bundle
npm run build:android -- apk   # APKs only
npm run build:android -- aab   # Play Store bundle only
```

| File | Use it for |
| --- | --- |
| `android/app/build/outputs/bundle/release/app-release.aab` | Upload to Google Play. Play delivers only the code each phone needs. |
| `android/app/build/outputs/apk/release/app-arm64-v8a-release.apk` | Direct install (APK sharing, MDM) on modern phones — almost every phone since 2017. |
| `android/app/build/outputs/apk/release/app-armeabi-v7a-release.apk` | Direct install on older 32-bit phones only. |

The release values of `EXPO_PUBLIC_*` come from `.env` at build time; check it points at production before building.

## What keeps the app small

- **ARM only, one APK per architecture.** x86/x86_64 are emulator architectures and are never shipped.
- **Native debug symbols stripped.** `ndkVersion` in `android/build.gradle` must match an installed NDK; if it doesn't, Gradle silently skips stripping and every APK grows by ~15 MB.
- **APKs and the bundle are built in separate Gradle runs.** Android can't build a bundle while per-architecture APK splits are on, so `android/app/build.gradle` turns splits on only for `assembleRelease`, and `npm run build:android` runs each task on its own.
- **Known leftover (~5 MB):** `expo-dev-client` still ships in release with its ML Kit barcode scanner. Expo 54's Gradle `expoAutolinking.exclude` setting is broken for more than one package, so the only working way to drop it is `expo.autolinking.android.exclude` in `package.json`, which also removes it from debug builds.
- **R8 code and resource shrinking.** If a crash only happens in release, rebuild with `-PdisableMinify=true` to check whether R8 removed something, then add a `-keep` rule to `android/app/proguard-rules.pro`.

## Signing (required for Google Play)

Without a release key the build is signed with the public debug key and Google Play will reject it.

1. Create an upload key once and **back it up** (losing it blocks future updates):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore android/app/floty-upload.keystore \
     -alias floty-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android/keystore.properties` (git-ignored — never commit it):
   ```properties
   storeFile=app/floty-upload.keystore
   storePassword=...
   keyAlias=floty-upload
   keyPassword=...
   ```
3. Enable Play App Signing when creating the app in Play Console.

Bump `versionCode` (and `versionName`) in `android/app/build.gradle` for every release; per-architecture APKs derive their own codes from it.
