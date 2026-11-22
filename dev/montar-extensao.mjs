// Monta a pasta D:\Apps\Vitral\extensao a partir de skin/ (mesma pele do app).
//   node dev/montar-extensao.mjs        (modo produção + dist/vitral-extensao-vX.Y.Z.zip)
//   node dev/montar-extensao.mjs --dev  (inclui bg.js de hot-reload local para desenvolvimento)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeZipFromDir } from './zip.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(raiz, 'extensao');
const DEV = process.argv.includes('--dev');
const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
const version = pkg.version;

fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });

for (const sz of [16, 48, 128]) {
  const iconPath = path.join(out, 'icons', `icon-${sz}.png`);
  if (!fs.existsSync(iconPath)) {
    throw new Error(`Ícone da extensão ausente: ${iconPath}. Rode "node dev/gerar-icones.mjs" primeiro.`);
  }
}

const fonte = (familia, peso, arquivo) => {
  const dados = fs.readFileSync(path.join(raiz, 'node_modules', arquivo)).toString('base64');
  return `@font-face{font-family:"${familia}";font-style:normal;font-weight:${peso};font-display:block;src:url(data:font/woff2;base64,${dados}) format("woff2");}`;
};

const rawSkinCss = fs.readFileSync(path.join(raiz, 'skin', 'skin.css'), 'utf8').replace(/\r\n/g, '\n');
const css = [
  fonte('Vitral UI', '100 900', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
  fonte('Vitral Clock', '100 900', '@fontsource-variable/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-wght-normal.woff2'),
  fonte('Vitral Edit', '400', '@fontsource/anton/files/anton-latin-400-normal.woff2'),
  fonte('Vitral Serif', '400', '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2'), // já é o desenho itálico
  rawSkinCss,
].join('\n').replace(/\r\n/g, '\n');

fs.writeFileSync(path.join(out, 'skin.css'), css, 'utf8');
const rawSkinJs = fs.readFileSync(path.join(raiz, 'skin', 'skin.js'), 'utf8').replace(/\r\n/g, '\n');
fs.writeFileSync(path.join(out, 'skin.js'), rawSkinJs, 'utf8');

// No navegador não há janela própria: tela cheia é a do navegador, e o login é o do próprio site.
const hostJs = `window.vitralHost = {
  browser: true,
  version: '${version}',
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
`;
fs.writeFileSync(path.join(out, 'host.js'), hostJs, 'utf8');

const bgPath = path.join(out, 'bg.js');
if (DEV) {
  // Recarga automática apenas para desenvolvimento local.
  const bgJs = `const marca = async () => {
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
`;
  fs.writeFileSync(bgPath, bgJs, 'utf8');
} else if (fs.existsSync(bgPath)) {
  fs.rmSync(bgPath);
}

const manifest = {
  manifest_version: 3,
  name: 'Vitral',
  version,
  description: 'Interface liquid glass para o YouTube Music e o Spotify (só age em music.youtube.com e open.spotify.com).',
  icons: {
    16: 'icons/icon-16.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  ...(DEV ? {
    permissions: ['alarms', 'storage'],
    background: { service_worker: 'bg.js' },
  } : {}),
  content_scripts: [{
    matches: ['https://music.youtube.com/*', 'https://open.spotify.com/*'],
    js: ['host.js', 'skin.js'],
    css: ['skin.css'],
    run_at: 'document_idle',
    world: 'MAIN',
  }],
};

fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

if (!DEV) {
  const zipPath = path.join(raiz, 'dist', `vitral-extensao-v${version}.zip`);
  writeZipFromDir(out, [
    'manifest.json',
    'host.js',
    'skin.js',
    'skin.css',
    'icons/icon-16.png',
    'icons/icon-48.png',
    'icons/icon-128.png',
  ], zipPath);
  const sz = fs.statSync(zipPath).size;
  console.log(`extensão (produção v${version}) montada em ${out} e empacotada em ${zipPath} (${sz} bytes)`);
} else {
  console.log(`extensão (--dev v${version}) montada em ${out}`);
}
