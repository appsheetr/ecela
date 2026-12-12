const { app, BrowserWindow } = require('electron');
let win;
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, autoHideMenuBar: true, title: 'ecela' });
  win.loadFile('index.html');
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { win.restore(); win.focus(); } });
  app.whenReady().then(open);
  app.on('window-all-closed', () => app.quit());
}
