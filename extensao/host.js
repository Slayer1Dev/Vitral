window.vitralHost = {
  browser: true,
  toggleFullscreen() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); },
  minimize() {},
  close() { window.close(); },
  login() { location.href = 'https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent('https://music.youtube.com/'); },
  isFullscreen: async () => !!document.fullscreenElement,
  onFullscreen(fn) { document.addEventListener('fullscreenchange', () => fn(!!document.fullscreenElement)); },
};
