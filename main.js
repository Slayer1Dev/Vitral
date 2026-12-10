// Vitral — pele "liquid glass" por cima do YouTube Music.
// A janela carrega music.youtube.com (com a sessão do usuário) e injeta a interface.
const { app, BrowserWindow, session, ipcMain, shell, screen, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const pkg = require('./package.json');
const {
  APP_USER_MODEL_ID,
  HOME,
  isYtm,
  isHttpUrl,
  isAllowedLoginHost,
  isAllowedLoginFlowUrl,
  isAllowedMediaImageHost,
  isAllowedPermission,
  isOfflineUrl,
  isAuthorizedWindowIpc,
  isAuthorizedYtmIpc,
  visibleBounds,
} = require('./lib/main-helpers');
const { ARQUIVO_RESULTADO, lerPedidoTocar, tocarNaPagina } = require('./lib/tocar');

const DEV = process.argv.includes('--dev');
const debugPortArg = process.argv.find((a) => a.startsWith('--debug-port='));
const DEBUG_PORT = debugPortArg ? debugPortArg.slice('--debug-port='.length) : '9333';
const LOGIN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0';
const STATE_FILE = () => path.join(app.getPath('userData'), 'vitral-janela.json');
const OFFLINE_PATH = path.join(__dirname, 'offline.html');
const OFFLINE_URL = pathToFileURL(OFFLINE_PATH).href;

if (process.platform === 'win32') app.setAppUserModelId(APP_USER_MODEL_ID);
if (DEV && DEBUG_PORT && DEBUG_PORT !== '0') app.commandLine.appendSwitch('remote-debugging-port', DEBUG_PORT);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// `--tocar=<consulta>` (Nexus): se já há um Vitral aberto, o pedido vai para ele pelo additionalData.
let tocarPendente = lerPedidoTocar(process.argv);
if (!app.requestSingleInstanceLock(tocarPendente !== null ? { tocar: tocarPendente } : undefined)) app.exit(0); // já há um Vitral aberto: sai na hora, sem deixar processo preso

let win = null;
let loginWin = null;
let tray = null;
let saveTimer = 0;
let playbackState = { playing: false, title: '', artist: '' };
const thumbarCache = {};

function assetPath(...parts) {
  const unpacked = path.join(__dirname.replace(/app\.asar$/i, 'app.asar.unpacked'), ...parts);
  if (fs.existsSync(unpacked)) return unpacked;
  return path.join(__dirname, ...parts);
}

function loadNativeAsset(file) {
  try {
    return nativeImage.createFromBuffer(fs.readFileSync(assetPath('build', file)));
  } catch {
    return nativeImage.createEmpty();
  }
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')); } catch { return {}; }
}

function saveState() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (!win || win.isDestroyed()) return;
  const st = { fullscreen: win.isFullScreen(), maximized: win.isMaximized() };
  if (!st.fullscreen && !st.maximized) st.bounds = win.getBounds();
  else st.bounds = readState().bounds;
  try { fs.writeFileSync(STATE_FILE(), JSON.stringify(st)); } catch {}
}

function scheduleSaveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 500);
}

function fontFace(family, weight, file) {
  const data = fs.readFileSync(path.join(__dirname, 'node_modules', file)).toString('base64');
  return `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:block;` +
    `src:url(data:font/woff2;base64,${data}) format("woff2");}`;
}

let cachedFontsCss = null;
let cachedSkinCss = null;
let cachedSkinJs = null;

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
  if (!DEV && cachedSkinCss) return cachedSkinCss;
  const css = fontsCss() + '\n' + fs.readFileSync(path.join(__dirname, 'skin', 'skin.css'), 'utf8');
  if (!DEV) cachedSkinCss = css;
  return css;
}

function readSkinJs() {
  if (!DEV && cachedSkinJs) return cachedSkinJs;
  const js = fs.readFileSync(path.join(__dirname, 'skin', 'skin.js'), 'utf8');
  if (!DEV) cachedSkinJs = js;
  return js;
}

async function inject(wc) {
  if (!wc || wc.isDestroyed() || !isYtm(wc.getURL())) return;
  try {
    const already = await wc.executeJavaScript('Boolean(window.__vitral)', true).catch(() => false);
    if (already) return;
    await wc.insertCSS(buildCss());
    await wc.executeJavaScript(readSkinJs(), true);
  } catch (e) {
    console.error('[vitral] falha ao injetar:', e);
  }
}

function sendMediaCommand(cmd) {
  if (!win || win.isDestroyed()) return;
  const wc = win.webContents;
  if (!wc.isDestroyed() && isYtm(wc.getURL())) wc.send('vitral:media-command', cmd);
}

function thumbarIcon(name) {
  if (!thumbarCache[name]) thumbarCache[name] = loadNativeAsset(name);
  return thumbarCache[name];
}

function updateThumbar() {
  if (process.platform !== 'win32' || !win || win.isDestroyed() || !win.isVisible()) return;
  try {
    const playing = !!playbackState.playing;
    win.setThumbarButtons([
      {
        tooltip: 'Anterior',
        icon: thumbarIcon('thumbar-prev.png'),
        click: () => sendMediaCommand('prev'),
      },
      {
        tooltip: playing ? 'Pausar' : 'Tocar',
        icon: thumbarIcon(playing ? 'thumbar-pause.png' : 'thumbar-play.png'),
        click: () => sendMediaCommand('playpause'),
      },
      {
        tooltip: 'Próxima',
        icon: thumbarIcon('thumbar-next.png'),
        click: () => sendMediaCommand('next'),
      },
    ]);
  } catch {}
}

function refreshTray() {
  if (!tray || tray.isDestroyed()) return;
  const visible = !!(win && !win.isDestroyed() && win.isVisible());
  const playing = !!playbackState.playing;
  const nowLabel = playbackState.title
    ? (playbackState.artist ? `${playbackState.title} — ${playbackState.artist}` : playbackState.title)
    : 'Vitral';
  tray.setToolTip(nowLabel.slice(0, 120));
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: visible ? 'Ocultar janela' : 'Mostrar Vitral',
      click: () => {
        if (!win || win.isDestroyed()) return;
        if (win.isVisible()) win.hide();
        else {
          if (win.isMinimized()) win.restore();
          win.show();
          win.focus();
          updateThumbar();
        }
        refreshTray();
      },
    },
    { type: 'separator' },
    { label: playing ? 'Pausar' : 'Tocar', click: () => sendMediaCommand('playpause') },
    { label: 'Próxima', click: () => sendMediaCommand('next') },
    { label: 'Anterior', click: () => sendMediaCommand('prev') },
    { type: 'separator' },
    {
      label: 'Sair',
      click: () => {
        if (loginWin && !loginWin.isDestroyed()) loginWin.destroy();
        if (win && !win.isDestroyed()) win.close();
        else app.quit();
      },
    },
  ]));
}

function setupTray() {
  if (tray) return;
  try {
    const icon = assetPath('build', 'icon.ico');
    tray = new Tray(fs.existsSync(icon) ? icon : loadNativeAsset('icon.png'));
    tray.on('click', () => {
      if (!win || win.isDestroyed()) return;
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
      updateThumbar();
      refreshTray();
    });
    refreshTray();
  } catch (e) {
    console.warn('[vitral] bandeja indisponível:', e);
  }
}

function gravarResultadoTocar(consulta, resultado) {
  try {
    fs.writeFileSync(path.join(app.getPath('userData'), ARQUIVO_RESULTADO),
      JSON.stringify({ em: Date.now(), consulta, ...resultado }));
  } catch { /* só diagnóstico */ }
}

function executarTocar(consulta) {
  const wc = win && !win.isDestroyed() ? win.webContents : null;
  // isLoading() fica verdadeiro enquanto os iframes do YTM carregam; a função espera o player sozinha.
  if (!wc || !isYtm(wc.getURL())) { tocarPendente = consulta; return; }
  tocarPendente = null;
  wc.executeJavaScript(`(${tocarNaPagina.toString()})(${JSON.stringify(consulta)})`, true)
    .then((r) => gravarResultadoTocar(consulta, r && typeof r === 'object' ? r : { ok: false, motivo: 'sem_resposta' }))
    .catch((e) => gravarResultadoTocar(consulta, { ok: false, motivo: String(e?.message || e).slice(0, 200) }));
}

function loadOfflinePage(reason, code) {
  if (!win || win.isDestroyed()) return;
  const u = new URL(OFFLINE_URL);
  if (reason) u.searchParams.set('reason', reason);
  if (code != null) u.searchParams.set('code', String(code));
  win.loadURL(u.href);
}

function openLogin(url) {
  if (!isAllowedLoginFlowUrl(url)) return;
  if (loginWin && !loginWin.isDestroyed()) { loginWin.loadURL(url); loginWin.focus(); return; }
  loginWin = new BrowserWindow({
    width: 520, height: 760, parent: win, autoHideMenuBar: true, title: 'Entrar — Vitral',
    icon: assetPath('build', 'icon.ico'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // O Google recusa login em janelas embutidas (Electron). Só esta janelinha de login
  // se apresenta como Firefox; o player continua como Chromium comum.
  loginWin.webContents.setUserAgent(LOGIN_UA);
  const back = (_e, dest) => {
    if (!isYtm(dest)) return;
    // Voltou do login: fecha a janelinha e recarrega o player já com a conta.
    setImmediate(() => {
      if (loginWin && !loginWin.isDestroyed()) loginWin.close();
      if (win && !win.isDestroyed()) win.loadURL(HOME);
    });
  };
  loginWin.webContents.on('will-navigate', (e, dest) => {
    if (isAllowedLoginFlowUrl(dest)) return;
    e.preventDefault();
    if (isHttpUrl(dest)) shell.openExternal(dest);
  });
  loginWin.webContents.setWindowOpenHandler(({ url: dest }) => {
    if (isAllowedLoginFlowUrl(dest)) loginWin.loadURL(dest);
    else if (isHttpUrl(dest)) shell.openExternal(dest);
    return { action: 'deny' };
  });
  loginWin.webContents.on('did-navigate', back);
  loginWin.webContents.on('did-redirect-navigation', back);
  loginWin.on('closed', () => { loginWin = null; });
  loginWin.loadURL(url);
}

function createWindow() {
  const st = readState();
  const displays = (() => { try { return screen.getAllDisplays(); } catch { return []; } })();
  win = new BrowserWindow({
    width: 1360, height: 820, minWidth: 900, minHeight: 560,
    ...visibleBounds(st.bounds, displays),
    frame: false,
    backgroundColor: '#000000',
    show: false,
    icon: assetPath('build', 'icon.ico'),
    title: 'Vitral',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      additionalArguments: ['--vitral-version=' + pkg.version],
    },
  });

  let revealed = false;
  const reveal = () => {
    if (revealed || !win || win.isDestroyed()) return;
    revealed = true;
    if (st.maximized) win.maximize();
    win.show();
    if (st.fullscreen) win.setFullScreen(true);
    updateThumbar();
    refreshTray();
  };
  win.once('ready-to-show', reveal);
  setTimeout(reveal, 1500);

  const wc = win.webContents;
  wc.on('dom-ready', () => inject(wc));
  wc.on('did-finish-load', () => { if (tocarPendente !== null && isYtm(wc.getURL())) executarTocar(tocarPendente); });
  // O YouTube Music pede confirmação para sair enquanto toca; aqui fechar e recarregar valem sempre.
  wc.on('will-prevent-unload', (e) => e.preventDefault());

  wc.on('did-fail-load', (_e, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3 || isOfflineUrl(validatedURL, OFFLINE_URL)) return;
    loadOfflinePage(
      `Não foi possível carregar o YouTube Music (${errorDescription || 'sem conexão'}).`,
      errorCode
    );
  });

  wc.on('render-process-gone', (_e, details) => {
    if (details?.reason === 'clean-exit') return;
    loadOfflinePage('A página do player foi encerrada inesperadamente. Clique abaixo para restaurar.', details?.reason || 'crashed');
  });

  // Só o YouTube Music e a tela offline local ficam na janela principal; o resto abre à parte.
  wc.on('will-navigate', (e, url) => {
    if (isYtm(url) || isOfflineUrl(url, OFFLINE_URL)) return;
    e.preventDefault();
    if (isAllowedLoginHost(url)) openLogin(url);
    else if (isHttpUrl(url)) shell.openExternal(url);
  });
  wc.setWindowOpenHandler(({ url }) => {
    if (isYtm(url)) { wc.loadURL(url); return { action: 'deny' }; }
    if (isAllowedLoginHost(url)) openLogin(url);
    else if (isHttpUrl(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !win || win.isDestroyed()) return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (DEV && input.key === 'F12') wc.openDevTools({ mode: 'detach' });
    if (input.key === 'F5') {
      if (isOfflineUrl(wc.getURL(), OFFLINE_URL)) win.loadURL(HOME);
      else wc.reload();
      e.preventDefault();
    }
  });

  const sendFs = () => {
    if (win && !win.isDestroyed() && !wc.isDestroyed()) wc.send('vitral:fullscreen', win.isFullScreen());
  };
  win.on('enter-full-screen', sendFs);
  win.on('leave-full-screen', sendFs);
  win.on('show', () => { updateThumbar(); refreshTray(); });
  win.on('hide', refreshTray);
  win.on('resize', scheduleSaveState);
  win.on('move', scheduleSaveState);
  win.on('close', saveState);
  win.on('closed', () => { clearTimeout(saveTimer); win = null; });

  win.loadURL(HOME);
}

app.whenReady().then(() => {
  // Sem "Electron/x" no user agent: é um Chromium comum para o YouTube.
  const ua = session.defaultSession.getUserAgent()
    .replace(/\s?Electron\/\S+/, '').replace(/\s?vitral\/\S+/i, '');
  session.defaultSession.setUserAgent(ua);
  app.userAgentFallback = ua;

  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(isAllowedPermission(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => isAllowedPermission(permission));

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
    } else if (details.resourceType === 'image' && isAllowedMediaImageHost(details.url)) {
      // Permite ler as cores da capa num canvas.
      del('access-control-allow-origin');
      h['Access-Control-Allow-Origin'] = ['*'];
    }
    cb({ responseHeaders: h });
  });

  ipcMain.on('vitral:toggle-fullscreen', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return;
    win.setFullScreen(!win.isFullScreen());
  });
  ipcMain.on('vitral:toggle-maximize', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.handle('vitral:is-maximized', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return false;
    return win.isMaximized();
  });
  ipcMain.on('vitral:minimize', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return;
    win.minimize();
  });
  ipcMain.on('vitral:close', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return;
    if (loginWin && !loginWin.isDestroyed()) loginWin.destroy(); // janela de login aberta segurava o fechamento
    win.close();
  });
  ipcMain.on('vitral:retry', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return;
    win.loadURL(HOME);
  });
  ipcMain.on('vitral:login', (e) => {
    if (!isAuthorizedYtmIpc(e, win)) return;
    openLogin('https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent(HOME));
  });
  ipcMain.handle('vitral:is-fullscreen', (e) => {
    if (!isAuthorizedWindowIpc(e, win, OFFLINE_URL)) return false;
    return win.isFullScreen();
  });
  ipcMain.on('vitral:playback-state', (e, st) => {
    if (!isAuthorizedYtmIpc(e, win)) return;
    playbackState = {
      playing: !!st?.playing,
      title: String(st?.title || '').slice(0, 120),
      artist: String(st?.artist || '').slice(0, 120),
    };
    updateThumbar();
    refreshTray();
  });

  createWindow();
  setupTray();
});

app.on('second-instance', (_e, argv, _cwd, extra) => {
  if (!win || win.isDestroyed()) return;
  const consulta = typeof extra?.tocar === 'string' ? extra.tocar : lerPedidoTocar(argv);
  // Pedido de música pela voz: toca sem roubar o foco de quem está jogando ou trabalhando.
  if (consulta !== null) { executarTocar(consulta.slice(0, 200)); return; }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  updateThumbar();
  refreshTray();
});
app.on('before-quit', () => {
  clearTimeout(saveTimer);
  if (tray && !tray.isDestroyed()) { tray.destroy(); tray = null; }
});
app.on('window-all-closed', () => {
  if (tray && !tray.isDestroyed()) { tray.destroy(); tray = null; }
  app.quit();
});
