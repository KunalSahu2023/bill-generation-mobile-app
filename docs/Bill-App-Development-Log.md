# GramConnect Bills: Development Log

> This log is updated automatically after every phase, review or error fix.
> Active project path: `~/Documents/Dev/ownPractice/bill-generator-app` (default Expo template, Expo Router)
> Earlier empty attempt `~/Documents/Dev/gramconnect-bills` (blank template) is no longer used.
> Prototype (design canvas): https://claude.ai/artifact/QwXDWBjHMM9ydCRzh3mCDd

---

## 1. Project overview

| Item | Detail |
|---|---|
| App | Bill Generation app, part of the GramConnect personal project (alongside a Food app) |
| Goal | Create bills, see a full summary (Sent, Received, Pending, Partial, Overdue, Advance, Draft), reminders for upcoming dues, formatted notes and a dashboard |
| Storage | Device only (mock data in Option A; SQLite in Option B) |
| Delivery plan | **Option A**: clickable demo with mock data, an APK sent to the client on WhatsApp. Once the client approves, **Option B**: working MVP |
| Estimate | Option A about 25–30 h · Option B about 60–75 h |

## 2. Environment and versions

| Tool | Version |
|---|---|
| Expo SDK | ~58.1.0 |
| React Native | 0.88.1 |
| React | 19.3.0 |
| TypeScript | ~6.0.3 (`strict: true`) |
| Template used | Default Expo template (Expo Router, `src/app`) → `npm run reset-project` (old code moved to `example/`) |
| Extra packages | `@expo/vector-icons` (tab icons), ESLint 9 + `eslint-config-expo` (added by `npx expo lint`) |
| OS | macOS (Darwin) |
| Test device | Web browser first (`npx expo start --web`), Android phone with Expo Go later |

## 3. Architecture decisions

| # | Decision | Why |
|---|---|---|
| D1 | Expo + TypeScript | Fast setup, cloud APK builds via EAS, type safety |
| D2 | Expo Router with routes in **`src/app/`** | Recommended for SDK 55+ (the project's AGENTS.md says the same); keeps routes apart from other code |
| D3 | All data in `src/data/`, all logic in `src/domain/` | Option B replaces only the data source (SQLite); the screens stay unchanged |
| D4 | Status (overdue, partial…) is **computed**, never stored | Avoids out-of-sync data |
| D5 | Mock dates use `daysFromNow(n)` | The demo always looks current ("due in 2 days") whatever day it's shown |
| D6 | Colours follow the prototype (green #00AB4E, flat, bordered cards) | Matches the approved prototype |
| D7 | APK built with EAS `preview` profile, `android.buildType: "apk"` | Default builds are AAB, which can't be installed from WhatsApp |

## 4. Phase log

### Phase P0: Planning ✅ (2 Dec 2026)
- Wrote the feature list, tech stack, SQLite schema (for Option B) and the 10-phase roadmap.
- Defined the status rules: Receivable vs Payable; Sent, Pending, Partial, Received/Paid, Overdue, Advance, Draft.

### Phase P1: Prototype ✅ (2 Dec 2026)
- 6-screen clickable prototype: Dashboard, Bills, Create Bill, Bill Detail, Reminders, Notes.
- Sample data was made consistent across screens (Sharma Traders, INV-2026-0041, total ₹31,860, balance ₹21,860).

### Phase A0: Project creation ✅ with one issue (2 Dec 2026)
- Created `gramconnect-bills` with git. First commit: `06285a9 Initial commit`.
- **Issue:** the project came from the *blank-typescript* template, which has no Expo Router, so the guide's `npm run reset-project` doesn't exist. See error E1 for the fix.

### Phase A1: Project with Expo Router ✅ (2–3 Dec 2026)
- Created `ownPractice/bill-generator-app` from the default template (Expo Router already included, `main: expo-router/entry`).
- Ran `npm run reset-project`, which moved the starter code to `example/`.

### Phase A2–A4: Foundation, components, navigation ✅ reviewed and fixed (3 Dec 2026)
Files: `src/theme.ts`, `src/types.ts`, `src/utils/format.ts`, `src/utils/notify.ts`, `src/domain/bill.ts`, `src/data/mock.ts`,
`src/components/{Card,StatusBadge,BillCard,Chip,AppButton}.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`.

Final route tree:
```
src/app/
├── _layout.tsx            # root Stack
├── (tabs)/
│   ├── _layout.tsx        # Tabs + centre "+" button
│   ├── index.tsx          # Dashboard ✅
│   ├── bills.tsx          # Bills list ✅
│   ├── add.tsx            # placeholder (returns null)
│   ├── reminders.tsx      # Reminders ✅
│   └── notes.tsx          # Notes ✅
└── bill/
    ├── [id].tsx           # Bill detail ✅
    └── new.tsx            # Create bill ✅ (live totals)
```
Checks after the fixes: `npx tsc --noEmit` reports 0 errors, `npx expo lint` reports 0 problems, there are no browser console errors, and Dashboard → Bills → Bill detail → New bill all work on the web at phone width (375 px).

The dashboard figures from the mock data come out as expected: To receive ₹36,860 (Sharma ₹21,860 balance + Gupta ₹15,000 overdue), To pay ₹18,000 (rent), Net ₹18,860.

### Phase A5b: Reminders and Notes screens ✅ (3 Dec 2026)
**Mock data completed** (`src/data/mock.ts`). Every status now appears in the demo:

| Bill | Direction | Status |
|---|---|---|
| Sharma Traders INV-0041 | receivable | Partial (₹10,000 of ₹31,860 paid), due in 2 days |
| Gupta & Sons INV-0038 | receivable | Overdue 7 days |
| Verma Electricals INV-0044 | receivable | Sent, due in 6 days |
| Mehta Stores INV-0033 | receivable | Received (fully paid) |
| Office Rent | payable | Pending, monthly, due in 3 days |
| Electricity bill | payable | Overdue 2 days |
| Singh Agro INV-0045 | receivable | Draft |

Notes: "Meeting – Sharma Traders" (linked to INV-0041, with a checklist), plus two pinned notes: "GST filing checklist" (3 of 5 done) and "Rate list – Dec".

The dashboard now shows: To receive ₹49,360 · To pay ₹26,000 · Net ₹23,360 · Sent ₹77,860 (4) · Received ₹28,500 · Pending ₹52,360 (3) · Overdue ₹23,000 (2) · Advance ₹13,000 (2) · Drafts 1.

**`src/app/(tabs)/reminders.tsx`**
- Notification preview card built from the next bill due, with a **Send test** button that shows a popup through `notify()`.
- Overdue list (red border, "N days overdue"). Tapping a row opens the bill.
- "This week" list from `upcoming(bills)`, with an on/off `Switch` per bill. The switches are stored in `useState<Record<billId, boolean>>`.
- Default timing chips (3 days before, 1 day before, on due date), which you can toggle.
- In Option B this screen will save the settings and schedule real `expo-notifications`.

**`src/app/(tabs)/notes.tsx`**
- Search across title, body and tags. If the search hides the open note, the editor shows the first match.
- Pinned cards and chips for the other notes; tap one to open it.
- Editor toolbar: **B** and *I* change the body style, H1 changes the title size, ☑ shows or hides the checklist, and 🔗 shows a demo popup.
- The note body is an editable multiline `TextInput` that grows with its text (`onContentSizeChange`).
- The checklist can be ticked, with strike-through and an "X of Y done" count. The bill tag opens the linked bill.
- Edits are kept in memory only. In Option B they'll be saved to SQLite.

Checks: `tsc` reports 0 errors, lint reports 0 problems, and there are no console errors. Tested at 375 px: reminder switches, the checklist, bold, note switching and search all work.

### Phase A5c: Bill Detail screen ✅ (3 Dec 2026)
**`src/app/bill/[id].tsx`** has 4 cards and a bottom action bar:
1. **Summary:** contact name, direction, issue and due dates, `StatusBadge`, balance in large text, progress bar (`paid / total`), and a due banner that changes with the status:
   - paid: green, "Fully paid"
   - draft: grey, "not sent yet"
   - overdue: red, "follow up today" for receivables, "pay today" for payables
   - otherwise: amber, "Due in N days · reminder set"
2. **Advance available** (receivable bills with a balance only): **Apply** adds an "Advance adjusted" payment in memory. The balance, progress bar and history update straight away (Sharma: ₹21,860 → ₹16,860).
3. **Items:** qty × rate, line amount, subtotal, GST (only when above 0), discount (only when above 0), total.
4. **Payment history:** method, reference and date, with "No payments yet" when empty.
- **Bottom bar:** Share PDF, plus "Send bill" for drafts or "Record payment" if money is still owed. A fully paid bill shows only Share PDF.
- `useState` sits **before** the early `return` for "Bill not found". React hooks must run in the same order on every render.

Tested at 375 px: bill 41 (partial, apply advance), bill 33 (received), bill 45 (draft), bill e1 (overdue payable). `tsc` reports 0 errors, lint reports 0 problems, and there are no console errors.

**Option A screens are now all done.** Remaining: polish (icon, splash, name) and the APK build.

### Phase B: all modules with local storage ✅ (3 Dec 2026)
The full roadmap is in **[Bill-App-Roadmap.md](Bill-App-Roadmap.md)**. Build and run commands are in **[Mobile-Build-Commands.md](Mobile-Build-Commands.md)**.

**New packages** (all installed with `npx expo install`): `zustand` 5.1, `@react-native-async-storage/async-storage` 2.2.0, `expo-notifications` ~58.1.11, `expo-print` ~58.0.9, `expo-sharing` ~58.0.24.

**New and changed files**
| File | Purpose |
|---|---|
| `src/store/useAppStore.ts` | One Zustand store with `persist` → AsyncStorage (localStorage on web). Holds bills, advances, contacts, notes, reminderPrefs and settings, plus every action (add/update/delete bill, markSent, take/peek invoice no, add/delete payment, applyAdvance, add/delete advance, contacts CRUD + ensureContact, notes CRUD + checklist, reminder prefs, settings, export/import/reset/clear). A paid monthly bill auto-creates next month's bill |
| `src/store/useHydrated.ts` | `useSyncExternalStore` on `persist.hasHydrated` / `onFinishHydration`; the root layout shows a spinner until saved data loads |
| `src/services/notifications.ts` + `.web.ts` | Local reminders: handler, Android channel `bill-reminders`, permission, `syncReminders()` (cancel all, then schedule DATE triggers for each unpaid non-draft bill × offsets at the chosen hour), test reminder, tap → open bill. The web file is a no-op |
| `src/services/pdf.ts` | A4 HTML invoice (business header, bill to, items, GST, discount, payments, balance, UPI). Phone: `printToFileAsync` + `shareAsync`. Web: new window + `print()` |
| `src/services/backup.ts` | Export JSON (phone: Share sheet; web: download), parse pasted backup |
| `src/components/Field.tsx`, `Segmented.tsx`, `Markdown.tsx` | Labelled input with error, segmented switch, tiny Markdown renderer for notes |
| `src/domain/bill.ts` | + `monthlyTotals()` (chart from real bills), `contactBalance()` |
| `src/app/_layout.tsx` | Hydration gate, `ReminderSync` (reschedules 800 ms after changes), new routes |
| `src/app/(tabs)/*` | Dashboard, Bills, Reminders and Notes now read and write the store |
| `src/app/bill/new.tsx` | Create **and edit** (`?id=`), validation, contact suggestions, due-date chips, GST chips, discount, note, monthly repeat |
| `src/app/bill/[id].tsx` | Edit/Delete in the header, Mark as sent, Record payment, Share PDF, apply advance, delete payment, reminder on/off, linked notes |
| `src/app/bill/payment.tsx` | Record a payment (Full / Half, method, date, reference) |
| `src/app/contacts/index.tsx`, `edit.tsx` | Contacts list with balances, add/edit/delete (blocked while bills exist) |
| `src/app/advances/index.tsx`, `new.tsx` | Unused advances with an "apply to" hint, record an advance |
| `src/app/settings.tsx` | Business profile, bill defaults, export/restore backup, reset demo data, delete all |
| `src/utils/notify.ts` | + `confirm()` (uses `window.confirm` on web) |

**Tested on web at 375 px:**
- Dashboard from the store
- Create bill: INV-2026-0046 auto number, contact auto-created
- Edit bill
- Record half payment → **survives a page reload**
- Contacts with balances, Advances with the apply hint
- Settings, Notes (Markdown preview and edit toolbar)
- Reminders (web info banner, next 30 days)

`tsc` reports 0 errors and lint reports 0 problems.

### Phase B8: Polish ✅ (3 Dec 2026)
- `app.json`:
  - name **GramConnect Bills**, slug `gramconnect-bills`, scheme `gramconnectbills`
  - `android.package` / `ios.bundleIdentifier` = `com.gramconnect.bills`, `versionCode` 1
  - `SCHEDULE_EXACT_ALARM` permission (on-time reminders on Android 12+)
  - plugins: `expo-notifications` (white notification icon, green colour) and `expo-sharing`
  - green splash
- Icon set generated with Pillow (script in the session scratchpad): white receipt with a green ₹ on green.
  - Files: `icon.png` 1024, Android adaptive foreground/background/monochrome 512, `splash-icon.png`, `favicon.png`, `notification-icon.png`
  - The original Expo icons were backed up before being replaced.
- `eas.json`: `development`, `preview` (internal, **APK**) and `production` profiles.
- `npx expo-doctor`: **20/20 checks passed**.

### Phase B9: iPhone install (3 Dec 2026)
- Device: iPhone 11 Pro (UDID `00008030-001611011E60402E`), Xcode 27, CocoaPods.
- Signing: the **personal** team `RTB4T6C7WN` (`ios.appleTeamId`), deliberately **not** the company team `FBSY6JL6C6` (Indiabulls Securities Limited). A free personal team build expires after 7 days.
- Command: `npx expo run:ios --device 00008030-001611011E60402E --configuration Release`

### Phase B10: Android install on POCO M2 Pro (3 Dec 2026) ✅ (completed in B11)
- Device: POCO M2 Pro, Android 12, arm64, adb id `12b67afe`. Mac: Android SDK in `~/Library/Android/sdk`, JDK 17 (Homebrew).
- Command: `npx expo run:android --variant release --device 12b67afe`, which ran prebuild (`android/` generated, git-ignored) and then Gradle 9.4.1.
- Result: **BUILD SUCCESSFUL in 11m 33s**. APK at `android/app/build/outputs/apk/release/app-release.apk` (103 MB, includes all 4 CPU architectures).
- Install was blocked by MIUI (error E33). Waiting for "Install via USB" to be turned on, then `adb install -r` without rebuilding.
- All Android commands are documented in `Mobile-Build-Commands.md` section 3.

### Phase B11: Size reduction + reinstall on iPhone and Android (3 Dec 2026)
**Size changes:**
- Removed unused template packages: `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-image`, `expo-glass-effect`, `expo-symbols`, `@expo/ui`, `expo-web-browser`, `expo-device`. All are *optional* peer dependencies of expo-router.
- Added `expo-build-properties`: `buildArchs [arm64-v8a, armeabi-v7a]`, `useLegacyPackaging`, minify, shrinkResources, `gifEnabled/webpEnabled: false`.
- Restored `src/utils/format.ts` (E35) and removed the stale files (E36). `tsc` 0 errors, lint 0 problems, expo-doctor 20/20.

**Results:**
| Build | Before | After |
|---|---|---|
| Android release APK | 103 MB (4 ABIs, uncompressed libs) | **21 MB** (arm64 + armeabi-v7a, compressed) |
| iOS Release `.app` | — | 45 MB uncompressed (App Store download would be smaller) |

**iPhone 11 Pro:** pods needed a UTF-8 locale (E37). Signing needed `-allowProvisioningUpdates` (E38). Build succeeded and **installed**. Launch waits for the certificate to be trusted on the phone (E39).
**Android:** `./gradlew assembleRelease` BUILD SUCCESSFUL in 7 m 11 s. `adb install -r` **Success** on the POCO M2 Pro (Install via USB on). Launched: MainActivity in focus, dashboard renders with correct totals, no React Native errors in logcat. ✅
**iPhone:** after the certificate was trusted, `devicectl … process launch` reported **Launched**. ✅

### Phase B12: Client-ready release: fresh start, onboarding, splash, login, nav-bar fix (4 Dec 2026)
**1. Removed demo content.** `src/data/mock.ts` deleted (backup kept outside the repo), replaced by `src/data/defaults.ts` (empty business, bill no. 1). The "Reset to demo data" button and all demo wording are gone. Store `version: 2` with `migrate: () => freshData()` wipes data saved by older test builds **once** on update.

**2. Android navigation bar fix (E40).** `BottomBar` component plus an inset-aware tab bar.

**3. Onboarding** (`components/Onboarding.tsx`), 4 steps:
- Welcome (feature list)
- Business: name\*, owner\*, phone, email, plus optional GSTIN/UPI/address
- Login: username\*, password\* (6+ characters, letters + numbers), confirm, show/hide, optional fingerprint/Face ID
- Preferences: default GST, bill prefix (preview `INV-2026-0001`), auto-lock timing, reminders (asks notification permission)

Validation runs on every step. "Finish setup" creates the login, saves the profile, unlocks and opens the dashboard. The dashboard shows a **"Let's set up your billing"** checklist (add customer, create bill, record advance) until the first bill exists.

**4. Animated splash** (`components/AnimatedSplash.tsx`), about 6 s:
- Starts identical to the native splash (green #00AB4E, 120 px receipt), so `SplashScreen.hideAsync()` on the first layout is seamless.
- Animation: logo spring pop → glow pulse → receipt lines "print" → name and tagline slide up → progress bar fills → loading messages cycle → fade out.
- Waits for storage to load before finishing. Uses the RN `Animated` API with the native driver (Reanimated was removed for size).

**5. Authentication** (`services/auth.ts`, `services/secureStorage(.web).ts`, `store/useSession.ts`, `components/LockScreen.tsx`):
- The password is never stored. It's hashed: random 16-byte salt, SHA-256 repeated 1000× (expo-crypto), saved in the **iOS Keychain / Android Keystore** (expo-secure-store). Web preview falls back to localStorage.
- Every cold start is locked. Auto-lock after the app has been in the background (Immediately / 1 / 5 / 15 min).
- Lockout after 5 wrong attempts: 30 s, then 60 s, 120 s … up to 15 min. Survives restarts.
- Optional fingerprint/Face ID (expo-local-authentication, `faceIDPermission` set in app.json); the password always works too.
- "Forgot password?" → erase and set up again. Data is offline-only, so the password can't be recovered; a backup file can be restored afterwards.
- Settings → **Security**: signed in as, Lock now, Change password, biometrics toggle (asks for a biometric check before enabling), auto-lock time. **Danger zone**: delete business data, or erase app & sign out.
- While locked, the app underneath is hidden from screen readers.
- Limitation: the bill data itself (AsyncStorage) is not encrypted at rest. The login stops people using the app UI. Encrypting the data (expo-crypto AES) is a possible next step.

**Checks:** `tsc` 0 errors · `expo lint` 0 problems · expo-doctor 20/20. Web test: splash → onboarding (4 steps) → empty dashboard → reload → lock screen → wrong password ("4 attempts left") → correct password unlocks. No console errors.

### Phase B13: Dark / light theme (System default) (4 Dec 2026)
- **Setting:** `settings.themeMode`: `'system'` (default) | `'light'` | `'dark'`. Settings → **Appearance** has a System/Light/Dark switch (applied instantly). The dashboard header has a ☀️/🌙 quick toggle.
- **Palettes:** `theme.ts` → `lightColors` and `darkColors` with identical keys, plus new tokens: `dangerBorder`, `warningBorder`, `advanceBorder`, `chartMuted`, `buttonBg`, `buttonText`. The brand green `#00AB4E` is the same in both.
- **Hooks:** `useIsDark()` (setting + phone's `useColorScheme()`) and `useColors()` (active palette). Every component calls `const colors = useColors();`.
- **Root:** `ThemeSync` calls `Appearance.setColorScheme()` on native, so the keyboard, alerts and switches follow too. Expo Router's `ThemeProvider` gives headers, the tab bar and screen backgrounds the same palette. The status bar flips light/dark.
- **app.json:** `userInterfaceStyle: "automatic"` (required for dark mode on device); splash `dark` variant; `web.output: "single"`.
- **Store:** `merge` fills settings fields missing from older saves (e.g. `themeMode`) from the defaults.
- **Checks:** `tsc` 0 errors · lint 0 problems · expo-doctor 20/20. Web tested at 375 px in dark mode: onboarding, dashboard, quick toggle dark→light→dark, Settings Appearance, lock screen. No new console errors.
- **On device (POCO, Android 12, phone in dark mode):** APK built in 6 m 33 s and installed. The app followed the phone's dark mode automatically; the ☀️ quick toggle switched it to light instantly. The lock screen's fingerprint prompt unlocked on cold start (logcat: `BiometricPrompt … owner=com.gramconnect.bills`, `addAuthToken`).
- **iPhone:** Release build succeeded. Install is waiting because the phone shows as "unavailable" (needs unlock + reconnect).

### Phase B14: Demo build, diagnostic logs, release readiness (4 Dec 2026)
**Two builds from one codebase** (`app.config.ts` + `APP_VARIANT`):
| | Production | Demo |
|---|---|---|
| Name / ID | GramConnect Bills · `com.gramconnect.bills` | GramConnect Bills (Demo) · `com.gramconnect.bills.demo` |
| Icon | green | green with an orange **DEMO** band / orange round icon |
| Data | saved on the phone | **sample data in memory only**, reset on every launch (`noopStorage`) |
| Setup / login | onboarding + password/biometric | none: opens on the dashboard |
| Editing | everything | **locked**: `demoLocked('…')` shows "🔒 Available in the full version" (save/edit/delete bills, payments, advances, contacts, notes, mark sent, business settings) |
| Settings | all sections | Appearance, Business profile (read-only), Help & support, Demo version (Reset demo); Security/Backup/Danger zone hidden |
| PDF | normal | "DEMO — NOT A VALID INVOICE" watermark |
EAS profiles: `demo` (APK, `APP_VARIANT=demo`); `preview`/`production` set `APP_VARIANT=production`.

**Diagnostic logs** (`services/logger.ts`):
- Last 300 entries kept in AsyncStorage; global JS error handler, Hermes unhandled-promise tracker, web `error`/`unhandledrejection` listeners.
- Expo Router `ErrorBoundary` in the root layout shows a crash screen with "Try again" and "Send error report".
- Store and screen events logged with IDs only (no passwords, amounts, names or note text).
- Settings → **Help & support**: version/build/variant, Share diagnostic logs (share sheet / .txt download on web), Clear logs.
- Version comes from `expo-application`.

**Docs:** `Release-Readiness-and-Test-Plan.md` (verdict, pre-release checklist, known limitations, 33 production + 7 demo test cases, bug template, maintenance plan).

Checks: `tsc` 0 · lint 0 · expo-doctor 20/20. Web demo: opens on sample data, "Generate bill" → lock message, Settings sections correct, no console errors.

- **Developer credit:** "Created by Kunal Sahu · Software Developer" (one constant in `src/config/brand.ts`) is shown on the splash footer, the welcome screen, the lock screen footer, Settings → Help & support (Developer row) and the Settings footer. Deliberately **not** on bill PDFs, which go to the client's customers.
- **Device:** first round of production + demo APKs (21 MB each) built in about 4 min each and both installed side by side on the POCO. Rebuilt with the credit.

### Phase B15: Desktop: installable web app (PWA), demo set up (4 Dec 2026)
- **Desktop frame:** on web, the root layout centres the app in a 480 px column (phones unchanged).
- **`scripts/make-pwa.mjs <dir> <production|demo>`:** manifest (name, standalone, theme #00AB4E, 3 icons), `sw.js` (precaches every built file, versioned cache, old caches deleted, offline fallback to `index.html` incl. on error responses), install meta tags, `_redirects` + `vercel.json` + `404.html` for SPA hosting.
- **Icons:** `assets/pwa/{production,demo}/` (192, 512, maskable, apple-touch, favicon).
- **Scripts:** `npm run web:demo` (clean cache → `APP_VARIANT=demo expo export --platform web --output-dir dist-demo` → make-pwa) and `npm run web:demo:serve` (port 4173). `dist-demo/` is git-ignored.
- **Verified** (Chrome-based preview, desktop width): manifest linked, standalone, icons, service worker active and controlling, 66 files cached, sample data visible in the centred frame; a new build replaced the old cache automatically.
- **Docs:** `Desktop-Web-App-Guide.md`: Part A demo (build, run, install, share via Netlify/Vercel, browser support), Part B production guide with an estimate (minimal about 12–16 h, full about 30–40 h), web limitations, Electron alternative.

### Git: publishing plan (13 Dec 2026)
- Identity fixed (E53), push auth fixed (E54), `main` pushed and tracking `origin/main`.
- `Git-Daily-Push-Plan.md`: 5 branches → 5 PRs, one commit per day (Day 1–13): `chore/project-setup` → `feature/core-data-services` ("backend" layer) → `feature/ui-screens` (frontend) → `feature/desktop-pwa` → `docs/project-documentation`. Branch naming `type/short-description`, Conventional Commit messages, merge commits, delete the branch after merging.
- 13 Dec: first push verified on GitHub (2 commits, author Kunal Sahu <kunalsahu3131@gmail.com>, no build folders/keys). Repo was **Public** with Expo's template **MIT LICENSE**, so the user chose to make it **private** and remove `LICENSE` via branch `chore/remove-license` (plan Day 0b). Pushed `.claude/`, `.vscode/`, `AGENTS.md` checked: template config only, nothing sensitive.
- 13 Dec: Day 0b done. PR #1 `chore/remove-license` merged (`af15559`), `LICENSE` gone from `main`, repo private (unauthenticated GitHub request → 404). Push plan renumbered (project-setup = PR #2 … docs = PR #6) and given a progress tracker.
- 14 Dec: PR #2 `chore/project-setup` merged (`8280fa9`, Days 1–3). Days 4–5 pushed on `feature/core-data-services`; Day 6 files went into the Day 5 commit (E55). Merged branches `chore/remove-license` and `chore/project-setup` still need deleting.

### Phases A2–A8: planned
| Phase | Content | Status |
|---|---|---|
| A2 | Theme, types, format utils, domain logic, mock data | ✅ |
| A3 | Components: Card, StatusBadge, BillCard, Chip, AppButton | ✅ |
| A4 | Navigation: Stack + Tabs with the centre "+" | ✅ |
| A5 | Screens: Dashboard ✅ · Bills ✅ · Create Bill ✅ · Reminders ✅ · Notes ✅ · Bill Detail ✅ | ✅ |
| A6 | Polish: icon, splash, app.json name/package | ✅ (Phase B8) |
| A7 | EAS APK build and share on WhatsApp | ⏳ |
| A8 | Client demo and feedback | ⏳ |

## 5. Errors and fixes

| # | Date | Phase | Error / symptom | Cause | Fix |
|---|---|---|---|---|---|
| E1 | 2 Dec | A0 | `npm run reset-project` fails (missing script), and there is no `app/` folder | Project was created with the `blank-typescript` template, not the default template | Install Expo Router manually (Phase A1). Use `src/app/` for routes |
| E2 | 3 Dec | A4 | Routes not found, app opens the wrong screen | `layout.tsx` and `tabs/` instead of `_layout.tsx` and `(tabs)/` | Renamed: `_layout.tsx` = navigator file, `(tabs)` = route group (doesn't show in the URL) |
| E3 | 3 Dec | A4 | Bill detail route doesn't match `/bill/41` | File was named `{id].tsx` (typo) | Renamed to `[id].tsx` (square brackets = dynamic route) |
| E4 | 3 Dec | A4 | "Route is missing the required default export" | `add.tsx`, `notes.tsx`, `reminder.tsx` were empty | Each now has `export default function …`; renamed `reminder.tsx` → `reminders.tsx` to match the tab name |
| E5 | 3 Dec | A3 | `Cannot find module '../../src/components/...'` | Files already live inside `src/`, so `../../src/` points to the wrong place | Switched to the `@/` alias: `import Card from '@/components/Card'` |
| E6 | 3 Dec | A3 | Module not found: `./StatusBadge`, `../domain/bill` | File names didn't match imports (`StatusBadges.tsx`, `Cards.tsx`, `BillCards.tsx`, `bills.ts`) | Renamed files to `StatusBadge.tsx`, `Card.tsx`, `BillCard.tsx`, `domain/bill.ts` |
| E7 | 3 Dec | A2 | Money and dates show as blank | `money` and `shortDate` used `=> { … }` without `return`, so they returned `undefined` | Use expression arrows: `(n) => inr.format(n)` |
| E8 | 3 Dec | A2 | `daysFromNow is not exported` | Function was named `dateNDaysFromNow` | Renamed to `daysFromNow` |
| E9 | 3 Dec | A2 | TS: `Property 'item' does not exist`, `'quantity'` missing | Typos in `subTotal` | `b.items` and `item.qty` |
| E10 | 3 Dec | A2 | Paid receivables show "Paid", paid payables show "Received" | Ternary was reversed | `receivable → 'received'`, `payable → 'paid'` |
| E11 | 3 Dec | A2 | Overdue always 0 | Overdue check was commented out, and the filter used `'Overdue'` (capital O) | Restored `daysUntil(b.dueDate) < 0` and used lowercase `'overdue'` |
| E12 | 3 Dec | A2 | TS: `advances.reduce` doesn't exist | Parameter typed `Advance` instead of `Advance[]` | `advances: Advance[]` |
| E13 | 3 Dec | A2 | TS: mock bills missing `isDraft` and `recurring` | Fields were required in `Bill` | Made them optional (`isDraft?`, `recurring?`); renamed `payment` → `Payment` (types use PascalCase) |
| E14 | 3 Dec | A5 | `new.tsx` crashes: "Invalid hook call" | Hooks were at file top level, not inside a component | Wrapped in `export default function NewBill()` and built the form UI |
| E15 | 3 Dec | A5 | `[id].tsx`: `bills is not defined`, `colors is not defined` | Imports were left as a comment | Added the imports |
| E16 | 3 Dec | A4 | `Unable to resolve "@expo/vector-icons"` | Package not installed | `npx expo install @expo/vector-icons` |
| E17 | 3 Dec | A4 | TS2322 on `tabBarIcon` (color is `ColorValue`, not `string`) and lint `react/display-name` | Icon helper typed `color: string` and returned an anonymous component | Typed `color: ColorValue` and returned a named `function TabIcon` |
| E18 | 3 Dec | A2 | `tsc` errors from the `example/` folder | `example/` (old template code) is included by `**/*.tsx` | Added `"exclude": ["example", "node_modules"]` to `tsconfig.json` |
| E19 | 3 Dec | Web | Buttons do nothing on web (no popup) | `Alert.alert` is a no-op in react-native-web | Added `src/utils/notify.ts`: uses `window.alert` on web and `Alert.alert` on mobile |
| E20 | 3 Dec | Web | Item row overflows the screen on web | Web `<input>` has a built-in minimum width | Added `minWidth: 0` to the flex inputs |
| E21 | 3 Dec | Tooling | Code edits not appearing in the browser | Dev server was started with `CI=1`, which turns off file watching/reload | Start without `CI=1` (`npx expo start --web`) |
| E22 | 3 Dec | A5 | `tsc`: `Cannot find name 'bills'` in `bill/{id].tsx` | The old misnamed file reappeared, most likely saved again from an open VS Code tab | Deleted `{id].tsx`. Close old tabs after renaming files |
| E23 | 3 Dec | A2 | "Due tomorrow" instead of "in 2 days", and "8 days overdue" instead of 7 (only after midnight IST) | `toISOString()` is UTC: from 00:00 to 05:30 IST it returns yesterday's date. `new Date('YYYY-MM-DD')` is also parsed as UTC | `daysFromNow` builds the date from local `getFullYear/getMonth/getDate`, and the new `parseLocal()` creates local-midnight dates for `daysUntil` and `shortDate` |
| E24 | 3 Dec | A5 | Note body scrolls inside a small box on web | Multiline `TextInput` doesn't grow by itself | Store the height from `onContentSizeChange` and set `height: Math.max(80, h)` |
| E25 | 3 Dec | A5 | "Apply" button squashed inside the advance card | `AppButton` uses `flex: 1`, which needs a row container, but it sat in a fixed-width column | Used a dedicated `Pressable` with its own height and padding. Use `AppButton` only in full-width button rows |
| E26 | 3 Dec | B | Screen re-renders forever / "getSnapshot should be cached" risk | Zustand v5 selector returned a **new object** each render (`s => ({ bills: s.bills.length, … })`) | Wrap it in `useShallow(...)` from `zustand/react/shallow`, or select single values |
| E27 | 3 Dec | B | Lint `react-hooks/set-state-in-effect` in `useHydrated`, `bills.tsx`, `notes.tsx` | `setState` called directly inside `useEffect` | Hydration: `useSyncExternalStore`. Route params: "adjust state during render" (`if (param !== seen) { setSeen(param); … }`) |
| E28 | 3 Dec | B | Lint `import/namespace`: `AndroidImportance` not found | False positive: expo-notifications re-exports it with `export *` (checked in `build/index.js`) | One-line `eslint-disable-next-line` with the reason |
| E29 | 3 Dec | B | TS: `Element \| null` not assignable to `ListHeaderComponent` | FlatList header props don't accept `null` | Use `undefined` instead of `null` |
| E30 | 3 Dec | B | Importing `expo-notifications` directly in a screen breaks the web build | Notifications have no web implementation | Platform files: `notifications.ts` (native) + `notifications.web.ts` (no-op); screens import only the service |
| E31 | 3 Dec | B8 | ₹ drawn as an empty box on the generated icon | Arial Unicode has no U+20B9 (₹) glyph | Use Helvetica Bold (`Helvetica.ttc`, index 1), which has ₹ |
| E32 | 3 Dec | Web | Console: `[Refresh] Expected to find the updated module` | Hot reload got confused by many file edits during a live session (dev only) | Reload the page or restart `npx expo start --clear`. Not an app bug |
| E33 | 3 Dec | B10 | Local release build OK (11 min 33 s, 103 MB APK), but `adb install` failed: `INSTALL_FAILED_USER_RESTRICTED: Install canceled by user` (POCO M2 Pro, Android 12, MIUI) | MIUI blocks USB installs unless **Install via USB** is on, and its "Allow" popup times out if nobody taps it | Developer options → **Install via USB** + **USB debugging (Security settings)** (needs a Mi account and a SIM). Keep the phone unlocked and tap Install. Or install the APK from the Files app |
| E34 | 3 Dec | B10 | Release APK is 103 MB | Contains native libraries for 4 CPU types (x86 23.4 MB, x86_64 23.7 MB, armeabi-v7a 15.4 MB, arm64 22.3 MB), stored uncompressed (RN ≥ 0.73 default), plus unused template packages (Reanimated, Worklets, Gesture Handler, expo-image…) | `expo-build-properties`: `buildArchs: [arm64-v8a, armeabi-v7a]`, `useLegacyPackaging: true`, `enableShrinkResourcesInReleaseBuilds`, `gifEnabled/webpEnabled: false`. Uninstall unused packages. Then `prebuild --clean`. Expected about 22–28 MB |
| E35 | 3 Dec | B | `src/utils/format.ts` went back to the old buggy version (`money` without return, `toISOString`) | File overwritten, most likely from an old open editor tab | Restore the E7 and E23 fixes, close old tabs. (User fixing; guide mode) |
| E36 | 3 Dec | B11 | `tsc`: Cannot find module `../domain/bills` in `src/components/BillCards.tsx`; a stray `src/app/tabs/add.tsx` route also appeared | Old files were recreated, most likely saved from open editor tabs (same cause as E22/E35) | Moved both to a scratchpad backup and removed them. **Close old editor tabs after renames** |
| E37 | 3 Dec | B11 | `pod install` crashes: `Unicode Normalization not appropriate for ASCII-8BIT (Encoding::CompatibilityError)` | CocoaPods (Ruby) needs a UTF-8 locale; the shell had none | `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` before `pod install` (add it to `~/.zshrc`) |
| E38 | 3 Dec | B11 | iOS: `No profiles for 'com.gramconnect.bills' were found … pass -allowProvisioningUpdates` | `prebuild --clean` made a fresh Xcode project, so no profile existed yet | `xcodebuild … -allowProvisioningUpdates -allowProvisioningDeviceRegistration DEVELOPMENT_TEAM=RTB4T6C7WN` (see the commands doc) |
| E39 | 3 Dec | B11 | iPhone: app installs but won't open: `invalid code signature … profile has not been explicitly trusted by the user` | New personal-team certificate must be trusted on the phone once | iPhone **Settings → General → VPN & Device Management → Apple Development: … → Trust** |
| E40 | 4 Dec | B12 | POCO (Android, 3-button nav): bottom tab bar and Save/Cancel bars sit under the system navigation buttons and can't be tapped | Android draws apps edge-to-edge; `tabBarStyle: { height: 64 }` overrode React Navigation's automatic bottom inset, and custom bottom bars had no inset | `useSafeAreaInsets()`: tab bar `height: 60 + bottom`, `paddingBottom: bottom`; new `components/BottomBar.tsx` adds `insets.bottom` to every action bar; list screens pad `24 + insets.bottom` |
| E41 | 4 Dec | B12 | Lint (React Compiler) `react-hooks/refs`: "Cannot access refs during render" ×33 in `AnimatedSplash` | `useRef(new Animated.Value()).current` read during render | Create Animated values once with `useState(() => new Animated.Value(0))` |
| E42 | 4 Dec | B12 | (Design risk) iOS Keychain keeps data after uninstall, so an old login could survive a reinstall | expo-secure-store docs | Gate on the store's `onboarded` flag (wiped on reinstall); onboarding always **overwrites** the login |
| E43 | 4 Dec | B13 | Dark mode: text would be black on a dark background | React Native `<Text>`/`<TextInput>` default to black | `components/Themed.tsx`: themed `Text` and `TextInput` (default colour, placeholder, keyboard appearance); every screen imports these instead of RN's |
| E44 | 4 Dec | B13 | Dark mode: "Generate bill" button white text on a white button | `AppButton` used `colors.text` as its background | New tokens `buttonBg`/`buttonText` that flip with the theme |
| E45 | 4 Dec | B13 | Web: `Appearance.default.setColorScheme is not a function` | react-native-web doesn't implement it | Theme is resolved in `useIsDark()` (setting + `useColorScheme()`); the native override is called only when the function exists |
| E46 | 4 Dec | B13 | Web: "A tree hydrated but some attributes … didn't match" | `web.output: "server"` pre-renders on the server in light mode, then the browser switches to dark | `web.output: "single"` (plain single-page app; no server rendering needed for an offline app) |
| E47 | 4 Dec | B13 | (Design) colours stuck after a theme switch | A static `colors` object + the React Compiler memoising components = no re-render | `useColors()` hook in every component (codemod over 26 files); module-level styles became hooks/functions (`useInputStyle()`, StatusBadge `map(colors)`, `dueInfo(…, colors)`) |
| E48 | 4 Dec | B14 | Demo web preview showed production behaviour (no DEMO badge) | Both web servers share Metro's transform cache; on web the app config is inlined at bundle time | Start the demo server with `--clear`; native builds clear `$TMPDIR/metro-*` and `node_modules/.cache` before each variant build |
| E49 | 4 Dec | B14 | Demo opened with blank business name instead of "Demo Traders" | zustand `persist.merge` runs even when nothing is saved; it rebuilt `settings` from `defaultSettings`, wiping the starting state | Merge on top of the current state: `settings: { ...current.settings, ...p.settings }` |
| E50 | 4 Dec | B15 | User ran `expo export` from `~/Documents/Dev`, and npx offered to download Expo | Command run outside the project folder | Always `cd ~/Documents/Dev/ownPractice/bill-generator-app` first (or use `npm run web:demo`) |
| E51 | 4 Dec | B15 | Offline reload showed a blank page in the preview | Service worker only fell back on network *rejection*; a proxy/server error *response* (502) was passed through. Also the dev preview tool appears to bypass service workers on reload | Fallback on `!res.ok` too. Verify offline in real Chrome (DevTools → Application → Offline) |
| E52 | 13 Dec | Git | GitHub repo empty; `main` has no upstream (`fatal: no upstream configured`) | Repo created and `origin` added, but nothing pushed yet | First push with `git push -u origin main`, then commit and push in small steps |
| E53 | 13 Dec | Git | Latest commit author email `KunalSahu3131gmail.com` (missing `@`); first commit uses the work email `sahu.kunal@indiabulls.com` / `kunaltrainee-dev` | Wrong local `user.email`; template commit made with the global (work) identity | Set the correct local name/email (or GitHub noreply), rewrite both unpushed commits with `git rebase -r --root --autostash --exec "git commit --amend --no-edit --reset-author"` before the first push |
| E54 | 13 Dec | Git | `git push -u origin main` → `Permission to KunalSahu2023/bill-generation-mobile-app.git denied to kunaltrainee-dev` (403) | macOS Keychain holds the work GitHub login (`kunaltrainee-dev`), and the remote URL had no username, so git used the work account | `git remote set-url origin https://KunalSahu2023@github.com/KunalSahu2023/bill-generation-mobile-app.git`, push again, and enter the personal **classic PAT (repo scope)** if asked. Same fix as the JWT-JAVA-REACT repo. Identity fix from E53 confirmed (both commits now `Kunal Sahu <kunalsahu3131@gmail.com>`) |
| E55 | 14 Dec | Git | Day 6 `git commit` made no commit ("nothing to commit"); store/theme files appeared in the Day 5 commit `d3aad88` | `src/store` + `src/theme.ts` were staged before the Day 5 commit, so they went into it | Code is safe and pushed. Either keep it (PR #3 as is) or split with `git reset --soft HEAD~1` → restore staged store/theme → two commits → `git push --force-with-lease` (feature branch only). Always run `git diff --cached --stat` before committing |

## 6. Command cheat-sheet

```bash
npx expo start                 # dev server (scan the QR with Expo Go)
npx expo start --clear         # clear the cache after config changes
npx expo install <pkg>         # always use this instead of npm install, so versions match SDK 58
npx tsc --noEmit               # type-check
npx expo lint                  # lint
npx expo-doctor                # diagnose dependency/config problems
npx expo install --fix         # fix incompatible versions
npx eas-cli@latest build -p android --profile preview   # build the APK
```

## 7. Code reference (filled in as files are written)
_Each completed phase adds its files here, with a short note on what each one does._

## 8. Learnings and notes
- **Expo Router naming rules:** `_layout.tsx` defines a navigator; `(group)` folders don't appear in the URL; `[param].tsx` is a dynamic route; every route file must `export default` a component.
- **Web differences:** `Alert.alert` does nothing, and inputs need `minWidth: 0` inside flex rows. Test on the phone before the demo.
- An arrow function with `{ }` needs `return`; `=> value` returns automatically.
- **Dates:** never use `toISOString()` or `new Date('YYYY-MM-DD')` for local calendar dates in India, because both work in UTC. Build and parse dates with local getters.
- After renaming a file, close its old editor tab, or a save will recreate the old file.
- **Zustand v5:** select primitives, or use `useShallow` for objects and arrays built inside the selector.
- **Platform files:** `x.ts` + `x.web.ts` lets one import work on phone and web with different code.
- **Signing:** use your **personal** Apple team for personal projects, never the employer's team.
- Expo changes between SDK versions, so check the versioned docs at `docs.expo.dev/versions/v58.0.0/` rather than old tutorials.
- Expo Go only includes Expo's bundled native modules. Option B libraries such as MMKV need a development build.
