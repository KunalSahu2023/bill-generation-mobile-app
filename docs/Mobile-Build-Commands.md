# GramConnect Bills: Mobile Build Commands

All commands run from the project folder:
```bash
cd ~/Documents/Dev/ownPractice/bill-generator-app
```

---

## 0. Daily checks (run before every build)
| Command | What it does |
|---|---|
| `npx tsc --noEmit` | Type-check (0 errors expected) |
| `npx expo lint` | Lint (0 problems expected) |
| `npx expo-doctor` | Checks dependencies and config (20/20 expected) |
| `npx expo install --fix` | Fixes package versions that don't match SDK 58 |
| `npx expo install <package>` | **Always** use this, not `npm install`, to add a package |

## 1. Development (fast reload while coding)
| Command | What it does |
|---|---|
| `npx expo start` | Starts the dev server (Metro) |
| `npx expo start --web` | Opens the app in the browser (press `w`) |
| `npx expo start --clear` | Clears the cache; use after changing `app.json`, babel or packages |
| `npx expo start --tunnel` | Use when the phone and Mac are on different Wi-Fi networks |
| Expo Go app → scan QR | Quick test on a phone. All modules used here (storage, notifications, print, sharing) work in Expo Go |

---

## 2. iPhone (physical device, free personal team)

### One-time setup
1. Install **Xcode** (done: Xcode 27) and **CocoaPods** (done: `/opt/homebrew/bin/pod`).
2. Xcode → Settings → Accounts → add your **personal Apple ID**. The team used is **RTB4T6C7WN** (`ios.appleTeamId` in `app.json`).
3. iPhone: **Settings → Privacy & Security → Developer Mode → On**, then restart the phone.
4. Connect the phone by USB, unlock it and tap **Trust This Computer**.
5. After the first install, on the iPhone go to **Settings → General → VPN & Device Management → Apple Development: …→ Trust**.

### Commands
| Command | What it does |
|---|---|
| `xcrun devicectl list devices` | Lists connected iPhones and their UDIDs (iPhone 11 Pro = `00008030-001611011E60402E`) |
| `npx expo run:ios --device` | Builds a **Debug** app, installs it on the chosen phone, starts Metro (live reload) |
| `npx expo run:ios --device 00008030-001611011E60402E --configuration Release` | **Release** build: JavaScript is bundled inside, so it works without the Mac (use this for demos) |
| `npx expo run:ios` | Same, on the iOS **Simulator** |
| `npx expo prebuild --platform ios --clean` | Regenerates the `ios/` folder from `app.json` (after changing plugins, icons or permissions) |
| `cd ios && pod install && cd ..` | Re-installs native iOS libraries |
| `open ios/*.xcworkspace` | Opens the project in Xcode (for signing problems or logs) |


### iOS build that always works (from this project, after `prebuild --clean`)
```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
cd ios && pod install && cd ..
cd ios && xcodebuild -workspace GramConnectBills.xcworkspace -scheme GramConnectBills -configuration Release \
  -destination id=00008030-001611011E60402E -derivedDataPath build \
  -allowProvisioningUpdates -allowProvisioningDeviceRegistration DEVELOPMENT_TEAM=RTB4T6C7WN build && cd ..
xcrun devicectl device install app --device 00008030-001611011E60402E ios/build/Build/Products/Release-iphoneos/GramConnectBills.app
xcrun devicectl device process launch --device 00008030-001611011E60402E com.gramconnect.bills
```
After a new certificate: iPhone **Settings → General → VPN & Device Management → Trust**.

> A **free personal team** app stops opening after **7 days**. Run the Release command again to reinstall. A paid Apple Developer account ($99/year) gives 1-year builds and TestFlight.

---

## 3. Android

### 3a. One-time setup on the Mac (done on 3 Dec 2026)
| Item | Value on this Mac |
|---|---|
| Android SDK | `~/Library/Android/sdk` (installed with Android Studio) |
| JDK | **17** → `/opt/homebrew/Cellar/openjdk@17/17.0.20.1/libexec/openjdk.jdk/Contents/Home` (JDK 21 also present; React Native builds use 17) |
| Phone | POCO M2 Pro · Android 12 · arm64 · adb id `12b67afe` |

Add these to `~/.zshrc` once, so you don't have to export them before every build:
```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export JAVA_HOME="/opt/homebrew/Cellar/openjdk@17/17.0.20.1/libexec/openjdk.jdk/Contents/Home"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$JAVA_HOME/bin:$PATH"
```
Then run `source ~/.zshrc`.


### App size settings (in `app.json` → `expo-build-properties`)
`buildArchs: ["arm64-v8a","armeabi-v7a"]`, `useLegacyPackaging: true`, `enableMinifyInReleaseBuilds`, `enableShrinkResourcesInReleaseBuilds`, `gifEnabled/webpEnabled: false` → APK **21 MB** (was 103 MB).
Build the APK without a phone connected: `npx expo prebuild --platform android --clean && cd android && ./gradlew assembleRelease && cd ..`

### 3b. Phone setup (once per phone)
1. Settings → About phone → tap **MIUI version** / **Build number** 7 times to unlock Developer options.
2. Settings → Additional settings → **Developer options**:
   - turn on **USB debugging**
   - on **Xiaomi/POCO**, also turn on **Install via USB** and **USB debugging (Security settings)** (these need a Mi account and a SIM)
3. Connect the USB cable and tap **Allow** on the "Allow USB debugging?" popup (tick "Always allow").
4. Check with `adb devices`. It should show `12b67afe  device`, not `unauthorized`.

### 3c. Install and run on the connected phone (local build, no login needed)
| Command | What it does |
|---|---|
| `adb devices -l` | Lists connected phones (id, model) |
| `npx expo run:android --variant release --device 12b67afe` | **Release build**: JS bundled inside, installs and opens the app. Runs standalone like the real APK. Use for demos. The first build takes about 10–20 min, later ones 1–3 min |
| `npx expo run:android --device 12b67afe` | **Debug build** with Metro: live reload while coding (keep the terminal open; phone and Mac on USB or the same Wi-Fi) |
| `npx expo start --dev-client` | Restarts Metro for an already-installed debug build |
| `npx expo prebuild --platform android --clean` | Regenerates `android/` from `app.json` (after changing icons, permissions, plugins or the package name) |
| `cd android && ./gradlew clean && cd ..` | Clears an old native build if Gradle errors look strange |

**Where the APK lands** after a local release build: `android/app/build/outputs/apk/release/app-release.apk`. You can send this file on WhatsApp to **test** phones. It's signed with the **debug key**, so use the EAS build (3e) for the real client APK.

### 3d. Useful adb commands
| Command | What it does |
|---|---|
| `adb -s 12b67afe install -r android/app/build/outputs/apk/release/app-release.apk` | Installs or updates an APK (`-r` keeps the app's data) |
| `adb -s 12b67afe shell monkey -p com.gramconnect.bills 1` | Opens the app |
| `adb -s 12b67afe shell am force-stop com.gramconnect.bills` | Closes the app |
| `adb -s 12b67afe uninstall com.gramconnect.bills` | Uninstalls it (**deletes all its data**) |
| `adb -s 12b67afe shell pm clear com.gramconnect.bills` | Wipes the app's data only (fresh demo) |
| `adb -s 12b67afe logcat *:E ReactNativeJS:V` | Live errors and `console.log` output from the app |
| `adb -s 12b67afe exec-out screencap -p > screen.png` | Takes a screenshot of the phone |
| `adb kill-server && adb start-server` | Fixes "device offline" / "unauthorized" |

### 3e. Client APK on WhatsApp (EAS cloud build)
| Command | What it does |
|---|---|
| `npx eas-cli@latest login` | Log in to your free expo.dev account (once) |
| `npx eas-cli@latest whoami` | Shows which account is logged in |
| `npx eas-cli@latest build -p android --profile preview` | Builds a signed **APK** in the cloud (about 10–30 min) and prints a download link. On the first run, answer **Yes** to "Create EAS project" and "Generate a new Android Keystore" |
| `npx eas-cli@latest build:list -p android` | Lists your builds and their links |
| `npx eas-cli@latest build:run -p android --latest` | Installs the latest cloud build on the connected phone |
| `npx eas-cli@latest build -p android --profile production` | Play Store bundle (`.aab`), for later |

> Install it on the client's phone by sending the `.apk` on WhatsApp **as a Document**, then tap it and allow **Install unknown apps**.
> A local build (3c) and an EAS build are signed with different keys. Uninstall one before installing the other, otherwise Android shows "App not installed".

## 4. iOS cloud builds (later, needs a paid Apple Developer account)
| Command | What it does |
|---|---|
| `npx eas-cli@latest build -p ios --profile preview` | Internal-distribution build for registered iPhones |
| `npx eas-cli@latest device:create` | Registers a client's iPhone for internal builds |
| `npx eas-cli@latest build -p ios --profile production` then `npx eas-cli@latest submit -p ios` | App Store / TestFlight |

## 5. Releasing a new version
1. In `app.json`: raise `version` (`1.0.0` → `1.0.1`) and `android.versionCode` (1 → 2).
2. Run the checks in section 0.
3. Build again: Android with the `preview` profile, iPhone with the Release `run:ios` command.
4. Commit: `git add -A && git commit -m "Release 1.0.1"`.

## 6. Common problems
| Problem | Fix |
|---|---|
| "No code signing certificates" / "No profiles for com.gramconnect.bills" | Xcode → Settings → Accounts: sign in with your personal Apple ID, then build again |
| "Untrusted Developer" when opening the app | iPhone Settings → General → VPN & Device Management → Trust |
| "Developer Mode disabled" | iPhone Settings → Privacy & Security → Developer Mode → On, then restart |
| App stopped opening after a week | Free-team limit: reinstall with the Release command |
| Changes in `app.json` not applied on the phone | `npx expo prebuild --clean`, then build again |
| Android: APK won't install | Allow "Install unknown apps" for WhatsApp or Files |
| Android: "App not installed" / `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | A copy signed with a different key is installed: `adb uninstall com.gramconnect.bills`, then install again |
| Android (Xiaomi/POCO): `INSTALL_FAILED_USER_RESTRICTED` | Developer options → turn on **Install via USB**, and tap Allow on the phone during install |
| `adb devices` shows `unauthorized` | Unlock the phone, tap **Allow** on the USB debugging popup; or `adb kill-server` and replug |
| `SDK location not found` / `JAVA_HOME is not set` | Add the 3 `export` lines from 3a to `~/.zshrc` |
| Reminders arrive a few minutes late on Android | MIUI battery saver: Settings → Apps → GramConnect Bills → Battery saver → **No restrictions**, and allow Autostart |
