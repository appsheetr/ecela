const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

autoUpdater.autoDownload = false;

autoUpdater.on('error', (err) => {
  console.error('Guncelleme hatasi:', err);
});

autoUpdater.on('download-progress', (p) => {
  if (win && !win.isDestroyed()) {
    win.webContents.send('progress', Math.round(p.percent));
  }
});

autoUpdater.on('update-downloaded', () => {
  autoUpdater.quitAndInstall(false, true);
});

ipcMain.handle('version', () => app.getVersion());

ipcMain.handle('check', async () => {
  if (process.platform !== 'win32') {
    return { ok: false, msg: 'Mac sürümünde güncelleme elle kurulur.' };
  }
  try {
    const r = await autoUpdater.checkForUpdates();
    if (r && r.isUpdateAvailable) {
      return { ok: true, msg: 'Yeni sürüm var: ' + r.updateInfo.version };
    }
    return { ok: false, msg: 'Uygulamanız güncel.' };
  } catch (e) {
    return { ok: false, msg: 'Denetlenemedi (' + (e && e.message ? e.message : 'Bağlantı hatası') + ').' };
  }
});

ipcMain.handle('install', async () => {
  try {
    await autoUpdater.downloadUpdate();
    return '';
  } catch (e) {
    return 'İndirilemedi. Lütfen tekrar deneyin.';
  }
});

let win;

function open() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    title: 'ecela',
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  win.loadFile('index.html');
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      win.restore();
      win.focus();
    }
  });
  app.whenReady().then(open);
  app.on('window-all-closed', () => app.quit());
}