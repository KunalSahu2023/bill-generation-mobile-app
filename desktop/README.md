# Windows desktop app

The desktop app uses Electron to display the production Expo web build in a Windows window.

From the project root, generate the web build first.

```powershell
npx expo export --platform web --output-dir dist-web-preview
node scripts/make-pwa.mjs dist-web-preview production
node scripts/serve-web.mjs dist-web-preview 4173
```

Open http://127.0.0.1:4173 for the web app. The last command stays running until stopped.

To build and run the Windows desktop application, open another terminal.

```powershell
Set-Location desktop
npm install
npm run build
```

The portable executable is written to `desktop/release`. The unpacked application is in `desktop/release/win-unpacked`. The desktop app starts its own local server on port 4175. Its browser storage is separate from the web preview.

For development, `npm start` runs Electron directly. The desktop app uses the web implementation of notifications and PDF printing. Browser notification scheduling is currently unavailable.
