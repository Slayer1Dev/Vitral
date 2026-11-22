const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vitralHost', {
  toggleFullscreen: () => ipcRenderer.send('vitral:toggle-fullscreen'),
  minimize: () => ipcRenderer.send('vitral:minimize'),
  close: () => ipcRenderer.send('vitral:close'),
  login: () => ipcRenderer.send('vitral:login'),
  isFullscreen: () => ipcRenderer.invoke('vitral:is-fullscreen'),
  onFullscreen: (fn) => ipcRenderer.on('vitral:fullscreen', (_e, v) => fn(v)),
});
