import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
const skinCode = fs.readFileSync(path.join(raiz, 'skin', 'skin.js'), 'utf8');

class ClassListStub {
  constructor(owner) { this.owner = owner; this.s = new Set(); }
  add(...a) { a.forEach((x) => x && this.s.add(x)); }
  remove(...a) { a.forEach((x) => x && this.s.delete(x)); }
  contains(x) { return this.s.has(x); }
  toggle(x, f) { const on = f === undefined ? !this.s.has(x) : !!f; on ? this.s.add(x) : this.s.delete(x); return on; }
}

class NodeStub {
  constructor(tag = 'div', ownerDoc = null) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = ownerDoc;
    this.parentElement = null;
    this.children = [];
    this.classList = new ClassListStub(this);
    this.dataset = {};
    this.attrs = {};
    this._html = '';
    this.disabled = false;
    this.textContent = '';
    this.style = {
      props: {},
      setProperty(k, v) { this.props[k] = String(v); },
      getPropertyValue(k) { return this.props[k] || ''; },
      removeProperty(k) { delete this.props[k]; },
    };
    this.offsetWidth = 300; this.offsetHeight = 200;
    this.clientWidth = 300; this.clientHeight = 200;
    this.offsetLeft = 0; this.offsetTop = 0;
  }
  set className(v) {
    this._c = String(v || '');
    this.classList = new ClassListStub(this);
    this._c.split(/\s+/).forEach((c) => c && this.classList.add(c));
  }
  get className() { return [...this.classList.s].join(' '); }
  get firstElementChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || new NodeStub('span'); }
  set innerHTML(v) {
    if (!v || typeof v !== 'object' || !v.__vitralTrusted) {
      throw new TypeError('TrustedHTML obrigatório em innerHTML');
    }
    this._html = v.value;
  }
  get innerHTML() { return this._html; }
  _attach(n) {
    if (n && typeof n === 'object') { n.parentElement = this; this.children.push(n); }
  }
  append(...a) { for (const x of a) if (x && typeof x === 'object') { if (x.tagName === 'FRAG') x.children.forEach((c) => this._attach(c)); else this._attach(x); } }
  prepend(...a) { a.reverse().forEach((x) => { if (x && typeof x === 'object') { x.parentElement = this; this.children.unshift(x); } }); }
  after(...a) {
    if (!this.parentElement) return;
    const idx = this.parentElement.children.indexOf(this);
    const objs = a.filter((x) => x && typeof x === 'object');
    objs.forEach((o) => { o.parentElement = this.parentElement; });
    this.parentElement.children.splice(idx + 1, 0, ...objs);
  }
  before(...a) {
    if (!this.parentElement) return;
    const idx = this.parentElement.children.indexOf(this);
    const objs = a.filter((x) => x && typeof x === 'object');
    objs.forEach((o) => { o.parentElement = this.parentElement; });
    this.parentElement.children.splice(idx, 0, ...objs);
  }
  insertBefore(n, ref) {
    if (!n || typeof n !== 'object') return;
    n.parentElement = this;
    const idx = ref ? this.children.indexOf(ref) : -1;
    if (idx >= 0) this.children.splice(idx, 0, n);
    else this.children.push(n);
  }
  replaceChildren(...a) { this.children = []; this.append(...a); }
  remove() {
    if (!this.parentElement) return;
    const idx = this.parentElement.children.indexOf(this);
    if (idx >= 0) this.parentElement.children.splice(idx, 1);
    this.parentElement = null;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'disabled') this.disabled = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'disabled') this.disabled = false; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener() {}
  removeEventListener() {}
  matches(sel) {
    return sel.split(',').some((part) => {
      const chain = part.trim().split(/\s+/).filter(Boolean);
      if (!chain.length) return false;
      const matchSimple = (node, s) => {
        if (!node || !s) return false;
        if (s.startsWith('#')) return node.id === s.slice(1);
        if (s.startsWith('.')) return node.classList.contains(s.slice(1));
        const attrM = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
        if (attrM) return attrM[2] !== undefined ? node.attrs[attrM[1]] === attrM[2] : (attrM[1] in node.attrs);
        return node.tagName === s.toUpperCase();
      };
      if (!matchSimple(this, chain[chain.length - 1])) return false;
      let cur = this.parentElement;
      for (let i = chain.length - 2; i >= 0; i--) {
        while (cur && !matchSimple(cur, chain[i])) cur = cur.parentElement;
        if (!cur) return false;
        cur = cur.parentElement;
      }
      return true;
    });
  }
  closest(sel) {
    let cur = this;
    while (cur) { if (cur.matches(sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, right: 300, bottom: 200 }; }
  setPointerCapture() {}
  focus() {}
  blur() {}
  click() { this.onclick?.({ stopPropagation() {}, preventDefault() {} }); }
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

function bootSandbox(hostname, hostExtras = {}) {
  const doc = {
    hidden: false,
    activeElement: null,
    fonts: { ready: Promise.resolve(), check: () => true },
    createElement: (t) => new NodeStub(t, doc),
    createElementNS: (_ns, t) => new NodeStub(t, doc),
    createDocumentFragment: () => new NodeStub('frag', doc),
    addEventListener() {},
  };
  doc.body = new NodeStub('body', doc);
  doc.documentElement = new NodeStub('html', doc);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);

  const sandbox = {
    console, Math, Date, Map, Set, WeakMap, Array, Object, String, Number, Boolean, RegExp, Error, TypeError, Promise,
    Uint8Array, Uint8ClampedArray, Uint32Array, JSON, URL, URLSearchParams, AbortController,
    encodeURIComponent, parseFloat, parseInt, isFinite, performance,
    location: { hostname, pathname: '/', search: '', href: `https://${hostname}/` },
    navigator: { mediaSession: {} },
    screen: { height: 1080 }, devicePixelRatio: 1, innerWidth: 1360, innerHeight: 820,
    document: doc,
    localStorage: { getItem: () => null, setItem() {} },
    getComputedStyle: () => ({ borderTopLeftRadius: '20px', fontSize: '120px', fontFamily: 'Vitral Clock', fontWeight: '640', letterSpacing: '3px' }),
    ResizeObserver: class { observe() {} },
    Image: class {},
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    trustedTypes: {
      createPolicy: (_n, p) => ({
        createHTML: (s) => ({ __vitralTrusted: true, value: p.createHTML(s) }),
      }),
    },
    vitralHost: {
      version: pkg.version,
      isFullscreen: async () => false,
      onFullscreen() { return () => {}; },
      setPlaybackState() {},
      onMediaCommand() { return () => {}; },
      ...hostExtras,
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(skinCode, sandbox);
  return { sandbox, root: doc.body.querySelector('#vt-root') };
}

test('boot sandbox YTM com Trusted Types rigoroso, ARIA completo e alternância de modos', () => {
  const { sandbox, root } = bootSandbox('music.youtube.com');
  const V = sandbox.__vitral;
  assert.ok(V && root);
  assert.equal(V.version, pkg.version);
  assert.ok(V.state && V.L && V.cfg && V.edit && V.nlp);

  // ARIA
  assert.ok(root.querySelectorAll('[role="switch"]').length >= 6);
  assert.ok(root.querySelector('[role="slider"]'));
  assert.ok(root.querySelectorAll('[role="dialog"]').length >= 3);
  assert.ok(root.querySelector('[role="status"]'));

  // Versão no rodapé e API v2.0 (Vibe + Palco Visual + controles na barra inferior)
  const footText = root.querySelector('.vt-cfg-foot')?.children.map((c) => c.textContent).join(' | ') || '';
  assert.ok(footText.includes(`Vitral ${pkg.version}`));
  assert.ok(V.vibe && V.stage);
  assert.ok(root.querySelector('.vt-stage-bg'));
  assert.ok(root.querySelector('.vt-stage-fg'));
  assert.ok(root.querySelector('.vt-dock .vt-fx-group'));
  assert.ok(root.querySelector('.vt-dock .vt-bedit'));
  assert.ok(root.querySelector('.vt-dock .vt-dock-vibe'));
  assert.equal(root.querySelector('.vt-stage .vt-edit-pill'), null);
  assert.equal(root.querySelector('.vt-stage .vt-vibe-pill'), null);

  // Cápsula Edit FX + Vibe recolhe/expande lateralmente ao ligar e desligar
  const fxGroup = root.querySelector('.vt-fx-group');
  const bEdit = root.querySelector('.vt-bedit');
  const vibePill = root.querySelector('.vt-dock-vibe');
  assert.equal(fxGroup.classList.contains('open'), true);
  assert.equal(vibePill.getAttribute('aria-hidden'), 'false');
  bEdit.click();
  assert.equal(fxGroup.classList.contains('open'), false);
  assert.equal(vibePill.getAttribute('aria-hidden'), 'true');
  assert.equal(vibePill.tabIndex, -1);
  bEdit.click();
  assert.equal(fxGroup.classList.contains('open'), true);
  assert.equal(vibePill.getAttribute('aria-hidden'), 'false');
  assert.equal(vibePill.tabIndex, 0);

  // Modo original via srcBtn e backPill
  root.querySelector('.vt-src').click();
  assert.equal(V.state.orig, true);
  assert.equal(root.classList.contains('vt-orig'), true);
  root.querySelector('.vt-origbar .vt-pill').click();
  assert.equal(V.state.orig, false);
  assert.equal(root.classList.contains('vt-orig'), false);

  // Modo limpo e modal de atalhos
  V.setClean(true);
  assert.equal(V.state.clean, true);
  assert.equal(root.classList.contains('vt-clean'), true);
  V.setClean(false);
  assert.equal(root.classList.contains('vt-clean'), false);

  V.setHelpOpen(true);
  assert.equal(root.classList.contains('vt-help-open'), true);
  V.setHelpOpen(false);
  assert.equal(root.classList.contains('vt-help-open'), false);
});

test('boot sandbox Spotify desabilita EQ e exibe nota de áudio protegido', () => {
  const { sandbox, root } = bootSandbox('open.spotify.com', { browser: true });
  const V = sandbox.__vitral;
  assert.ok(V && root);
  assert.equal(root.classList.contains('vt-browser'), true);

  const note = root.querySelector('.vt-cfg-note');
  assert.ok(note && /Spotify Web/.test(note.textContent));

  const eqInputs = root.querySelectorAll('.vt-eq input');
  assert.equal(eqInputs.length, 10);
  assert.ok(eqInputs.every((i) => i.disabled === true));
});

test('verificação estática de integridade, sincronia, manifest MV3 e pacote .zip POSIX', () => {
  execFileSync(process.execPath, [path.join(raiz, 'dev', 'verificar.mjs')], { stdio: 'pipe' });

  const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  assert.equal(
    sha(path.join(raiz, 'skin', 'skin.js')),
    sha(path.join(raiz, 'extensao', 'skin.js'))
  );

  const man = JSON.parse(fs.readFileSync(path.join(raiz, 'extensao', 'manifest.json'), 'utf8'));
  assert.equal(man.version, pkg.version);
  assert.equal(man.background, undefined);
  assert.equal(man.permissions, undefined);
  assert.deepEqual(Object.keys(man.icons).sort(), ['128', '16', '48']);

  const zipPath = path.join(raiz, 'dist', `vitral-extensao-v${pkg.version}.zip`);
  assert.ok(fs.existsSync(zipPath), 'zip da extensão ausente');
  const zipBuf = fs.readFileSync(zipPath);
  assert.equal(zipBuf.includes(Buffer.from('icons\\icon-16.png')), false, 'ZIP não pode conter separador \\');
  assert.equal(zipBuf.includes(Buffer.from('icons/icon-16.png')), true);
});
