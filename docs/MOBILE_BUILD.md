# Cerebryx Mobile Application Production Build Guide

This document provides a step-by-step guide to compiling, building, and deploying the Cerebryx React Native Expo mobile application for production.

---

## PART 1 — Pre-Build Checklist

Before running any build commands, verify that all configurations and assets are properly prepared. Carrying incorrect settings into a production build will result in compilation failure or broken features.

- [ ] **Name & Version**: Open [app.json](file:///Users/preciousifada/Documents/Cerebryx/mobile/app.json) and confirm that the `name` is `"Cerebryx"`, the `slug` is `"cerebryx"`, and the `version` is set to `"1.0.0"`.
- [ ] **App Identifiers**:
  - iOS: `ios.bundleIdentifier` must be set (e.g., `com.cerebryx.app`).
  - Android: `android.package` must be set (e.g., `com.cerebryx.app`).
- [ ] **Production API Endpoint**: Ensure `/mobile/.env` has `EXPO_PUBLIC_API_BASE_URL` pointing to your live production Render backend (e.g., `https://cerebryx.onrender.com`), not `http://localhost:3000`.
- [ ] **Assets**:
  - `assets/icon.png` must be a high-resolution, custom 1024x1024 pixel PNG (not the default Expo logo).
  - `assets/splash.png` must be present and custom.
- [ ] **Permissions**: Confirm all permissions are declared in the plugins block:
  - `RECORD_AUDIO` (microphone permission in `expo-av` plugin)
  - `RECEIVE_BOOT_COMPLETED` (for push notifications recovery)
  - `VIBRATE` (for haptics)
- [ ] **Plugins configuration**: Ensure `expo-share-intent` is properly listed under `plugins` with plain text configuration.

---

## PART 2 — EAS Build Setup

Expo Application Services (EAS) is the recommended way to build standalone binaries for iOS and Android.

### 1. Install EAS CLI
Ensure the EAS CLI is installed globally on your machine:
```bash
npm install -g eas-cli
```

### 2. Log In to Expo
Log in using your Expo credentials:
```bash
eas login
```

### 3. Initialize EAS Configuration
Run the configuration command in your `/mobile` directory to generate the `eas.json` file:
```bash
eas build:configure
```

### 4. Configure `eas.json` for Preview
To generate a testable Android APK (instead of an AAB for the Play Store), update `eas.json` to include a `preview` profile with `buildType: "apk"`. Your `eas.json` should resemble:

```json
{
  "cli": {
    "version": ">= 10.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {}
  },
  "submit": {
    "production": {}
  }
}
```

---

## PART 3 — Building the Android APK

### 1. Run the Build Command
Execute the build command for Android under the `preview` profile:
```bash
eas build --platform android --profile preview
```

### 2. Monitor and Retrieve the Build
The CLI will generate a build request, upload your project credentials, and compile the application in the cloud.
- Once complete, the terminal will print a download URL.
- Alternatively, go to the [Expo Dashboard](https://expo.dev) under your account to find the build list and download the compiled APK file directly.

### 3. Install on a Device
- Download the `.apk` file directly onto an Android device.
- Open the file. If prompted, toggle the system setting to **"Allow installation from unknown sources"** for your browser or file manager.
- Tap **Install** and launch Cerebryx.

### 4. Share with Test Users
- You can copy the generated Expo download link and share it directly with test users.
- Anyone with the link can install the APK on an Android device to test the application.

---

## PART 4 — End-to-End Live Test Checklist

Once the APK is installed, execute the following manual tests to ensure full product readiness:

- [ ] **Fresh Registration**: Register a brand new account using a valid email format. Verify registration completes and transitions to onboarding.
- [ ] **Onboarding Carousel**: Swipe through onboarding screens, verify slide layouts look premium, and click "Skip" to jump to the Seed Brain page.
- [ ] **Seed Memory**: Type a seed memory (e.g., "My secret key code is 1234") and tap "Save to my brain". Verify it navigates to the Home dashboard successfully.
- [ ] **Grounded Chat**: Tap the Chat tab and ask: "What is my secret key code?". Verify the assistant returns "Your secret key code is 1234" with a citation pointing to the seed memory. Ask a question about an outside fact and verify the strict refusal message triggers.
- [ ] **Voice Input**: Tap the microphone icon in the Chat input row. Hold it down to speak, and check that it transcribes your voice correctly.
- [ ] **Upload Screen**: Navigate to the Upload tab, select the "meeting notes" pill, enter a note, and tap "Save to brain". Confirm that a top-level slide-in Toast says `"Saved! X chunks stored"`.
- [ ] **Timeline screen**: Go to settings or click timeline triggers to view your memories. Verify that they are grouped correctly by categories (e.g. `"Today"`, `"Yesterday"`, `"This Week"`).
- [ ] **Share Sheet Ingestion**:
  1. Open a browser (e.g., Chrome) or text editor.
  2. Highlight a paragraph of text.
  3. Tap **Share** -> Select **Cerebryx** from the list.
  4. Verify that a slide-down Toast appears: `"Saving to your brain..."`.
  5. Verify that it is replaced shortly by a green Toast: `"Saved! X memories added"`.
  6. Reopen Cerebryx, navigate to the Timeline, and verify that the shared text appears as a saved memory with source label `"share sheet"`.
- [ ] **Appearance Themes**: Toggle your phone's system settings between Light and Dark mode. Confirm that the application UI updates immediately with matching background and text colors.
- [ ] **Export Data**: Go to Settings -> Export Data. Verify the native share sheet opens, allowing you to export or email a `.txt` file containing your memories.
- [ ] **Health Endpoint**: Curl the Render backend `/health` URL to ensure the status remains `"ok"`.

---

## PART 5 — iOS Builds (Optional)

If you have a macOS developer machine and a paid Apple Developer Program account, you can build and distribute the iOS application.

### 1. Compile the Build
Run the following build command:
```bash
eas build --platform ios --profile preview
```
- Expo will prompt you to log in to your Apple Developer account to generate the necessary Provisioning Profiles and Distribution Certificates.
- The build will compile an IPA file.

### 2. TestFlight Distribution
For wider testing on iOS:
1. Configure your build profile to `"production"` (which creates an App Store/TestFlight build).
2. Run:
   ```bash
   eas build --platform ios --profile production
   ```
3. Once the build completes, submit it to App Store Connect:
   ```bash
   eas submit --platform ios
   ```
4. Log into [App Store Connect](https://appstoreconnect.apple.com), select your app, navigate to **TestFlight**, add external or internal testers, and invite them to install Cerebryx via the official TestFlight app.
