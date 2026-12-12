const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');
autoUpdater.autoDownload = false;
autoUpdater.on('error', () => {});
autoUpdater.on('download-progress', (p) => win && win.webContents.send('progress', Math.round(p.percent)));
ipcMain.handle('version', () => app.getVersion());
ipcMain.handle('check', async () => {
  if (process.platform !== 'win32') return { ok: false, msg: 'Mac sürümünde güncelleme elle kurulur.' };
  try {
    const r = await autoUpdater.checkForUpdates();
    if (r && r.isUpdateAvailable) return { ok: true, msg: 'Yeni sürüm var: ' + r.updateInfo.version };
    return { ok: false, msg: 'Uygulamanız güncel.' };
  } catch (e) { return { ok: false, msg: 'Denetlenemedi. İnternet bağlantısını kontrol edin.' }; }
});
ipcMain.handle('install', async () => {
  try { await autoUpdater.downloadUpdate(); autoUpdater.quitAndInstall(); }
  catch (e) { return 'İndirilemedi. Lütfen tekrar deneyin.'; }
});
let win;
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, autoHideMenuBar: true, title: 'ecela', webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile('index.html');
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.restore(); win.focus(); } });
  app.whenReady().then(open);
  app.on('window-all-closed', () => app.quit());
}
