// Monta a pasta D:\Apps\Vitral\extensao a partir de skin/ (mesma pele do app).
//   node dev/montar-extensao.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(raiz, 'extensao');
fs.mkdirSync(out, { recursive: true });

const fonte = (familia, peso, arquivo) => {
  const dados = fs.readFileSync(path.join(raiz, 'node_modules', arquivo)).toString('base64');
  return `@font-face{font-family:"${familia}";font-style:normal;font-weight:${peso};font-display:block;src:url(data:font/woff2;base64,${dados}) format("woff2");}`;
};
const css = [
  fonte('Vitral UI', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
  fonte('Vitral Clock', '100 900', '@fontsource-variable/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-wght-normal.woff2'),
  fonte('Vitral Edit', '400', '@fontsource/anton/files/anton-latin-400-normal.woff2'),
  fonte('Vitral Serif', '400', '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'), // já é o desenho itálico
  fs.readFileSync(path.join(raiz, 'skin', 'skin.css'), 'utf8'),
].join('\n');
fs.writeFileSync(path.join(out, 'skin.css'), css);
fs.copyFileSync(path.join(raiz, 'skin', 'skin.js'), path.join(out, 'skin.js'));

// No navegador não há janela própria: tela cheia é a do navegador, e o login é o do próprio site.
fs.writeFileSync(path.join(out, 'host.js'), `window.vitralHost = {
  browser: true,
  toggleFullscreen() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); },
  minimize() {},
  close() { window.close(); },
  login() { location.href = 'https://accounts.google.com/ServiceLogin?service=youtube&continue=' + encodeURIComponent('https://music.youtube.com/'); },
  isFullscreen: async () => !!document.fullscreenElement,
  onFullscreen(fn) { document.addEventListener('fullscreenchange', () => fn(!!document.fullscreenElement)); },
};
`);

// Recarga sozinha: a cada 30 s confere se skin.js/skin.css mudaram no disco e, se mudaram, recarrega a extensão.
// Depois disso basta F5 na aba; não é preciso abrir chrome://extensions.
fs.writeFileSync(path.join(out, 'bg.js'), `const marca = async () => {
  let t = '';
  for (const f of ['skin.js', 'skin.css', 'host.js']) t += await (await fetch(chrome.runtime.getURL(f), { cache: 'no-store' })).text();
  let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return t.length + ':' + (h >>> 0);
};
const conferir = async () => {
  try {
    const agora = await marca(); const { vitralMarca } = await chrome.storage.local.get('vitralMarca');
    if (!vitralMarca) return chrome.storage.local.set({ vitralMarca: agora });
    if (vitralMarca !== agora) { await chrome.storage.local.set({ vitralMarca: agora }); chrome.runtime.reload(); }
  } catch {}
};
const ligar = () => chrome.alarms.create('vitral', { periodInMinutes: 0.5 });
chrome.runtime.onInstalled.addListener(async () => { ligar(); try { await chrome.storage.local.set({ vitralMarca: await marca() }); } catch {} });
chrome.runtime.onStartup.addListener(() => { ligar(); conferir(); });
chrome.alarms.onAlarm.addListener(conferir);
`);

fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({
  manifest_version: 3,
  name: 'Vitral',
  version: '1.1.0',
  permissions: ['alarms', 'storage'],
  background: { service_worker: 'bg.js' },
  description: 'Interface liquid glass para o YouTube Music e o Spotify (só age em music.youtube.com e open.spotify.com).',
  content_scripts: [{
    matches: ['https://music.youtube.com/*', 'https://open.spotify.com/*'],
    js: ['host.js', 'skin.js'],
    css: ['skin.css'],
    run_at: 'document_idle',
    world: 'MAIN',
  }],
}, null, 2));
console.log('extensão montada em', out);
