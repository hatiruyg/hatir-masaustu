// Hatır — masaüstü programı (Windows / Mac). Tüm meslek paketleri tek programda.
const { app, BrowserWindow, shell, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// Bu bilgisayara özel, kalıcı cihaz kimliği (lisans cihaz sınırı için)
function deviceId() {
  const file = path.join(app.getPath('userData'), 'device.json');
  try {
    const id = JSON.parse(fs.readFileSync(file, 'utf8')).id;
    if (id) return id;
  } catch (e) { /* ilk açılış */ }
  const id = 'HTR-' + crypto.randomUUID();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ id, created: new Date().toISOString() }));
  return id;
}

// Otomatik yedek klasörü: Belgeler/Hatır Yedekleri
const backupDir = () => path.join(app.getPath('documents'), 'Hatır Yedekleri');
const KEEP = 30; // en son 30 günlük yedek saklanır

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null, waWin = null;
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 900, minHeight: 600,
    title: 'Hatır',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#f3f6f5',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: false,
      additionalArguments: ['--hv-device=' + deviceId(), '--hv-name=' + os.hostname(), '--hv-platform=' + process.platform, '--hv-version=' + app.getVersion()]
    }
  });
  Menu.setApplicationMenu(process.platform === 'darwin'
    ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    : null);
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
}

// WhatsApp: program içi WhatsApp Web penceresi (oturum kalıcı), her mesaj aynı pencerede açılır
function openWhatsApp(phone, text) {
  const url = 'https://web.whatsapp.com/send?phone=' + encodeURIComponent(phone) + '&text=' + encodeURIComponent(text);
  if (!waWin || waWin.isDestroyed()) {
    waWin = new BrowserWindow({
      width: 1100, height: 820, title: 'WhatsApp — Hatır',
      icon: path.join(__dirname, '..', 'build', 'icon.png'),
      webPreferences: { partition: 'persist:whatsapp', contextIsolation: true, nodeIntegration: false }
    });
    waWin.setMenuBarVisibility(false);
    waWin.webContents.setUserAgent(CHROME_UA);
    waWin.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  }
  waWin.loadURL(url, { userAgent: CHROME_UA });
  if (waWin.isMinimized()) waWin.restore();
  waWin.show(); waWin.focus();
  return true;
}

ipcMain.handle('hv:whatsapp', (_e, { phone, text, mode }) => {
  if (mode === 'external') { shell.openExternal('https://wa.me/' + phone + '?text=' + encodeURIComponent(text)); return true; }
  if (mode === 'app') { shell.openExternal('whatsapp://send?phone=' + phone + '&text=' + encodeURIComponent(text)); return true; }
  return openWhatsApp(phone, text);
});

// Günlük otomatik yedek (aynı gün tekrar çağrılırsa üzerine yazar)
ipcMain.handle('hv:autoBackup', (_e, json) => {
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const file = path.join(dir, `hatir-yedek-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`);
  fs.writeFileSync(file, json);
  const all = fs.readdirSync(dir).filter(f => /^hatir-yedek-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  all.slice(0, Math.max(0, all.length - KEEP)).forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch (e) {} });
  return { file, dir };
});
ipcMain.handle('hv:openExternal', (_e, url) => { if (/^https?:/i.test(url)) shell.openExternal(url); return true; });

// Eski Hatır Vet / Hatır Sigorta programlarının otomatik yedeklerini bul (ilk açılışta taşımak için)
ipcMain.handle('hv:legacy', () => {
  const docs = app.getPath('documents'); const out = [];
  let dirs = [];
  try { dirs = fs.readdirSync(docs).filter(d => /^Hat[ıi]r .+ Yedekleri$/i.test(d) && d !== 'Hatır Yedekleri'); } catch (e) { return out; }
  dirs.forEach(d => {
    try {
      const full = path.join(docs, d);
      const files = fs.readdirSync(full).filter(f => /\.json$/i.test(f)).map(f => ({ f, t: fs.statSync(path.join(full, f)).mtimeMs })).sort((a, b) => b.t - a.t);
      if (files.length) out.push({ folder: d, file: files[0].f, at: files[0].t, json: fs.readFileSync(path.join(full, files[0].f), 'utf8') });
    } catch (e) { }
  });
  return out;
});
ipcMain.handle('hv:openBackupDir', () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); return true; });

// Elle yedek / Excel: kaydetme penceresi
ipcMain.handle('hv:saveFile', async (_e, { name, content }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name) });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, content);
  return r.filePath;
});

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
