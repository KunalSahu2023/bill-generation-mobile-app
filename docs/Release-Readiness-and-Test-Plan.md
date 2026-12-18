# GramConnect Bills: Release Readiness, Test Plan and Maintenance

_Last updated: 4 Dec 2026 · App v1.0.0 (build 1) · Expo SDK 58_

---

## 1. Verdict: is it ready for the client?

| Build | Status | Use it for |
|---|---|---|
| **Demo** (`GramConnect Bills (Demo)`, `com.gramconnect.bills.demo`) | ✅ **Ready to show** | Showing clients and the market. Preview only: sample data, nothing saved, editing locked |
| **Production** (`GramConnect Bills`, `com.gramconnect.bills`) | 🟡 **Beta, not yet ready to hand over** | Internal testing on your own phones until the checklist in section 2 is done |

The production app has all its features and has been tested by the developer on web and on one Android phone (POCO M2 Pro). It still needs a **full structured test pass, a properly signed release build, and a few release tasks** before a client relies on it for real business data.

---

## 2. Must-do before giving the production app to a client

| # | Item | Why it matters | Status |
|---|---|---|---|
| 1 | **Run the full test plan (section 4) on 2+ Android phones and 1 iPhone** | Only one Android phone has been tested so far | ⏳ |
| 2 | **Build the client APK with EAS** (`eas build -p android --profile production` or `preview`) | Local APKs are signed with a **debug key**. Updates must be signed with the **same key**, otherwise Android refuses them or the client must uninstall, which **deletes their data** | ⏳ |
| 3 | **Commit everything to git and tag the release** (`git tag v1.0.0`) | Nothing has been committed since "Initial commit". A lost laptop means lost source code | ⏳ |
| 4 | **Approve the app name** (and change it before the first client install) | Changing the app ID after release isn't possible without reinstalling | ⏳ |
| 5 | **Test backup → reinstall → restore** on a real phone | Data lives only on the phone; uninstalling deletes it. Backup is the client's only safety net | ⏳ |
| 6 | **Decide on automatic crash reporting** (section 6) | Logs currently stay on the phone until the client shares them | ⏳ decision |
| 7 | Short **privacy note / terms** for the client | The app stores business data and asks for notification and biometric permissions | ⏳ |
| 8 | Raise `version` / `android.versionCode` for every release you send | Android won't install an update with the same or a lower versionCode | process |

### Known limitations (tell the client, or plan to fix)
- **Data is not encrypted at rest.** The login protects the app screens, but the bill data in app storage is plain JSON. Fix: encrypt with expo-crypto AES (roadmap).
- **Storage size:** AsyncStorage on Android is limited to about 6 MB by default, roughly 5,000+ bills. That's fine for a small shop; move to SQLite (roadmap Option B) for heavy use.
- **Dates are typed as YYYY-MM-DD** (with +7/+15/+30 day buttons). A calendar picker would be easier for clients.
- **Reminders on Xiaomi/POCO/Oppo/Vivo** can be delayed by battery saver. The client should set Battery saver → **No restrictions** for the app.
- **No password recovery** (offline app). "Forgot password" erases the app; data can be restored from a backup.
- **One user per phone**, with no multi-device sync (no server).
- **No automated tests.** All testing is manual.

---

## 3. What is already done and verified

| Area | Verified on |
|---|---|
| Dashboard, Bills (filters, search, sort), Bill detail, Create/Edit bill, Payments, Advances, Contacts, Reminders, Notes (Markdown + checklist), Settings | Web (375 px) + POCO |
| Local storage: data survives restart; old test data wiped once on upgrade (store v2) | Web + POCO |
| Onboarding (4 steps) → empty dashboard with setup checklist | Web + POCO |
| Login: hashed password in Keychain/Keystore, lockout after 5 wrong attempts, auto-lock, fingerprint | Web + POCO (fingerprint unlock confirmed in logcat) |
| Animated splash (~6 s) | POCO |
| Android navigation bar no longer covers bottom buttons | POCO |
| Dark / light / system theme, quick toggle | Web + POCO |
| APK size 103 MB → 21 MB | POCO |
| Diagnostic logs + crash screen + "Share diagnostic logs" | Web (needs a device test) |
| Demo build: sample data, nothing saved, locked features, DEMO banner/icon/PDF watermark | Web (device install pending) |
| iPhone Release build | Builds ✅; install pending (phone "unavailable") |

Checks run on every change: `npx tsc --noEmit` (0 errors) · `npx expo lint` (0 problems) · `npx expo-doctor` (20/20).

---

## 4. Test plan (production app)

**How to use:** test on a **fresh install** (uninstall first) and again as an **update over the previous version**. Mark each row ✅/❌ and attach the diagnostic log for every ❌ (section 5).

### 4.1 Device matrix
| Device | OS | Why |
|---|---|---|
| POCO M2 Pro | Android 12 (MIUI) | Developer phone, 3-button navigation |
| Any low-end Android (2–3 GB RAM) | Android 10/11 | Slow phones, 32-bit armeabi-v7a |
| Any recent Android (Samsung/Pixel) | Android 14/15 | Gesture navigation, newest permissions |
| iPhone 11 Pro | iOS (current) | Face ID, iOS keyboard, notch |

For each, test **light and dark** theme and **large system font** (Settings → Display → Font size).

### 4.2 Functional test cases
| ID | Area | Steps | Expected |
|---|---|---|---|
| T01 | Install / splash | Fresh install → open | Animated splash ~6 s → Welcome screen. No crash |
| T02 | Onboarding validation | Leave business name empty → Continue | Red error, can't continue |
| T03 | Onboarding password | Password `abc` / mismatch | "Use at least 6 characters…" / "Passwords do not match" |
| T04 | Onboarding finish | Complete all 4 steps | Dashboard with "Let's set up your billing" checklist, business name shown |
| T05 | Login | Close app (swipe away) → reopen | Splash → lock screen. Correct password unlocks |
| T06 | Wrong password | 5 wrong attempts | "Too many wrong attempts", countdown 30 s; can't log in during countdown, even after restarting the app |
| T07 | Fingerprint/Face ID | Enable in Settings → Security, restart | Biometric prompt appears; success unlocks; "Use password" works |
| T08 | Auto-lock | Set 1 min, go to home screen 2 min, return | Lock screen |
| T09 | Create bill | + → customer, 2 items, GST 18%, discount → Generate | Bill opens with correct totals; number INV-YYYY-0001, next one 0002 |
| T10 | Bill validation | Generate with no items / due date before issue date | Errors shown, nothing saved |
| T11 | Draft | Save draft → Bills → Draft filter | Draft appears; "Mark as sent" moves it to Sent |
| T12 | Edit bill | Edit icon → change rate → Save | Totals update everywhere (dashboard too) |
| T13 | Partial payment | Record payment = half | Status Partial, progress bar 50%, payment in history |
| T14 | Full payment | Record remaining | Status Received; "Record payment" button disappears |
| T15 | Overpayment | Enter more than the balance | "Amount is more than the balance" |
| T16 | Advance | Advances → record ₹5,000 for customer → open their unpaid bill → Apply | Balance reduces by the advance; advance list updates |
| T17 | Payable + monthly | Create a payable "Rent", Repeats monthly → pay in full | Next month's rent bill is created automatically |
| T18 | Overdue | Create a bill with a due date in the past | Shows Overdue (red) on dashboard, bills and reminders |
| T19 | Delete | Delete a payment, then a bill | Confirmation shown; totals recalculate |
| T20 | PDF | Bill → Share PDF → WhatsApp | PDF with business details, items, GST, balance, UPI line |
| T21 | Contacts | Add/edit/delete contact; try deleting a contact who has bills | Can't delete while they have bills; balance "owes you / you owe" correct |
| T22 | Notes | New note, **bold**, heading, list, checklist, link to bill, pin, search, delete | Formatting shows in Preview; link opens the bill |
| T23 | Reminders | Allow notifications → create a bill due tomorrow → "Send test" | Test notification in ~5 s; tapping it opens the bill |
| T24 | Reminder on/off | Turn a bill's switch off | That bill's reminders are cancelled ("scheduled" count drops) |
| T25 | Theme | Settings → Appearance: System/Light/Dark; dashboard ☀️/🌙 | Whole app switches, including headers, tabs and keyboard |
| T26 | Backup | Settings → Export backup → send to yourself | JSON file/text received |
| T27 | Restore | Erase app → onboard → Restore backup (paste) | All bills, contacts and notes come back |
| T28 | Change password | Wrong current password / new password | Error / "Password changed", new one works after restart |
| T29 | Erase app | Settings → Erase app & sign out | Back to Welcome; all data gone |
| T30 | Update keeps data | Install the next APK version over the current one | Data and login still there |
| T31 | Rotation / small screen / big font | Use a 5" phone with large font | No overlapped or cut-off buttons; bottom buttons above the nav bar |
| T32 | Offline | Airplane mode, use everything | Everything works (no internet needed) |
| T33 | Crash report | Settings → Help & support → Share diagnostic logs | Log text opens in the share sheet (WhatsApp/email) |

### 4.3 Demo build test cases
| ID | Steps | Expected |
|---|---|---|
| D01 | Install demo APK next to the real app | Two separate apps; demo icon has an orange **DEMO** band |
| D02 | Open demo | Splash → straight to dashboard with sample data. No setup, no login. Orange DEMO banner |
| D03 | Browse: bills, filters, bill detail, reminders, notes, contacts, advances, theme | All work |
| D04 | Try + → Generate bill / Record payment / Edit / Delete / New note / Edit note | "🔒 Available in the full version"; nothing changes |
| D05 | Share PDF | PDF opens with a **"DEMO — NOT A VALID INVOICE"** watermark |
| D06 | Close and reopen | Fresh sample data again (nothing saved) |
| D07 | Settings | Only Appearance, Business profile (save locked), Help & support, Demo version; no Security/Backup/Danger zone |

---

## 5. Bug reporting and logs (for you and the client)

### How the client sends you a problem
1. Open the app → **Settings → Help & support → Share diagnostic logs**.
2. Choose **WhatsApp** (or email) and send it to you, with a screenshot and one line: *what I did → what happened → what I expected*.
3. If a screen crashed, the app shows **"Something went wrong"**. Tap **Send error report**.

### What the log contains
- Header: app name, version and build, demo/production, Android/iOS version, phone model.
- The last **300 events** (oldest first), with time, level, event and details. Events include: `app_start`, `onboarding_complete`, `unlock_password` / `unlock_biometric` / `unlock_failed`, `bill_created/updated/deleted`, `payment_added`, `advance_added`, `backup_exported/imported`, `pdf_shared`, `reminders_synced`, `settings_changed`, `auto_locked`.
- Errors: `fatal_js_error`, `js_error`, `unhandled_promise`, `screen_crash`, `pdf_share_failed`, `backup_export_failed`, `reminders_sync_failed`, each with the error message and the top of the stack.
- **Never** logged: passwords, amounts, customer names, note text.

### Bug report template
```
App version / build:      (from Settings → Help & support)
Phone / OS:
Steps to reproduce:  1.  2.  3.
Expected:
Actual:
Screenshot / video:
Diagnostic log attached: yes / no
```

### Developer: reading logs on a connected phone
```bash
adb logcat ReactNativeJS:V *:E
```

---

## 6. Maintenance plan (after hand-over)

| Task | How |
|---|---|
| Track bugs | One list (Notion/GitHub Issues/Sheet) with ID, client, version, steps, log, status |
| Fix → release | Fix → `tsc` + lint + doctor → raise `version` + `versionCode` → **EAS build with the same keystore** → send APK/link → client installs over the old app (data kept) |
| Faster JS-only fixes (optional) | **EAS Update** (over-the-air): small JS fixes reach clients without a new APK. Needs an Expo account and the `expo-updates` package |
| Automatic crash reports (optional) | **Sentry** (`@sentry/react-native`): crashes arrive in a web dashboard automatically. Needs a Sentry account (free tier), internet on the client's phone, and a line in the privacy note. The on-device log stays as the offline fallback |
| Keep the signing key safe | EAS stores it. Never lose access to the Expo account used for the first client build |
| Versions | Keep `CHANGELOG.md`: version, date, what changed, which bugs were fixed |

---

## 7. Commands

```bash
# production APK for the client (signed, recommended)
npx eas-cli@latest build -p android --profile production
# demo APK to show clients
npx eas-cli@latest build -p android --profile demo
```
Local builds (debug-signed, for your own testing):
```bash
rm -rf "$TMPDIR"/metro-* node_modules/.cache   # avoid mixing demo/production builds
APP_VARIANT=demo npx expo prebuild --platform android --clean && (cd android && APP_VARIANT=demo ./gradlew assembleRelease)
```
More commands are in `Mobile-Build-Commands.md`.
