// Exporta os catálogos declarativos do Vitral (skin/skin.js) para shared/catalog/*.json
// para uso compartilhado pelo app Android nativo (fonte única da verdade).
//   node dev/exportar-catalogo.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(raiz, 'shared', 'catalog');
fs.mkdirSync(outDir, { recursive: true });
const androidAssetsDir = path.join(raiz, 'android', 'app', 'src', 'main', 'assets', 'catalog');
const hasAndroid = fs.existsSync(path.join(raiz, 'android', 'app', 'src', 'main'));
if (hasAndroid) fs.mkdirSync(androidAssetsDir, { recursive: true });

const skinSrc = fs.readFileSync(path.join(raiz, 'skin', 'skin.js'), 'utf8');
const hook = `
  V.__export = {
    CFG_DEF, THEMES, EQ_F, EQ_PRE,
    TRACK_ART, WORD_SCORE, MEDIDOS,
    BRAND_SVGS,
    WIDE_LOGOS: [...WIDE_LOGOS],
    SI9_SLUGS: [...SI9_SLUGS],
    EDIT_BRANDS,
    EDIT_OBJECTS: Object.fromEntries(Object.entries(EDIT_OBJECTS).map(([k, r]) => [k, r.source])),
    songBrands,
    songObjects: Object.fromEntries(Object.entries(songObjects).map(([k, r]) => [k, r.source])),
    EDIT_ICONS,
    OBJECT_CAT,
    CONCEPT_VARIANTS,
    CONCEPT_LEXICON,
    LEXICON_PHRASES,
    FLUENT,
    WORD_FX,
  };
`;
const closeIdx = skinSrc.lastIndexOf('})();');
if (closeIdx < 0) throw new Error('Fechamento de IIFE não encontrado em skin/skin.js');
const instrumented = skinSrc.slice(0, closeIdx) + hook + skinSrc.slice(closeIdx);

class CL {
  constructor() { this.s = new Set(); }
  add(...a) { a.forEach((x) => x && this.s.add(x)); }
  remove(...a) { a.forEach((x) => x && this.s.delete(x)); }
  contains(x) { return this.s.has(x); }
  toggle(x, f) { const on = f === undefined ? !this.s.has(x) : !!f; on ? this.s.add(x) : this.s.delete(x); return on; }
}
class NodeStub {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.classList = new CL();
    this.dataset = {};
    this.attrs = {};
    this.style = { props: {}, setProperty(k, v) { this.props[k] = v; }, getPropertyValue(k) { return this.props[k] || ''; }, removeProperty(k) { delete this.props[k]; } };
    this.textContent = '';
    this.offsetWidth = 300; this.offsetHeight = 200;
    this.clientWidth = 300; this.clientHeight = 200;
    this.offsetLeft = 0; this.offsetTop = 0;
  }
  set className(v) { this._c = v; this.classList = new CL(); String(v || '').split(/\s+/).forEach((c) => c && this.classList.add(c)); }
  get className() { return this._c || ''; }
  get lastChild() { return this.children[this.children.length - 1] || new NodeStub('span'); }
  append(...a) { a.forEach((x) => x && typeof x === 'object' && this.children.push(x)); }
  prepend(...a) { a.reverse().forEach((x) => x && typeof x === 'object' && this.children.unshift(x)); }
  after() {} before() {} insertBefore(n) { this.children.push(n); }
  replaceChildren(...a) { this.children = a.filter((x) => x && typeof x === 'object'); }
  remove() {}
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener() {} removeEventListener() {}
  querySelector() { return null; } querySelectorAll() { return []; } closest() { return null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, right: 300, bottom: 200 }; }
  setPointerCapture() {} focus() {} blur() {} click() {}
  getContext() {
    return {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {}, clearRect() {}, drawImage() {}, fillText() {}, fillRect() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    };
  }
  toDataURL() { return 'data:image/png;base64,AA=='; }
}

const sandbox = {
  console, Math, Date, Map, Set, WeakMap, Array, Object, String, Number, Boolean, RegExp, Error, Promise,
  Uint8Array, Uint8ClampedArray, Uint32Array, JSON, URL, URLSearchParams, AbortController,
  encodeURIComponent, parseFloat, parseInt, isFinite, performance,
  location: { hostname: 'music.youtube.com', pathname: '/', search: '', href: 'https://music.youtube.com/' },
  navigator: { mediaSession: {} },
  screen: { height: 1080 }, devicePixelRatio: 1, innerWidth: 1360, innerHeight: 820,
  document: {
    hidden: false, body: new NodeStub('body'), documentElement: new NodeStub('html'), activeElement: null,
    fonts: { ready: Promise.resolve(), check: () => true },
    createElement: (t) => new NodeStub(t), createElementNS: (_ns, t) => new NodeStub(t),
    createDocumentFragment: () => new NodeStub('frag'),
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
  },
  localStorage: { getItem: () => null, setItem() {} },
  getComputedStyle: () => ({ borderTopLeftRadius: '20px', fontSize: '120px', fontFamily: 'Vitral Clock', fontWeight: '640', letterSpacing: '3px' }),
  ResizeObserver: class { observe() {} }, Image: class {},
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  matchMedia: () => ({ matches: false }), addEventListener() {},
  trustedTypes: { createPolicy: (_n, p) => p },
  vitralHost: { isFullscreen: async () => false, onFullscreen() {} },
};
sandbox.window = sandbox;
vm.runInNewContext(instrumented, sandbox);

const exp = sandbox.__vitral.__export;
const writeJson = (name, data) => {
  const payload = JSON.stringify(data, null, 2) + '\n';
  const full = path.join(outDir, name);
  fs.writeFileSync(full, payload, 'utf8');
  if (hasAndroid) fs.writeFileSync(path.join(androidAssetsDir, name), payload, 'utf8');
  return full;
};

writeJson('nlp-catalog.json', {
  version: 1,
  fluent: exp.FLUENT,
  wideLogos: exp.WIDE_LOGOS,
  si9Slugs: exp.SI9_SLUGS,
  editBrands: exp.EDIT_BRANDS,
  editObjects: exp.EDIT_OBJECTS,
  songBrands: exp.songBrands,
  songObjects: exp.songObjects,
  objectCat: exp.OBJECT_CAT,
  conceptVariants: exp.CONCEPT_VARIANTS,
  conceptLexicon: exp.CONCEPT_LEXICON,
  lexiconPhrases: exp.LEXICON_PHRASES,
  wordFx: exp.WORD_FX,
});

writeJson('brand-svgs.json', {
  version: 1,
  brandSvgs: exp.BRAND_SVGS,
  editIcons: exp.EDIT_ICONS,
});

writeJson('measured-scores.json', {
  version: 1,
  medidos: exp.MEDIDOS,
  wordScore: exp.WORD_SCORE,
  trackArt: exp.TRACK_ART,
});

writeJson('audio-themes.json', {
  version: 1,
  defaults: exp.CFG_DEF,
  themes: exp.THEMES,
  eqFrequencies: exp.EQ_F,
  eqPresets: exp.EQ_PRE,
});

// Casos de teste compartilhados para validar paridade 1:1 entre EditNLP (JS) e EditNLP (Kotlin)
const nlpTestCases = [
  { words: ['I', 'got', 'iced', 'out', 'diamonds', 'on', 'my', 'wrist'], index: 2, expected: { icon: 'diamond', concept: 'cold_flex', cat: 'gem' } },
  { words: ['drinking', 'iced', 'tea', 'today'], index: 1, expected: null },
  { words: ['no', 'cap', 'baby'], index: 0, expected: { icon: 'verified', concept: 'power', span: 2 } },
  { words: ['no', 'cap', 'baby'], index: 1, expected: null },
  { words: ['play', 'rock', 'on', 'my', 'guitar'], index: 1, expected: { icon: 'guitar', cat: 'pendulum' } },
  { words: ['spit', 'bars', 'on', 'the', 'mic'], index: 1, expected: { icon: 'mic', cat: 'pendulum' } },
  { words: ['fire', 'from', 'the', 'glock'], index: 0, expected: { icon: 'boom', cat: 'heavy' } },
  { words: ['driving', 'my', 'rolls', 'royce', 'tonight'], index: 2, expected: { slug: 'rollsroyce', icon: 'car', span: 2, brand: true } },
  { words: ['carrying', 'louis', 'vuitton', 'bag'], index: 1, expected: { slug: 'louisvuitton', icon: 'handbag', span: 2, brand: true } },
  { words: ['making', 'a', 'million', 'dollars'], index: 2, expected: { fx: 'rain', concept: 'wealth' } },
  { words: ['gelo', 'no', 'pulso', 'com', 'diamante'], index: 4, expected: { icon: 'diamond', concept: 'luxury', cat: 'gem' } },
  { words: ['drip', 'water', 'from', 'the', 'sink'], index: 0, expected: { icon: 'drop', cat: 'float' } },
  { words: ['cold', 'shoulder', 'all', 'night'], index: 0, expected: null },
  { words: ['my', 'bad', 'sorry'], index: 1, expected: null },
  { words: ['mercedes', 'benz', 'cruising'], index: 0, expected: { slug: 'mercedes', icon: 'car', brand: true } },
];
writeJson('nlp-test-cases.json', { version: 1, cases: nlpTestCases });

console.log('Catálogo compartilhado exportado em', outDir);
console.log({
  fluent: Object.keys(exp.FLUENT).length,
  editBrands: Object.keys(exp.EDIT_BRANDS).length,
  brandSvgs: Object.keys(exp.BRAND_SVGS).length,
  editIcons: Object.keys(exp.EDIT_ICONS).length,
  conceptLexicon: Object.keys(exp.CONCEPT_LEXICON).length,
  lexiconPhrases: Object.keys(exp.LEXICON_PHRASES).length,
  wordFx: Object.keys(exp.WORD_FX).length,
  medidos: Object.keys(exp.MEDIDOS).length,
  eqPresets: Object.keys(exp.EQ_PRE).length,
  nlpTests: nlpTestCases.length,
});
