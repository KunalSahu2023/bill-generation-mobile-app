# GramConnect Bills: Roadmap (React Native + Local Storage)

> Offline-first bill app. All data stays on the phone, with no server and no login.
> Project: `~/Documents/Dev/ownPractice/bill-generator-app` · Expo SDK 58 · React Native 0.88 · TypeScript
> Status as of 3 Dec 2026: **all modules built and working with local storage**. Next step: Android APK build.

---

## 1. Modules (what the app covers)

| # | Module | What it does | Screen / file | Status |
|---|---|---|---|---|
| 1 | **Dashboard** | Net balance, To receive / To pay, tiles for Sent · Received · Pending · Overdue · Advance · Drafts, overdue alert, upcoming 7 days, 6-month Billed vs Received chart, shortcuts | `src/app/(tabs)/index.tsx` | ✅ |
| 2 | **Bills (summary)** | Receivable / Payable, filters (All, Sent, Pending, Partial, Overdue, Received, Draft), search, sort (due / newest / amount), totals strip; dashboard tiles open it pre-filtered | `src/app/(tabs)/bills.tsx` | ✅ |
| 3 | **Bill generation** | Create and edit bills, auto bill number, contact suggestions, issue/due dates with +7/+15/+30 quick picks, line items, GST 0/5/12/18/28 %, discount, note, monthly repeat (payables), reminder switch, validation, save draft | `src/app/bill/new.tsx` | ✅ |
| 4 | **Bill detail** | Balance, progress bar, due banner, apply advance, items and tax, payment history (deletable), linked notes, edit, delete, mark as sent | `src/app/bill/[id].tsx` | ✅ |
| 5 | **Payments** | Record full or part payment (UPI / Cash / Bank / Card / Cheque, reference, date); a paid monthly bill auto-creates next month's bill | `src/app/bill/payment.tsx` | ✅ |
| 6 | **Advances** | Record money received before billing, list unused advances, "can be applied to INV-…" hint, apply to a bill (partial use supported) | `src/app/advances/*` | ✅ |
| 7 | **PDF bill** | A4 tax invoice with your business header, customer, items, GST, payments, balance and UPI ID. Phone: PDF file + share sheet (WhatsApp, email). Web: print / Save as PDF | `src/services/pdf.ts` | ✅ |
| 8 | **Reminders** | Real local notifications (3 days / 1 day before / on the due day, at a chosen hour), per-bill on/off, overdue list, next 30 days, test reminder, tapping a notification opens the bill | `src/app/(tabs)/reminders.tsx`, `src/services/notifications.ts` | ✅ |
| 9 | **Notes** | Formatted notes (Markdown: headings, bullets, numbered, **bold**, _italic_), toolbar, Edit/Preview, pin, tags, checklist, link to a bill, search, auto-save | `src/app/(tabs)/notes.tsx`, `src/components/Markdown.tsx` | ✅ |
| 10 | **Contacts** | Customers and vendors, balance per contact ("owes you" / "you owe"), their bills, GSTIN and address (printed on the PDF); created automatically from bills | `src/app/contacts/*` | ✅ |
| 11 | **Settings and Backup** | Business profile, default GST, bill prefix and next number, export backup (share / download JSON), restore (paste), reset demo data, delete all | `src/app/settings.tsx`, `src/services/backup.ts` | ✅ |

---

## 2. Architecture

```
┌──────────── Screens (src/app, Expo Router) ────────────┐
│ Dashboard · Bills · Bill new/detail/payment · Reminders │
│ Notes · Contacts · Advances · Settings                  │
└───────────────┬─────────────────────────────────────────┘
                │ useAppStore(selector) / actions
┌───────────────▼─────────────────────────────────────────┐
│ Store  src/store/useAppStore.ts  (Zustand + persist)    │
│ bills · payments · advances · contacts · notes ·        │
│ reminderPrefs · settings  +  all actions                │
└───────┬──────────────────────────────┬──────────────────┘
        │ auto-save (JSON)             │ pure functions
┌───────▼──────────┐         ┌─────────▼──────────────────┐
│ AsyncStorage     │         │ Domain  src/domain/bill.ts │
│ (phone storage;  │         │ total · balance · status · │
│  localStorage on │         │ summary · upcoming ·       │
│  web)            │         │ monthlyTotals · contactBal │
└──────────────────┘         └────────────────────────────┘
Services: notifications (local reminders) · pdf (expo-print + expo-sharing) · backup (JSON)
```

**Rules that keep it simple and correct**
1. **Status is calculated, never stored.** Overdue, partial and paid come from `getStatus()` using the dates and payments.
2. **One store** owns every piece of data and every change (action). Screens only read and call actions.
3. **Domain functions are pure** (no React, no storage), so they're easy to test and reuse when moving to SQLite or a server.
4. **Reminders are rebuilt from the data** (cancel all, then reschedule) whenever bills or settings change, so they can't drift out of sync.
5. **Dates are local `YYYY-MM-DD` strings.** Never use `toISOString()` for calendar dates (see error E23).

---

## 3. Local storage design

| Choice | Why |
|---|---|
| **Zustand + `persist` + AsyncStorage** (current) | Simple, works on Android, iOS **and web**, small data (hundreds of bills), whole state saved as JSON automatically |
| `partialize` | Saves only data, never functions |
| `version: 1` in persist | Lets a future change migrate old saved data (`migrate()`) |
| Hydration gate (`useHydrated` + `useSyncExternalStore`) | Shows a spinner until saved data loads, so there's no flash of demo data |
| Backup = JSON export / import | Data lives only on the phone, and uninstalling deletes it |

**When to move to SQLite (`expo-sqlite`)**: when there are more than about 2,000 bills or reports need heavy queries.
- Keep `src/domain/*` and the screens as they are.
- Replace the store's storage with a repository layer (`billRepo.getAll()`, `billRepo.insert()`…).
- Tables are already designed in the first roadmap: contacts, bills, bill_items, payments, reminders, notes.
- Migrate once by reading the AsyncStorage JSON and inserting rows.

---

## 4. Data model (TypeScript, `src/types.ts`)

```
Bill { id, billNo, direction: receivable|payable, contactName, contactId?, items[], taxPercent,
       discount, issueDate, dueDate, payments[], isDraft?, recurring?: 'monthly'|null, note?, createdAt? }
BillItem { id, description, qty, rate }
Payment { id, amount, method, paidOn, reference? }
Advance { id, contactName, contactId?, amount (unused part), receivedOn, method?, note? }
Contact { id, name, type: customer|vendor|both, phone?, email?, address?, gstin? }
Note { id, title, body (Markdown), tags[], pinned, billId?, updatedAt, checklist?[] }
ReminderPrefs { offsets: (3|1|0)[], hour, disabledBillIds[] }
Settings { businessName, ownerName, phone, email, address, gstin, upiId, defaultGst, invoicePrefix, nextInvoiceNo }
```

---

## 5. Phased roadmap

| Phase | Content | Status |
|---|---|---|
| P0 | Planning, feature list, schema | ✅ 2 Dec |
| P1 | Clickable prototype (6 screens) | ✅ 2 Dec |
| A0–A5 | Option A demo: Expo Router, theme, domain logic, mock data, 6 screens | ✅ 3 Dec |
| **B1** | **Local storage store** (Zustand + AsyncStorage), hydration, all CRUD actions | ✅ 3 Dec |
| **B2** | **Bills**: create/edit/delete/draft/send, validation, auto numbering, contact suggestions | ✅ 3 Dec |
| **B3** | **Payments and Advances**: record payment, apply advance, monthly auto-renew | ✅ 3 Dec |
| **B4** | **PDF invoice** and sharing | ✅ 3 Dec |
| **B5** | **Real reminders** (expo-notifications), tap to open the bill | ✅ 3 Dec |
| **B6** | **Notes** with Markdown, checklist, pin, tags, bill link | ✅ 3 Dec |
| **B7** | **Contacts**, **Settings**, **Backup / Restore** | ✅ 3 Dec |
| **B8** | **Polish**: app name, icon set, splash, package id, notification icon, `eas.json` | ✅ 3 Dec |
| **B9** | **Android APK** with EAS, then share on WhatsApp | ⏳ needs your Expo login |
| C1 | Test on 2–3 real Android phones (small screen, Android 12–15), fix issues | ⏳ |
| C2 | Client demo and feedback round | ⏳ |
| D (later) | Proper date picker, PDF logo upload, CSV export, app lock (PIN / biometrics), Hindi language | 💡 ideas |
| E (later) | GramConnect cloud: login + sync (Supabase / Firebase), multi-device, shared with the Food app | 💡 ideas |

---

## 6. Build and release (Android APK)

```bash
cd ~/Documents/Dev/ownPractice/bill-generator-app
npx eas-cli@latest login                                     # your free expo.dev account
npx eas-cli@latest build -p android --profile preview        # APK (eas.json → preview.android.buildType = apk)
```
- **First build:** accept "create EAS project" and "generate a new Android keystore". EAS stores the keystore, so keep using the same account.
- **Waiting:** about 10–30 minutes on the free queue. The build page then gives a **download link** for the `.apk`.
- **Sharing:** send the `.apk` on WhatsApp **as a Document**, or just send the build link.
- **Installing:** the client taps it, allows **"Install unknown apps"**, then taps Install. A Play Protect warning is normal for apps outside the Play Store.
- **New versions:** bump `version` (for example `1.0.1`) and `android.versionCode` (2, 3, …) in `app.json`, then build again.
- **Play Store later:** the `production` profile builds an AAB. Upload it with `eas submit -p android`.

---

## 7. Test checklist before sending to the client

- [ ] Install the APK on a phone where Expo Go isn't installed
- [ ] Allow notifications, then Reminders → **Send test**: the notification arrives in about 5 s, and tapping it opens the bill
- [ ] Create a bill, share the PDF to WhatsApp, and check the layout on the phone
- [ ] Record a part payment, then the full payment: status goes Partial → Received
- [ ] Apply an advance: the advance amount drops and the bill balance drops
- [ ] Close the app fully and reopen it: all data is still there
- [ ] Settings → Export backup → Delete all → Restore: the data comes back
- [ ] Settings → Reset to demo data before the client demo
