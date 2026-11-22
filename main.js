// Vitral — pele "liquid glass" por cima do YouTube Music.
// A janela carrega music.youtube.com (com a sessão do usuário) e injeta a interface.
const { app, BrowserWindow, session, ipcMain, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const DEV = process.argv.includes('--dev');
const HOME = 'https://music.youtube.com/';
const LOGIN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0';
const STATE_FILE = () => path.join(app.getPath('userData'), 'vitral-janela.json');

if (DEV) app.commandLine.appendSwitch('remote-debugging-port', '9333');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) app.exit(0); // já há um Vitral aberto: sai na hora, sem deixar processo preso

let win = null;
let loginWin = null;

const isYtm = (url) => {
  try { return new URL(url).hostname === 'music.youtube.com'; } catch { return false; }
};
const isHttpUrl = (url) => {
  try { const p = new URL(url).protocol; return p === 'https:' || p === 'http:'; } catch { return false; }
};

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')); } catch { return {}; }
}
function visibleBounds(bounds) {
  if (!bounds || !Number.isFinite(bounds.width) || !Number.isFinite(bounds.height)) return {};
  const w = Math.max(900, Math.round(bounds.width)), h = Math.max(560, Math.round(bounds.height));
  if (!Number.isFinite(bounds.x) || !Number.isFinite(bounds.y)) return { width: w, height: h };
  try {
    const onScreen = screen.getAllDisplays().some(({ workArea: a }) =>
      bounds.x + w > a.x + 60 && bounds.x < a.x + a.width - 60 &&
      bounds.y + h > a.y + 60 && bounds.y < a.y + a.height - 60
    );
    return onScreen ? { x: Math.round(bounds.x), y: Math.round(bounds.y), width: w, height: h } : { width: w, height: h };
  } catch {
    return { width: w, height: h };
  }
}
function saveState() {
  if (!win || win.isDestroyed()) return;
  const st = { fullscreen: win.isFullScreen(), maximized: win.isMaximized() };
  if (!st.fullscreen && !st.maximized) st.bounds = win.getBounds();
  else st.bounds = readState().bounds;
  try { fs.writeFileSync(STATE_FILE(), JSON.stringify(st)); } catch {}
}

function fontFace(family, weight, file) {
  const data = fs.readFileSync(path.join(__dirname, 'node_modules', file)).toString('base64');
  return `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:block;` +
    `src:url(data:font/woff2;base64,${data}) format("woff2");}`;
}

let cachedFontsCss = null;
function fontsCss() {
  if (cachedFontsCss) return cachedFontsCss;
  cachedFontsCss = [
    fontFace('Vitral UI', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
    fontFace('Vitral Clock', '100 900', '@fontsource-variable/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-wght-normal.woff2'),
    fontFace('Vitral Edit', '400', '@fontsource/anton/files/anton-latin-400-normal.woff2'),
    fontFace('Vitral Serif', '400', '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'), // já é o desenho itálico
  ].join('\n');
  return cachedFontsCss;
}

function buildCss() {
  return fontsCss() + '\n' + fs.readFileSync(path.join(__dirname, 'skin', 'skin.css'), 'utf8');
}

async function inject(wc) {
  if (!wc || wc.isDestroyed() || !isYtm(wc.getURL())) return;
  try {
    const already = await wc.executeJavaScript('Boolean(window.__vitral)', true).catch(() => false);
    if (already) return;
    await wc.insertCSS(buildCss());
    await wc.executeJavaScript(fs.readFileSync(path.join(__dirname, 'skin', 'skin.js'), 'utf8'), true);
  } catch (e) {
    console.error('[vitral] falha ao injetar:', e);
  }
}

function openLogin(url) {
  if (loginWin && !loginWin.isDestroyed()) { loginWin.loadURL(url); loginWin.focus(); return; }
  loginWin = new BrowserWindow({
    width: 520, height: 760, parent: win, autoHideMenuBar: true, title: 'Entrar — Vitral',
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  // O Google recusa login em janelas embutidas (Electron). Só esta janelinha de login
  // se apresenta como Firefox; o player continua como Chromium comum.
  loginWin.webContents.setUserAgent(LOGIN_UA);
  loginWin.loadURL(url);
  const back = (_e, dest) => {
    if (!isYtm(dest)) return;
    // Voltou do login: fecha a janelinha e recarrega o player já com a conta.
    setImmediate(() => {
      if (loginWin && !loginWin.isDestroyed()) loginWin.close();
      if (win && !win.isDestroyed()) win.loadURL(HOME);
    });
  };
  loginWin.webContents.on('did-navigate', back);
  loginWin.webContents.on('did-redirect-navigation', back);
  loginWin.on('closed', () => { loginWin = null; });
}

function createWindow() {
  const st = readState();
  win = new BrowserWindow({
    width: 1360, height: 820, minWidth: 900, minHeight: 560,
    ...visibleBounds(st.bounds),
    frame: false,
    backgroundColor: '#000000',
    show: true,
    title: 'Vitral',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  if (st.maximized) win.maximize();
  if (st.fullscreen) win.setFullScreen(true);

  const wc = win.webContents;
  wc.on('dom-ready', () => inject(wc));
  // O YouTube Music pede confirmação para sair enquanto toca; aqui fechar e recarregar valem sempre.
  wc.on('will-prevent-unload', (e) => e.preventDefault());

  // Só o YouTube Music fica na janela principal; o resto (login do Google etc.) abre à parte.
  wc.on('will-navigate', (e, url) => {
    if (isYtm(url)) return;
    e.preventDefault();
    if (/^https:\/\/([a-z0-9-]+\.)*(google\.com|youtube\.com)\//.test(url)) openLogin(url);
    else if (isHttpUrl(url)) shell.openExternal(url);
  });
  wc.setWindowOpenHandler(({ url }) => {
    if (isYtm(url)) { wc.loadURL(url); return { action: 'deny' }; }
    if (/^https:\/\/accounts\.google\.com\//.test(url)) openLogin(url);
    else if (isHttpUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !win || win.isDestroyed()) return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (DEV && input.key === 'F12') wc.openDevTools({ mode: 'detach' });
    if (input.key === 'F5') { wc.reload(); e.preventDefault(); }
  });

  const sendFs = () => {
    if (win && !win.isDestroyed() && !wc.isDestroyed()) wc.send('vitral:fullscreen', win.isFullScreen());
  };
  win.on('enter-full-screen', sendFs);
  win.on('leave-full-screen', sendFs);
  win.on('close', saveState);
  win.on('closed', () => { win = null; });

  win.loadURL(HOME);
}

app.whenReady().then(() => {
  // Sem "Electron/x" no user agent: é um Chromium comum para o YouTube.
  const ua = session.defaultSession.getUserAgent()
    .replace(/\s?Electron\/\S+/, '').replace(/\s?vitral\/\S+/i, '');
  session.defaultSession.setUserAgent(ua);
  app.userAgentFallback = ua;

  // Na janela de login, os cabeçalhos "sec-ch-ua" entregariam que é Chromium embutido.
  session.defaultSession.webRequest.onBeforeSendHeaders((details, cb) => {
    const h = details.requestHeaders;
    if (loginWin && !loginWin.isDestroyed() && details.webContentsId === loginWin.webContents.id) {
      for (const k of Object.keys(h)) if (/^sec-ch-ua/i.test(k)) delete h[k];
      h['User-Agent'] = LOGIN_UA;
    }
    cb({ requestHeaders: h });
  });

  session.defaultSession.webRequest.onHeadersReceived((details, cb) => {
    const h = details.responseHeaders || {};
    const del = (name) => { for (const k of Object.keys(h)) if (k.toLowerCase() === name) delete h[k]; };
    if (details.resourceType === 'mainFrame' && isYtm(details.url)) {
      // A pele é injetada na página; a CSP do site barraria as fontes e o HTML dela.
      del('content-security-policy');
      del('content-security-policy-report-only');
    } else if (details.resourceType === 'image' &&
      /^https:\/\/[^/]*(ytimg\.com|googleusercontent\.com|ggpht\.com)\//.test(details.url)) {
      // Permite ler as cores da capa num canvas.
      del('access-control-allow-origin');
      h['Access-Control-Allow-Origin'] = ['*'];
    }
    cb({ responseHeaders: h });
  });

  ipcMain.on('vitral:toggle-fullscreen', () => win && !win.isDestroyed() && win.setFullScreen(!win.isFullScreen()));
  ipcMain.on('vitral:minimize', () => win && !win.isDestroyed() && win.minimize());
  ipcMain.on('vitral:close', () => {
    if (loginWin && !loginWin.isDestroyed()) loginWin.destroy(); // janela de login aberta segurava o fechamento
    if (win && !win.isDestroyed()) win.close();
  });
  ipcMain.on('vitral:login', () => openLogin('https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent(HOME)));
  ipcMain.handle('vitral:is-fullscreen', () => !!(win && !win.isDestroyed() && win.isFullScreen()));

  createWindow();
});

app.on('second-instance', () => {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
});
app.on('window-all-closed', () => app.quit());
