const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

/* netlab://lab?... links open a shared lab in the app */
const PROTO = 'netlab';
let win = null, pending = null;
const linkIn = argv => (argv || []).find(a => typeof a === 'string' && a.startsWith(PROTO + '://'));
function openLink(url) {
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
  pending = linkIn(process.argv);
  if (process.defaultApp) app.setAsDefaultProtocolClient(PROTO, process.execPath, [path.resolve(process.argv[1] || '')]);
  else app.setAsDefaultProtocolClient(PROTO);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 840, minWidth: 760, minHeight: 520,
    title: 'NetLab',
    backgroundColor: '#11161f',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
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
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
