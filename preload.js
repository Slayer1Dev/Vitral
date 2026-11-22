const { contextBridge, ipcRenderer } = require('electron');

const versionArg = process.argv.find((a) => a.startsWith('--vitral-version='));
const version = versionArg ? versionArg.slice('--vitral-version='.length) : '1.2.0';

function subscribe(channel, fn) {
  if (typeof fn !== 'function') return () => {};
  const handler = (_e, payload) => fn(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('vitralHost', {
  version,
  toggleFullscreen: () => ipcRenderer.send('vitral:toggle-fullscreen'),
  toggleMaximize: () => ipcRenderer.send('vitral:toggle-maximize'),
  isMaximized: () => ipcRenderer.invoke('vitral:is-maximized'),
  minimize: () => ipcRenderer.send('vitral:minimize'),
  close: () => ipcRenderer.send('vitral:close'),
  retry: () => ipcRenderer.send('vitral:retry'),
  login: () => ipcRenderer.send('vitral:login'),
  isFullscreen: () => ipcRenderer.invoke('vitral:is-fullscreen'),
  onFullscreen: (fn) => subscribe('vitral:fullscreen', fn),
  setPlaybackState: (st) => {
    ipcRenderer.send('vitral:playback-state', {
      playing: !!st?.playing,
      title: String(st?.title || '').slice(0, 120),
      artist: String(st?.artist || '').slice(0, 120),
    });
  },
  onMediaCommand: (fn) => subscribe('vitral:media-command', fn),
});
