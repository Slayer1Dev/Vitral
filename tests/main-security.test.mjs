import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const helpers = require('../lib/main-helpers.js');

const {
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
} = helpers;

test('isYtm aceita apenas HTTPS em music.youtube.com', () => {
  assert.equal(isYtm(HOME), true);
  assert.equal(isYtm('https://music.youtube.com/watch?v=abc'), true);
  assert.equal(isYtm('http://music.youtube.com/'), false);
  assert.equal(isYtm('https://youtube.com/'), false);
  assert.equal(isYtm('https://evilmusic.youtube.com/'), false);
  assert.equal(isYtm('https://music.youtube.com.evil.test/'), false);
  assert.equal(isYtm('not-a-url'), false);
});

test('isHttpUrl aceita apenas http e https', () => {
  assert.equal(isHttpUrl('https://example.com'), true);
  assert.equal(isHttpUrl('http://localhost:3000'), true);
  assert.equal(isHttpUrl('file:///C:/Windows/win.ini'), false);
  assert.equal(isHttpUrl('javascript:alert(1)'), false);
});

test('allowlist de hosts de login e fluxo Google 2FA', () => {
  assert.equal(isAllowedLoginHost('https://accounts.google.com/ServiceLogin'), true);
  assert.equal(isAllowedLoginHost('https://accounts.youtube.com/accounts/SetSID'), true);
  assert.equal(isAllowedLoginHost('https://myaccount.google.com/'), true);
  assert.equal(isAllowedLoginHost('https://google.com/search?q=1'), false);
  assert.equal(isAllowedLoginHost('http://accounts.google.com/'), false);

  assert.equal(isAllowedLoginFlowUrl('https://gds.google.com/web/chip'), true);
  assert.equal(isAllowedLoginFlowUrl('https://consent.youtube.com/m'), true);
  assert.equal(isAllowedLoginFlowUrl(HOME), true);
  assert.equal(isAllowedLoginFlowUrl('https://phishing.example/accounts.google.com'), false);
});

test('isAllowedMediaImageHost permite apenas CDNs oficiais de capa HTTPS', () => {
  assert.equal(isAllowedMediaImageHost('https://lh3.googleusercontent.com/abc=w800'), true);
  assert.equal(isAllowedMediaImageHost('https://i.ytimg.com/vi/abc/maxresdefault.jpg'), true);
  assert.equal(isAllowedMediaImageHost('https://yt3.ggpht.com/avatar'), true);
  assert.equal(isAllowedMediaImageHost('https://ytimg.com.evil.org/x.jpg'), false);
  assert.equal(isAllowedMediaImageHost('http://i.ytimg.com/vi/abc/hqdefault.jpg'), false);
});

test('isAllowedPermission bloqueia câmera, microfone, geo, USB, MIDI e notificações', () => {
  for (const denied of ['media', 'camera', 'microphone', 'geolocation', 'notifications', 'usb', 'midi', 'hid', 'serial']) {
    assert.equal(isAllowedPermission(denied), false, `deveria negar ${denied}`);
  }
  for (const allowed of ['fullscreen', 'mediaKeySystem', 'clipboard-sanitized-write']) {
    assert.equal(isAllowedPermission(allowed), true, `deveria permitir ${allowed}`);
  }
});

test('isAuthorizedWindowIpc e isAuthorizedYtmIpc validam sender e senderFrame', () => {
  const offlineUrl = 'file:///D:/Apps/Vitral/offline.html';
  const wc = { getURL: () => HOME };
  const win = { isDestroyed: () => false, webContents: wc };

  assert.equal(isAuthorizedWindowIpc({ sender: wc, senderFrame: { url: HOME } }, win, offlineUrl), true);
  assert.equal(isAuthorizedWindowIpc({ sender: wc, senderFrame: { url: offlineUrl + '?code=-106' } }, win, offlineUrl), true);
  assert.equal(isAuthorizedWindowIpc({ sender: wc, senderFrame: { url: 'https://evil.test/' } }, win, offlineUrl), false);
  assert.equal(isAuthorizedWindowIpc({ sender: wc, senderFrame: { url: '' } }, win, offlineUrl), false);
  assert.equal(isAuthorizedWindowIpc({ sender: {}, senderFrame: { url: HOME } }, win, offlineUrl), false);
  assert.equal(isAuthorizedWindowIpc({ sender: wc, senderFrame: { url: HOME } }, { isDestroyed: () => true, webContents: wc }, offlineUrl), false);

  assert.equal(isAuthorizedYtmIpc({ sender: wc, senderFrame: { url: HOME } }, win), true);
  assert.equal(isAuthorizedYtmIpc({ sender: wc, senderFrame: { url: offlineUrl } }, win), false);
  assert.equal(isOfflineUrl(offlineUrl + '?reason=err', offlineUrl), true);
  assert.equal(isOfflineUrl('file:///D:/Apps/Vitral/offline.html.evil.html', offlineUrl), false);
});

test('visibleBounds lida com multi-monitor, X negativo, off-screen e entradas inválidas', () => {
  const displays = [
    { workArea: { x: 0, y: 0, width: 1920, height: 1040 } },
    { workArea: { x: -1920, y: 0, width: 1920, height: 1040 } },
  ];

  assert.deepEqual(visibleBounds(null, displays), {});
  assert.deepEqual(visibleBounds({ width: NaN, height: 700 }, displays), {});
  assert.deepEqual(visibleBounds({ x: 100, y: 50, width: 1200, height: 750 }, displays), { x: 100, y: 50, width: 1200, height: 750 });
  // Monitor esquerdo com X negativo
  assert.deepEqual(visibleBounds({ x: -1200, y: 80, width: 1100, height: 700 }, displays), { x: -1200, y: 80, width: 1100, height: 700 });
  // Clamp para tamanho mínimo 900x560
  assert.deepEqual(visibleBounds({ x: 10, y: 10, width: 400, height: 300 }, displays), { x: 10, y: 10, width: 900, height: 560 });
  // Fora de todos os monitores -> descarta coordenadas inválidas mantendo dimensões
  assert.deepEqual(visibleBounds({ x: 5000, y: 4000, width: 1280, height: 720 }, displays), { width: 1280, height: 720 });
  // Sem x/y finitos -> apenas dimensões
  assert.deepEqual(visibleBounds({ x: Infinity, y: 0, width: 1024, height: 600 }, displays), { width: 1024, height: 600 });
});
