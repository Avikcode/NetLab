const { app, BrowserWindow, Menu, shell, dialog, ipcMain, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');

/* save folder (settings → "שמירת מעבדות בתיקייה"): only *.netlab files, only inside the folder the user picked */
const safeName = n => { const b = path.basename(String(n)); if (!/\.netlab$/i.test(b) || b !== String(n)) throw new Error('bad name'); return b; };
ipcMain.handle('nl-pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'תיקייה לשמירת מעבדות', properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0];
});
ipcMain.handle('nl-write', async (e, dir, name, text) => { await fs.promises.writeFile(path.join(dir, safeName(name)), String(text), 'utf8'); return true; });
ipcMain.handle('nl-read', async (e, dir, name) => fs.promises.readFile(path.join(dir, safeName(name)), 'utf8'));
ipcMain.handle('nl-list', async (e, dir) => {
  try {
    const names = (await fs.promises.readdir(dir)).filter(n => /\.netlab$/i.test(n));
    return Promise.all(names.map(async n => ({ name: n, mtime: (await fs.promises.stat(path.join(dir, n))).mtimeMs })));
  } catch (err) { return null; }
});
ipcMain.handle('nl-remove', async (e, dir, name) => { try { await fs.promises.unlink(path.join(dir, safeName(name))); } catch (err) {} return true; });
/* the page asks for the clipboard only to spot a copied lab link; nothing else is ever returned */
ipcMain.handle('nl-clip', async () => { let t = clipboard.readText('clipboard'); if (t && typeof t.then === 'function') t = await t; t = String(t || '').trim(); return /^(netlab:\/\/lab\?|https:\/\/avikcode\.github\.io\/NetLab\/#)/i.test(t) && t.length < 500000 ? t : null; });
ipcMain.handle('nl-reveal', async (e, dir) => { shell.openPath(dir); return true; });

/* netlab://lab?... links open a shared lab in the app */
const PROTO = 'netlab';
let win = null, pending = null;
const linkIn = argv => (argv || []).find(a => typeof a === 'string' && (a.startsWith(PROTO + '://') || /\.netlab$/i.test(a)));
/* a .netlab file (double-click in Finder / Explorer) is read here and handed to the page like a link */
async function asText(x) {
  if (!x || x.startsWith(PROTO + '://')) return x;
  try { return await fs.promises.readFile(x, 'utf8'); } catch (e) { return null; }
}
async function openLink(x) {
  const url = await asText(x);
  if (!url) return;
  if (!win || win.webContents.isLoading()) { pending = url; return; }
  if (win.isMinimized()) win.restore();
  win.focus();
  win.webContents.executeJavaScript('window.netlabOpenLink && netlabOpenLink(' + JSON.stringify(url) + ')').catch(() => {});
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  // Windows/Linux: a click on a link starts a second copy with the link as an argument
  app.on('second-instance', (e, argv) => openLink(linkIn(argv)));
  // Mac: the system sends the link to the running app
  app.on('open-url', (e, url) => { e.preventDefault(); openLink(url); });
  app.on('open-file', (e, file) => { e.preventDefault(); if (/\.netlab$/i.test(file)) openLink(file); });
  pending = linkIn(process.argv);
  if (process.defaultApp) app.setAsDefaultProtocolClient(PROTO, process.execPath, [path.resolve(process.argv[1] || '')]);
  else app.setAsDefaultProtocolClient(PROTO);
  /* Windows: .netlab files open with NetLab (per user, no admin needed). Mac does it from Info.plist. */
  if (process.platform === 'win32' && app.isPackaged) {
    const { execFile } = require('child_process'), exe = process.execPath, K = 'HKCU\\Software\\Classes\\';
    [[K + '.netlab', 'NetLab.Lab'], [K + 'NetLab.Lab', 'מעבדת NetLab'], [K + 'NetLab.Lab\\DefaultIcon', '"' + exe + '",0'], [K + 'NetLab.Lab\\shell\\open\\command', '"' + exe + '" "%1"']]
      .forEach(([key, val]) => execFile('reg', ['add', key, '/ve', '/d', val, '/f'], () => {}));
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 840, minWidth: 760, minHeight: 520,
    title: 'NetLab',
    backgroundColor: '#11161f',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  win.loadFile(path.join(__dirname, 'NetLab.html'));
  win.webContents.on('did-finish-load', () => { if (pending) { const u = pending; pending = null; setTimeout(() => openLink(u), 300); } });
  // external links open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith(PROTO + '://')) openLink(url); else shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file://')) return;
    e.preventDefault();
    if (url.startsWith(PROTO + '://')) openLink(url); else shell.openExternal(url);
  });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  const template = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu' },
    { label: 'תצוגה', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    { role: 'windowMenu' }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
/* closing the window quits NetLab on every system (on a Mac too), so the next open always runs the newest version */
app.on('window-all-closed', () => app.quit());
/* NetLab was updated while it is open (its app.asar changed): the page shows a "restart" bar */
const ofs = require('original-fs'), asarPath = path.join(process.resourcesPath || '', 'app.asar');
let asarStamp = null;
try { asarStamp = ofs.statSync(asarPath).mtimeMs; } catch (e) {}
setInterval(() => {
  try {
    const m = ofs.statSync(asarPath).mtimeMs;
    if (asarStamp && m !== asarStamp && win) { asarStamp = m; win.webContents.executeJavaScript('window.netlabUpdated && netlabUpdated()').catch(() => {}); }
  } catch (e) {}
}, 15000);
ipcMain.handle('nl-relaunch', () => { app.relaunch(); app.exit(0); });
