# Cerebryx Mobile Application — Local Build Guide

This document provides a step-by-step guide for compiling and running the Cerebryx React Native Expo mobile application **locally on your machine**, without relying on EAS cloud builds.

> **System Profile** (verified May 2026):
>
> | Component | Value |
> |---|---|
> | macOS | 12.7.6 (Monterey) |
> | Node.js | v24.12.0 |
> | npm | 11.6.2 |
> | Expo CLI | 0.22.28 |
> | Java (system) | OpenJDK 25.0.1 (Temurin) |
> | Java (Android Studio) | OpenJDK 21.0.8 (JBR) |
> | Android SDK | Platforms 34, 35, 36 |
> | Android Build Tools | 35.0.0, 36.1.0 |
> | NDK | 26.1.10909125 |
> | Gradle | 8.10.2 (wrapper) |
> | Xcode | 14.2 ⚠️ too old for iOS builds |
> | CocoaPods | 1.14.3 |

---

## PART 1 — Prerequisites

### 1.1 Required Software

| Tool | Purpose | Install Command |
|---|---|---|
| **Node.js** (v18+) | JavaScript runtime | [nodejs.org](https://nodejs.org) or `brew install node` |
| **Android Studio** | Android SDK, emulators, JDK 21 | [developer.android.com](https://developer.android.com/studio) |
| **Watchman** (optional) | Fast file-watching for Metro bundler | `brew install watchman` |
| **Xcode 15.1+** (iOS only) | iOS simulator & build tools | Mac App Store (requires macOS 13.5+) |
| **CocoaPods** (iOS only) | iOS dependency manager | `sudo gem install cocoapods` |

### 1.2 Android SDK Components

Open **Android Studio → Settings → SDK Manager** and ensure the following are installed:

- **SDK Platforms:** Android 35 (API 35)
- **SDK Build-Tools:** 35.0.0
- **NDK (Side by side):** 26.1.10909125
- **Android Emulator**
- **Android SDK Platform-Tools**

### 1.3 Create at Least One Android Emulator

In Android Studio → **Device Manager**, create an AVD:

- **Recommended:** Pixel 8 Pro with **API 35** (Google APIs Play Store, x86_64 image)
- RAM: 2048 MB or higher

---

## PART 2 — Environment Variables

The Android build tooling requires two environment variables. Without them, Gradle will not find the SDK and will use the wrong Java version.

### 2.1 Temporary (Current Terminal Session Only)

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator
```

### 2.2 Permanent (Recommended)

Add the following lines to your shell profile file (`~/.zshrc` for Zsh, which is the macOS default):

```bash
# Android SDK
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/emulator

# Use Android Studio's bundled JDK 21 for Gradle builds
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

Then reload:

```bash
source ~/.zshrc
```

> **⚠️ CRITICAL — Java Version**
>
> The system-level JDK (Temurin 25) is **too new** for Gradle 8.10.2. Gradle
> will fail with `Unsupported class file major version 69` if it picks up
> JDK 25. You **must** set `JAVA_HOME` to Android Studio's bundled JDK 21
> (path above) before running any build commands.

### 2.3 Verify Setup

```bash
echo $ANDROID_HOME          # → /Users/<you>/Library/Android/sdk
echo $JAVA_HOME             # → /Applications/Android Studio.app/Contents/jbr/Contents/Home
java -version               # → openjdk version "21.0.8"
adb --version               # → should print version info
emulator -list-avds         # → should list your emulator(s)
```

---

## PART 3 — Project Setup

### 3.1 Install Dependencies

```bash
cd /Users/preciousifada/Documents/Cerebryx/mobile
npm install
```

The `postinstall` script will automatically run `patch-package` to apply any local patches.

### 3.2 Configure the `.env` File

Copy the example and edit:

```bash
cp .env.example .env
```

For **local development** (your phone/emulator talking to a local backend):

```env
# Find your Mac's local IP: ifconfig | grep "inet " | grep -v 127.0.0.1
EXPO_PUBLIC_API_BASE_URL=http://192.168.X.X:3000
EXPO_PUBLIC_APP_NAME=Cerebryx
EXPO_PUBLIC_APP_VERSION=1.0.0
```

For **testing against production**:

```env
EXPO_PUBLIC_API_BASE_URL=https://cerebryx.onrender.com
EXPO_PUBLIC_APP_NAME=Cerebryx
EXPO_PUBLIC_APP_VERSION=1.0.0
```

> **Note:** Emulators cannot reach `http://localhost:3000`. Use your machine's
> LAN IP address, or `http://10.0.2.2:3000` (Android emulator alias for host
> machine's localhost).

### 3.3 Generate Native Projects (if `android/` folder is missing)

The `android/` directory should already exist. If it was deleted or you're starting fresh:

```bash
npx expo prebuild --platform android
```

This generates the entire native project from `app.json` and your Expo plugins.

---

## PART 4 — Building & Running on Android

### Option A: Full Native Build (Recommended)

This compiles the native code with Gradle and installs the app on the emulator or connected device.

#### 1. Boot an Emulator

```bash
emulator -avd Pixel_8_Pro &
```

Or open Android Studio → Device Manager → ▶️ on your preferred AVD.

Wait until the emulator fully boots (home screen visible). Verify:

```bash
adb devices
# Should show: emulator-5554   device
```

#### 2. Run the Build

```bash
cd /Users/preciousifada/Documents/Cerebryx/mobile

export ANDROID_HOME=$HOME/Library/Android/sdk
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

npx expo run:android
```

**What happens:**
1. Expo loads your `.env` variables
2. Gradle compiles Kotlin/Java sources, React Native, and all native modules
3. The APK is assembled at `android/app/build/outputs/apk/debug/app-debug.apk`
4. The APK is installed on the emulator
5. Metro bundler starts serving your JavaScript bundle
6. The app launches automatically

> **First build takes 5–15 minutes** (Gradle downloads dependencies, compiles
> native code, installs NDK). Subsequent builds are much faster (~1–2 min)
> thanks to Gradle build cache.

#### 3. Run on a Physical Device via USB

1. Enable **Developer Options** on your Android phone (Settings → About Phone → tap "Build Number" 7 times)
2. Enable **USB Debugging** in Developer Options
3. Connect via USB cable
4. Verify: `adb devices` should show your device
5. Run: `npx expo run:android`

### Option B: Expo Go (Quick Preview — Limited)

For quick UI iteration without a native build:

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app on your Android phone.

> **⚠️ Limitations:** Expo Go does not support custom native modules like
> `expo-share-intent`. The share sheet integration will not work. Use
> Option A for full functionality.

---

## PART 5 — Building & Running on iOS

> **⚠️ Currently Blocked:** Your Xcode version (14.2) is too old for Expo
> SDK 52 / React Native 0.76, which requires **Xcode 15.1+**. Xcode 15
> requires **macOS Ventura 13.5+**. Your system runs macOS 12.7.6 (Monterey).
>
> **To unblock iOS local builds:**
> 1. Upgrade macOS to Ventura 13.5+ or Sonoma 14+
> 2. Install Xcode 15.1+ from the Mac App Store
> 3. Run `sudo xcode-select --switch /Applications/Xcode.app`
> 4. Run `sudo xcodebuild -license accept`

Once Xcode is updated:

```bash
cd /Users/preciousifada/Documents/Cerebryx/mobile

# Generate native iOS project (first time only)
npx expo prebuild --platform ios

# Install CocoaPods dependencies
cd ios && pod install && cd ..

# Build and run on iOS Simulator
npx expo run:ios
```

---

## PART 6 — Common Issues & Troubleshooting

### `Unsupported class file major version 69`

**Cause:** Gradle is using JDK 25 (Temurin) instead of JDK 21.

**Fix:** Set `JAVA_HOME` to Android Studio's bundled JDK:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

Also stop any old Gradle daemons that may have been started with the wrong JDK:

```bash
cd android
./gradlew --stop
cd ..
```

### `ANDROID_HOME is not set`

**Fix:**
```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
```

### NDK Installation Hangs

If the build stalls at `Preparing "Install NDK (Side by side) 26.1.10909125"`, the NDK may be downloading in the background. Check progress:

```bash
du -sh ~/Library/Android/sdk/ndk/26.1.10909125/
```

The fully installed NDK is ~1.5 GB. If it's stuck, install it manually via Android Studio → SDK Manager → SDK Tools → NDK.

### Metro Bundler Port Conflict

If port 8081 is already in use:

```bash
npx expo run:android --port 8082
```

### `adb devices` Shows "unauthorized"

Unlock your phone and tap **"Allow USB debugging"** on the prompt that appears.

### Clean Build (Nuclear Option)

If builds are failing with cached state:

```bash
cd /Users/preciousifada/Documents/Cerebryx/mobile

# Clean Gradle build cache
cd android && ./gradlew clean && cd ..

# Remove node_modules and reinstall
rm -rf node_modules
npm install

# Regenerate native project
npx expo prebuild --platform android --clean

# Rebuild
npx expo run:android
```

---

## PART 7 — Useful Commands Reference

| Command | Description |
|---|---|
| `npx expo run:android` | Build & run on Android emulator/device |
| `npx expo run:ios` | Build & run on iOS Simulator |
| `npx expo start` | Start Metro bundler (Expo Go mode) |
| `npx expo prebuild --platform android` | Generate/regenerate native Android project |
| `npx expo prebuild --platform android --clean` | Clean regenerate (deletes `android/` first) |
| `adb devices` | List connected Android devices/emulators |
| `adb install app.apk` | Manually install an APK |
| `adb logcat *:E` | View Android error logs |
| `emulator -list-avds` | List available emulators |
| `emulator -avd <name>` | Boot a specific emulator |
| `cd android && ./gradlew clean` | Clean Gradle build cache |
| `cd android && ./gradlew --stop` | Stop all Gradle daemons |

---

## PART 8 — Building a Standalone APK Locally

To generate a release-ready APK without EAS cloud builds:

```bash
cd /Users/preciousifada/Documents/Cerebryx/mobile/android

export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

# Debug APK
./gradlew assembleDebug

# The APK will be at:
# android/app/build/outputs/apk/debug/app-debug.apk
```

To build a **release APK** (requires signing configuration):

```bash
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

> **Note:** Release builds require a signing keystore. See the
> [React Native signing docs](https://reactnative.dev/docs/signed-apk-android)
> for setup instructions.

---

## Quick Start (TL;DR)

```bash
# 1. Set environment
export ANDROID_HOME=$HOME/Library/Android/sdk
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator

# 2. Boot emulator
emulator -avd Pixel_8_Pro &

# 3. Wait for it to boot, then build & run
cd /Users/preciousifada/Documents/Cerebryx/mobile
npx expo run:android
```
