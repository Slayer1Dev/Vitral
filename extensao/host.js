window.vitralHost = {
  browser: true,
  version: '2.1.0',
  toggleFullscreen() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); },
  minimize() {},
  close() { window.close(); },
  login() { location.href = 'https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent('https://music.youtube.com/'); },
  isFullscreen: async () => !!document.fullscreenElement,
  onFullscreen(fn) {
    if (typeof fn !== 'function') return () => {};
    const handler = () => fn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  },
};
