const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ecela', {
  version: () => ipcRenderer.invoke('version'),
  check: () => ipcRenderer.invoke('check'),
  install: () => ipcRenderer.invoke('install'),
  onProgress: (fn) => ipcRenderer.on('progress', (e, p) => fn(p))
});
