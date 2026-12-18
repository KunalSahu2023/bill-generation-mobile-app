# GramConnect Bills on Desktop: Installable Web App (PWA)

_4 Dec 2026 · Expo SDK 58 · project: `~/Documents/Dev/ownPractice/bill-generator-app`_

The app's **web version** can be **installed like a desktop program** from Chrome or Edge (on Safari: "Add to Dock"). It gets its own icon, window and taskbar/Dock entry. No app store or installer file is needed; it's shared as **a link**.

---

## Part A: Demo version on desktop (✅ set up and working)

### What was added
| Item | File | What it does |
|---|---|---|
| Desktop frame | `src/app/_layout.tsx` | In a desktop browser the app sits in a centred, phone-width column (max 480 px) instead of stretching across the monitor. Phones are unchanged |
| PWA builder | `scripts/make-pwa.mjs` | After `expo export`: writes `manifest.webmanifest`, the icons, `sw.js` (offline cache of all 65 files), install meta tags in `index.html`, and `_redirects` / `vercel.json` / `404.html` for hosting |
| Icons | `assets/pwa/demo/`, `assets/pwa/production/` | 192/512, maskable, Apple touch icon, favicon (demo icon has the orange DEMO band) |
| Commands | `package.json` | `npm run web:demo` builds it; `npm run web:demo:serve` runs it locally |

Verified in the browser: manifest linked, `display: standalone`, 3 icons, service worker active, 66 files cached, title "GramConnect Bills (Demo)", desktop frame shows the sample "Demo Traders" data. A new build automatically replaces the old cache.
> Offline opening could not be confirmed inside the developer preview tool (it skips service workers on reload). Test it in real Chrome as shown in step A4.

### A1. Build it (after any code change)
```bash
cd ~/Documents/Dev/ownPractice/bill-generator-app && npm run web:demo
```
The output is the `dist-demo/` folder (about 6 MB). It's git-ignored, so rebuild whenever you need it.

### A2. Show it on your own laptop (client meeting)
```bash
cd ~/Documents/Dev/ownPractice/bill-generator-app && npm run web:demo:serve
```
Open **http://localhost:4173** in **Chrome or Edge** → click the **Install** icon (⊕ / monitor-with-arrow) at the right end of the address bar → **Install**. "GramConnect Bills (Demo)" now opens in its own window and appears in Start menu / Launchpad.

### A3. Share it with a client (a link they can open and install)
Installing needs **HTTPS**, so put `dist-demo` on a free static host:

| Host | Steps | Result |
|---|---|---|
| **Netlify Drop** (easiest) | 1. Go to **app.netlify.com/drop** (free account) 2. Drag the **`dist-demo` folder** onto the page 3. Optional: Site settings → change name to e.g. `gramconnect-bills-demo` | `https://gramconnect-bills-demo.netlify.app` |
| Vercel | `cd dist-demo && npx vercel deploy --prod` (log in when asked) | `https://….vercel.app` |
| GitHub Pages | Push the contents of `dist-demo` to a repo → Settings → Pages | `https://<user>.github.io/<repo>` (needs a custom domain or base path for root URLs) |

Then **send the link on WhatsApp/email**, for example:
> *Try the GramConnect Bills demo on your computer: https://gramconnect-bills-demo.netlify.app. Open it in Chrome or Edge and click "Install" in the address bar to add it like an app. It's a preview with sample data; nothing you change is saved.*

To update what clients see, rebuild (`npm run web:demo`) and drag the new `dist-demo` onto the same Netlify site (Deploys → drag and drop). Installed copies update the next time they're opened online.

### A4. What the client sees and needs
| Browser / OS | Install? | How |
|---|---|---|
| Chrome / Edge on **Windows 10/11** | ✅ | Install icon in the address bar, or ⋮ → Cast, save and share → Install |
| Chrome / Edge on **macOS** | ✅ | Same; it appears in Launchpad / Dock |
| **Safari** on macOS 14 (Sonoma) or later | ✅ | File → **Add to Dock** |
| Chrome on **Linux / ChromeOS** | ✅ | Install icon |
| **Firefox** desktop | ⚠️ | Runs in a tab; Firefox has no install button |
| Android Chrome / iPhone Safari | ✅ | "Add to Home screen" (bonus: the same link works on phones) |

**Offline check (Chrome):** open the site → F12 → **Application → Service workers** → tick **Offline** → reload. The demo should still open.

**Can't share it as a zip?** Opening `index.html` directly (`file://`) doesn't work: the browser blocks service workers and app routing there. Use a link, or run it on your laptop as in A2.

---

## Part B: Production app on desktop (guide only, not built yet)

### Idea
The same codebase, exported with `APP_VARIANT=production`, hosted on your own domain (e.g. `app.gramconnect.in`). The client installs it from Chrome/Edge. Data stays **in that browser on that computer**; it is **not synced with the phone app** unless a server is added later.

### Steps and effort
| # | Task | What it involves | Time |
|---|---|---|---|
| 1 | PWA basics | Reuse `scripts/make-pwa.mjs` with `production` (already written) + a `web:prod` script | 0.5 h |
| 2 | Desktop layout | Today: centred phone column (done). Better: wide layout above about 900 px with a **left sidebar** instead of bottom tabs, and **list + detail side by side** for bills, contacts and notes | 8–12 h |
| 3 | Safer browser storage | Move from localStorage (about 5 MB limit, can be cleared) to **IndexedDB**; ask the browser for **persistent storage** (`navigator.storage.persist()`); show a "Back up regularly" banner | 4–6 h |
| 4 | Desktop conveniences | Backup restore with **file picker** (`<input type=file>`) instead of pasting text; printing bills; keyboard shortcuts (N = new bill, / = search); mouse-hover states | 4–6 h |
| 5 | Security on web | Password hash stays in browser storage (no Keychain). Add auto-lock on tab hide/idle; no biometrics on web; optional data encryption (AES via WebCrypto) | 3–5 h |
| 6 | Testing | Chrome/Edge/Safari/Firefox on Windows and Mac; install, offline, update, backup/restore, large data | 4–6 h |
| 7 | Hosting and release | Domain + HTTPS (Netlify/Vercel), versioning, update notice ("New version available, reload") | 2–3 h |
| | **Total** | Minimal (centred layout + install + IndexedDB + backup file picker) | **about 1.5–2 days (12–16 h)** |
| | | Full desktop experience (sidebar, split views, shortcuts, encryption, testing) | **about 4–5 days (30–40 h)** |

### Limits of the web/desktop version (tell the client)
- **No notifications/reminders** on web, only the reminders list. A desktop installer (Electron, about 1–2 extra days) can add them.
- **Data separate from the phone app**; move it with backup → restore. Real sync needs a server and accounts (roadmap Option B+).
- **Clearing browser data deletes app data**, so backups matter even more than on the phone.
- **Login without Keychain/biometrics:** less secure than the phone app. Encrypting the data is recommended for production web.

### Alternative: Electron installer (`.exe` / `.dmg`)
Wrap the same web build in Electron. You get a real installer, notifications, data saved to a file in Documents, and auto-update. Effort **about 1–2 days** on top of Part B, plus code signing (Windows certificate / Apple Developer ID) to avoid "unknown developer" warnings.
