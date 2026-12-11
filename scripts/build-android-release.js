#!/usr/bin/env node
/**
 * Builds the production Android artifacts:
 *   - android/app/build/outputs/bundle/release/app-release.aab   (upload this to Google Play)
 *   - android/app/build/outputs/apk/release/app-arm64-v8a-release.apk    (direct install, modern phones)
 *   - android/app/build/outputs/apk/release/app-armeabi-v7a-release.apk  (direct install, older 32-bit phones)
 *
 * Native code is compiled for ARM only; x86/x86_64 are emulator architectures and never ship.
 * Usage: npm run build:android            (APKs + AAB)
 *        npm run build:android -- apk     (APKs only)
 *        npm run build:android -- aab     (AAB only)
 */
const {spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const androidDir = path.join(__dirname, '..', 'android');
// Absolute path: some Windows shells (NoDefaultCurrentDirectoryInExePath) don't look in the cwd.
const gradlew = process.platform === 'win32' ? `"${path.join(androidDir, 'gradlew.bat')}"` : './gradlew';
const target = process.argv[2] || 'all';
const tasks = {apk: ['assembleRelease'], aab: ['bundleRelease'], all: ['assembleRelease', 'bundleRelease']}[target];

if (!tasks) {
  console.error(`Unknown target "${target}". Use apk, aab or all.`);
  process.exit(1);
}

if (!fs.existsSync(path.join(androidDir, 'keystore.properties'))) {
  console.warn('\n⚠️  android/keystore.properties is missing: the build will be signed with the DEBUG key');
  console.warn('   and cannot be uploaded to Google Play. See docs/ANDROID_RELEASE.md.\n');
}

// One Gradle run per task: per-ABI APK splits are only enabled for APK builds, and AGP refuses to
// build an App Bundle in the same run as split APKs.
for (const task of tasks) {
  const result = spawnSync(gradlew, [task, '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a', '--console=plain'], {
    cwd: androidDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) process.exit(result.status || 1);
}

const outputs = [
  'app/build/outputs/bundle/release/app-release.aab',
  'app/build/outputs/apk/release/app-arm64-v8a-release.apk',
  'app/build/outputs/apk/release/app-armeabi-v7a-release.apk',
];
console.log('\nRelease artifacts:');
for (const file of outputs) {
  const full = path.join(androidDir, file);
  if (fs.existsSync(full)) console.log(`  ${(fs.statSync(full).size / 1024 / 1024).toFixed(1).padStart(6)} MB  android/${file}`);
}
