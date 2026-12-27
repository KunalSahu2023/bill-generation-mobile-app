const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.resolve(__dirname, '../dist-web-preview');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
let server;
let window;

function openWindow(url) {
  window = new BrowserWindow({ width: 1280, height: 850, minWidth: 720, minHeight: 540, title: 'GramConnect Bills' });
  window.loadURL(url);
}

app.whenReady().then(() => {
  server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(400).end(); return; }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (path.extname(pathname)) { res.writeHead(404).end(); return; }
      file = path.join(root, 'index.html');
    }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  server.listen(4175, '127.0.0.1', () => openWindow('http://127.0.0.1:4175'));
  server.on('error', error => { console.error(error); app.quit(); });
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => server?.close());
