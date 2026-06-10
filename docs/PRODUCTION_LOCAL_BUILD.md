# Cerebryx Mobile Application — Local Production Build Guide

This document provides a comprehensive, step-by-step guide for compiling, signing, and building the production binaries (APK and AAB) of the Cerebryx Mobile Application **locally on your machine**, without relying on Expo Application Services (EAS) cloud builders.

---

## 📋 Pre-Requisites & System Profile

This guide is validated for the following local development environment:

| Component | Value / Path |
|---|---|
| **Operating System** | macOS 12.7.6 (Monterey) |
| **Java JDK** | OpenJDK 21.0.8 (Android Studio Bundled JBR) |
| **Android SDK Path** | `/Users/preciousifada/Library/Android/sdk` |
| **Gradle Version** | 8.10.2 |
| **Expo SDK** | 52.0.0 |
| **React Native** | 0.76.6 |

> [!IMPORTANT]
> The system's global Java (Temurin 25) is **incompatible** with Gradle 8.10.2 and will throw `Unsupported class file major version 69`. Always use Android Studio's bundled JDK 21 by setting `JAVA_HOME` as shown in the steps below.

---

## 🛠️ Step-by-Step Build Guide

### Step 1: Prepare the Production Environment

1. Set the required environment variables in your terminal session to ensure Gradle uses the correct SDK and Java 21:
   ```bash
   export ANDROID_HOME=/Users/preciousifada/Library/Android/sdk
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator
   ```
2. Navigate to the mobile application directory:
   ```bash
   cd /Users/preciousifada/Documents/Cerebryx/mobile
   ```
3. Set up the production `.env` file. Copy the template if you haven't already:
   ```bash
   cp .env.example .env
   ```
   Open the [.env](file:///Users/preciousifada/Documents/Cerebryx/mobile/.env) file and ensure the API base URL points to your production backend:
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://cerebryx.onrender.com
   EXPO_PUBLIC_APP_NAME=Cerebryx
   EXPO_PUBLIC_APP_VERSION=1.0.0
   ```

---

### Step 2: Generate a Keystore (Production Signing Key)

If you do not have an existing release keystore, you must generate one.

1. Run the following command in your terminal to generate a keystore file named `cerebryx-release.keystore`:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore cerebryx-release.keystore -alias cerebryx-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```
2. You will be prompted to enter a password. **Write down this password** as it will be required in the Gradle configuration.
3. Fill out the requested organizational information (or press Enter to skip).
4. Move the generated `cerebryx-release.keystore` file to the [android/app](file:///Users/preciousifada/Documents/Cerebryx/mobile/android/app) folder:
   ```bash
   mv cerebryx-release.keystore /Users/preciousifada/Documents/Cerebryx/mobile/android/app/
   ```

> [!WARNING]
> Keep the keystore file secure and never commit it to public version control repositories. If you lose this file, you will be unable to update your application on the Google Play Store. Add it to your `.gitignore` if it's placed inside the project.

---

### Step 3: Configure Gradle Credentials

To configure Gradle to sign your release builds automatically without committing passwords to your git repository:

1. Create or edit the global Gradle properties file on your Mac at `~/.gradle/gradle.properties`:
   ```bash
   nano ~/.gradle/gradle.properties
   ```
2. Append the following lines, replacing `YOUR_KEYSTORE_PASSWORD` with the password you created in Step 2:
   ```properties
   CEREBRYX_RELEASE_STORE_FILE=cerebryx-release.keystore
   CEREBRYX_RELEASE_KEY_ALIAS=cerebryx-key-alias
   CEREBRYX_RELEASE_STORE_PASSWORD=YOUR_KEYSTORE_PASSWORD
   CEREBRYX_RELEASE_KEY_PASSWORD=YOUR_KEYSTORE_PASSWORD
   ```
3. Save and close the file (`Ctrl+O`, `Enter`, `Ctrl+X`).

---

### Step 4: Configure `build.gradle` for Production Signing

Update the app's build configuration to use the release credentials when building the release variant.

1. Open the app level [build.gradle](file:///Users/preciousifada/Documents/Cerebryx/mobile/android/app/build.gradle) file.
2. Locate the `signingConfigs` block (around line 97) and append the `release` configuration:
   ```groovy
   signingConfigs {
       debug {
           storeFile file('debug.keystore')
           storePassword 'android'
           keyAlias 'androiddebugkey'
           keyPassword 'android'
       }
       release {
           if (project.hasProperty('CEREBRYX_RELEASE_STORE_FILE')) {
               storeFile file(CEREBRYX_RELEASE_STORE_FILE)
               storePassword CEREBRYX_RELEASE_STORE_PASSWORD
               keyAlias CEREBRYX_RELEASE_KEY_ALIAS
               keyPassword CEREBRYX_RELEASE_KEY_PASSWORD
           } else {
               // Fallback to debug signing if release properties are not defined
               storeFile file('debug.keystore')
               storePassword 'android'
               keyAlias 'androiddebugkey'
               keyPassword 'android'
           }
       }
   }
   ```
3. Modify the `buildTypes.release` configuration block (around line 109) to use the new release signing configuration:
   ```groovy
   buildTypes {
       debug {
           signingConfig signingConfigs.debug
       }
       release {
           signingConfig signingConfigs.release
           shrinkResources (findProperty('android.enableShrinkResourcesInReleaseBuilds')?.toBoolean() ?: false)
           minifyEnabled enableProguardInReleaseBuilds
           proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"
           crunchPngs (findProperty('android.enablePngCrunchInReleaseBuilds')?.toBoolean() ?: true)
       }
   }
   ```

---

### Step 5: Compile the Production Binaries

Once configuration is complete, you can compile your application.

#### Option A: Build a Standalone Release APK
Best for side-loading, sharing directly with testers, or testing the production build directly on an emulator.

1. Run the following command:
   ```bash
   cd /Users/preciousifada/Documents/Cerebryx/mobile/android
   ./gradlew assembleRelease
   ```
2. The compiled APK will be generated at:
   `android/app/build/outputs/apk/release/app-release.apk`

#### Option B: Build a Production AAB (Android App Bundle)
Required for submitting the application to the Google Play Console for official distribution.

1. Run the following command:
   ```bash
   cd /Users/preciousifada/Documents/Cerebryx/mobile/android
   ./gradlew bundleRelease
   ```
2. The compiled AAB will be generated at:
   `android/app/build/outputs/bundle/release/app-release.aab`

---

## 🛠️ Troubleshooting

### 1. `Unsupported class file major version 69`
* **Cause**: Gradle is using your system's global JDK 25 instead of JDK 21.
* **Fix**: Ensure you export the `JAVA_HOME` path pointing to the Android Studio JBR. Stop any active gradle daemons running on the incorrect JDK first:
  ```bash
  cd /Users/preciousifada/Documents/Cerebryx/mobile/android
  ./gradlew --stop
  export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
  ./gradlew assembleRelease
  ```

### 2. `Plugin [id: 'expo-module-gradle-plugin'] was not found`
* **Cause**: Outdated or mismatched NPM versions for package plug-ins (e.g., `expo-asset` or `expo-font`).
* **Fix**: Run the command below in the `/mobile` directory to sync and prebuild:
  ```bash
  npx expo install expo-asset expo-font react-native-safe-area-context
  npx expo prebuild --platform android --clean
  ```

### 3. Keystore file not found or password incorrect
* **Cause**: The paths or property names defined in your global `~/.gradle/gradle.properties` file do not match the ones defined in the app-level `build.gradle` or the keystore was placed in the wrong folder.
* **Fix**: Ensure that `cerebryx-release.keystore` is placed in `/Users/preciousifada/Documents/Cerebryx/mobile/android/app/` and the credentials in `~/.gradle/gradle.properties` match exactly.

## 🔄 Quick Build Commands Reference

| Objective | Target Command |
|---|---|
| Clean build caches | `cd mobile/android && ./gradlew clean` |
| Stop Gradle background daemons | `cd mobile/android && ./gradlew --stop` |
| Generate production Release APK | `cd mobile/android && ./gradlew assembleRelease` |
| Generate production Release AAB | `cd mobile/android && ./gradlew bundleRelease` |
| Install the Release build on a connected device | `cd mobile/android && ./gradlew installRelease` |

