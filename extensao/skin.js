// Vitral — interface injetada em music.youtube.com (roda no contexto da página).
(() => {
  if (window.__vitral) return;
  const V = (window.__vitral = { v: 1 });
  const host = window.vitralHost || {};
  const SP = location.hostname === 'open.spotify.com'; // fonte: Spotify (senão, YouTube Music)
  // HTML fixo da própria pele (ícones): passa por uma política Trusted Types quando o site exige
  let ttp = null; try { ttp = window.trustedTypes?.createPolicy('vitral', { createHTML: (s) => s }) || null; } catch {}
  const H = (node) => ({ set h(s) { node.innerHTML = ttp ? ttp.createHTML(s) : s; } });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('vitral:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('vitral:' + k, JSON.stringify(v)); } catch {} },
  };

  // ---------------------------------------------------------------- configurações (valores)
  const CFG_DEF = {
    theme: 'claro', clock: true, colorMode: 'auto', color: '#ff4fa3',
    glow: true, glowFx: 'pulso', glowAmount: 1,
    autoHide: false, bgVideo: true, bgDim: 0, bgBlur: 0,
    lyricStyle: 'edit', lyricSize: 1,
    eqOn: false, eqPreset: 'plano', eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    source: 'ytmusic',
    editMode: false,
  };
  const cfg = Object.assign({}, CFG_DEF, store.get('cfg', {}));
  if (!Array.isArray(cfg.eq) || cfg.eq.length !== 10) cfg.eq = [...CFG_DEF.eq];

  // ---------------------------------------------------------------- ícones
  const P = {
    play: '<path d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12.4-7.4a1 1 0 0 0 0-1.72L8.5 3.74A1 1 0 0 0 7 4.6z"/>',
    pause: '<rect x="5.5" y="4" width="4.6" height="16" rx="1.3"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.3"/>',
    prev: '<path d="M11.6 5.9v12.2a.8.8 0 0 1-1.25.66L1.6 12.66a.8.8 0 0 1 0-1.32l8.75-6.1a.8.8 0 0 1 1.25.66zM22.6 5.9v12.2a.8.8 0 0 1-1.25.66l-8.75-6.1a.8.8 0 0 1 0-1.32l8.75-6.1a.8.8 0 0 1 1.25.66z"/>',
    next: '<path d="M12.4 5.9v12.2a.8.8 0 0 0 1.25.66l8.75-6.1a.8.8 0 0 0 0-1.32l-8.75-6.1a.8.8 0 0 0-1.25.66zM1.4 5.9v12.2a.8.8 0 0 0 1.25.66l8.75-6.1a.8.8 0 0 0 0-1.32L2.65 5.24a.8.8 0 0 0-1.25.66z"/>',
    shuffle: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 7h3.2c1.7 0 3.2.9 4.1 2.3l3.4 5.4c.9 1.4 2.4 2.3 4.1 2.3H21M3 17h3.2c1.7 0 3.2-.9 4.1-2.3M13.7 9.3C14.6 7.900 16.1 7 17.800 7H21M18.300 4.200 21 7l-2.700 2.800M18.300 14.200 21 17l-2.700 2.800"/>',
    repeat: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17 3l3 3-3 3M20 13v1.500A3.500 3.500 0 0 1 16.500 18H4M7 21l-3-3 3-3"/>',
    repeat1: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17 3l3 3-3 3M20 13v1.500A3.500 3.500 0 0 1 16.500 18H4M7 21l-3-3 3-3"/><path d="M11.300 9.800h1.500v5.200h-1.600v-3.500l-1 .5v-1.400z"/>',
    heart: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 20.300S3.500 15.400 3.500 9.300A4.300 4.300 0 0 1 12 7.500a4.300 4.300 0 0 1 8.500 1.800c0 6.100-8.500 11-8.500 11z"/>',
    heartOn: '<path d="M12 20.800S3 15.700 3 9.300A4.800 4.800 0 0 1 12 6.700a4.800 4.800 0 0 1 9 2.600c0 6.400-9 11.500-9 11.500z"/>',
    search: '<path fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.300 15.300 20.500 20.500"/>',
    lyrics: '<path d="M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6.200l-4.500 3.400a.8.8 0 0 1-1.300-.64V18H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm2.500 4.300a1 1 0 0 0 0 2h9a1 1 0 0 0 0-2zm0 3.700a1 1 0 0 0 0 2h5.500a1 1 0 0 0 0-2z"/>',
    vol: '<path d="M3 9.500v5a1 1 0 0 0 1 1h3l4.300 3.600a.8.8 0 0 0 1.300-.6V5.500a.8.8 0 0 0-1.300-.6L7 8.500H4a1 1 0 0 0-1 1z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.300a8 8 0 0 1 0 11.400"/>',
    mute: '<path d="M3 9.500v5a1 1 0 0 0 1 1h3l4.300 3.600a.8.8 0 0 0 1.300-.6V5.500a.8.8 0 0 0-1.300-.6L7 8.500H4a1 1 0 0 0-1 1z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m16 9.500 5 5M21 9.500l-5 5"/>',
    full: '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="M14 4h6v6M20 4l-6.500 6.500M10 20H4v-6M4 20l6.500-6.500"/>',
    unfull: '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="M20 10h-6V4M14 10l6.500-6.500M4 14h6v6M10 14l-6.500 6.500"/>',
    lib: '<path d="M4 5.500A1.500 1.500 0 0 1 5.500 4h13A1.500 1.500 0 0 1 20 5.500v0A1.500 1.500 0 0 1 18.500 7h-13A1.500 1.500 0 0 1 4 5.500zm0 6.500a1.500 1.500 0 0 1 1.500-1.500h13a1.500 1.500 0 0 1 0 3h-13A1.500 1.500 0 0 1 4 12zm1.500 5a1.500 1.500 0 0 0 0 3h8a1.500 1.500 0 0 0 0-3z"/>',
    note: '<path d="M9 17.500V6.300a1 1 0 0 1 .76-.97l9-2.250A1 1 0 0 1 20 4.050V15.500a3 3 0 1 1-2-2.830V7.300l-7 1.750v8.450a3 3 0 1 1-2-2.830z"/>',
    back: '<path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" d="M14.500 5 8 12l6.500 7"/>',
    user: '<path d="M12 12a4.200 4.200 0 1 0 0-8.400A4.200 4.200 0 0 0 12 12zm0 2c-4.400 0-8 2.300-8 5.200 0 .7.600 1.200 1.300 1.200h13.400c.7 0 1.300-.5 1.300-1.200 0-2.900-3.600-5.200-8-5.200z"/>',
    x: '<path d="M2 2l6 6M8 2 2 8"/>', minus: '<path d="M1.500 5h7"/>', plus: '<path d="M2 8 8 2M4.500 2H8v3.500M2 4.500V8h3.500"/>',
  };
  const icon = (name, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${P[name]}</svg>`;
  const btn = (cls, name, title) => { const b = el('button', 'vt-btn ' + (cls || '')); H(b).h = icon(name); if (title) b.title = title; return b; };

  // ---------------------------------------------------------------- vidro líquido
  // Refração de borda: um mapa de deslocamento por elemento (lente de borda arredondada),
  // aplicado no backdrop-filter antes do desfoque.
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.id = 'vt-defs';
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
  defs.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  let glassId = 0;

  const lensCache = new Map();
  const LE_CPU = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  const NEUTRAL_PX = LE_CPU ? 0xFF808080 : 0x808080FF;
  const lensCanvas = document.createElement('canvas');
  const lensCtx = lensCanvas.getContext('2d');
  function lensMap(w, h, r, bezel) {
    const key = w + 'x' + h + ':' + Math.round(r) + ':' + bezel;
    const hit = lensCache.get(key);
    if (hit) return hit;
    lensCanvas.width = w; lensCanvas.height = h;
    const img = lensCtx.createImageData(w, h); const d = img.data;
    new Uint32Array(d.buffer).fill(NEUTRAL_PX);
    const hw = w / 2, hh = h / 2; r = Math.min(r, hw, hh); const b = Math.max(2, Math.min(bezel, hw, hh, r > 6 ? r : bezel));
    const pad = Math.ceil(Math.max(b, r)) + 1;
    const x0 = pad < w - pad ? pad : w, x1 = w - pad;
    const y0 = pad < h - pad ? pad : h, y1 = h - pad;
    for (let y = 0; y < h; y++) {
      const py = y + 0.5 - hh, ay = Math.abs(py) - (hh - r), sy = py < 0 ? -1 : 1;
      const skipMid = y >= y0 && y < y1;
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (skipMid && x === x0) { x = x1 - 1; continue; }
        const px = x + 0.5 - hw, ax = Math.abs(px) - (hw - r), sx = px < 0 ? -1 : 1;
        let dist, nx = 0, ny = 0;
        if (ax > 0 && ay > 0) { const l = Math.hypot(ax, ay) || 1; dist = l - r; nx = (ax / l) * sx; ny = (ay / l) * sy; }
        else if (ax > ay) { dist = ax - r; nx = sx; }
        else { dist = ay - r; ny = sy; }
        const depth = -dist;
        if (depth < b) {
          const t = 1 - Math.max(depth, 0) / b, m = Math.pow(t, 1.72);
          const i = rowOff + x * 4;
          d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127;
        }
      }
    }
    lensCtx.putImageData(img, 0, 0);
    const url = lensCanvas.toDataURL('image/png');
    if (lensCache.size >= 32) lensCache.delete(lensCache.keys().next().value);
    lensCache.set(key, url);
    return url;
  }

  const glassList = [], GT = { blur: 1, sat: 1, bright: 1 };
  const glassBuilds = new WeakMap();
  const glassRO = new ResizeObserver((entries) => {
    for (const entry of entries) glassBuilds.get(entry.target)?.();
  });
  function glass(node, o = {}) {
    const { scale = 64, bezel = 26, blur = 9, sat = 1.8, bright = 1.06 } = o;
    node.classList.add('vt-glass');
    const id = 'vt-lg-' + ++glassId;
    const f = document.createElementNS(NS, 'filter');
    f.id = id; f.setAttribute('color-interpolation-filters', 'sRGB');
    f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '100%'); f.setAttribute('height', '100%');
    const im = document.createElementNS(NS, 'feImage');
    im.setAttribute('x', '0'); im.setAttribute('y', '0'); im.setAttribute('preserveAspectRatio', 'none'); im.setAttribute('result', 'map');
    const dm = document.createElementNS(NS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'map'); dm.setAttribute('scale', String(scale));
    dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G');
    f.append(im, dm); defs.append(f);
    let lw = 0, lh = 0, timer = 0, lastBf = '';
    const build = () => {
      const w = node.offsetWidth, h = node.offsetHeight;
      if (!w || !h || (w === lw && h === lh)) return;
      lw = w; lh = h;
      const r = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
      im.setAttribute('width', w); im.setAttribute('height', h);
      im.setAttribute('href', lensMap(w, h, r, bezel));
      paint();
    };
    // o tema multiplica desfoque, saturação e brilho de todos os vidros
    const paint = () => {
      const bf = `url(#${id}) blur(${(blur * GT.blur).toFixed(1)}px) saturate(${(sat * GT.sat).toFixed(2)}) brightness(${(bright * GT.bright).toFixed(2)})`;
      if (bf !== lastBf) { lastBf = bf; node.style.backdropFilter = bf; }
    };
    glassList.push(() => { if (lw) paint(); });
    glassBuilds.set(node, () => { clearTimeout(timer); timer = setTimeout(build, 80); });
    glassRO.observe(node);
    requestAnimationFrame(build);
    return node;
  }

  // ---------------------------------------------------------------- estrutura
  const root = el('div'); root.id = 'vt-root'; if (host.browser) root.classList.add('vt-browser');
  const bg = el('div', 'vt-bg');
  const artA = el('div', 'vt-artbg'), artB = el('div', 'vt-artbg b');
  const video = el('video'); video.id = 'vt-video'; video.muted = true; video.autoplay = true; video.playsInline = true; video.disablePictureInPicture = true;
  bg.append(artA, artB, video, el('div', 'vt-shade'));
  const glow = el('div', 'vt-glow');

  const drag = el('div', 'vt-drag');
  const lights = el('div', 'vt-lights');
  const lightBtn = (c, ic, fn, t) => { const b = el('button', 'vt-light ' + c); H(b).h = `<svg viewBox="0 0 10 10">${P[ic]}</svg>`; b.title = t; b.onclick = fn; return b; };
  lights.append(
    lightBtn('c', 'x', () => host.close?.(), 'Fechar'),
    lightBtn('m', 'minus', () => host.minimize?.(), 'Minimizar'),
    lightBtn('f', 'plus', () => host.toggleFullscreen?.(), 'Tela cheia (F11)'));

  const topRight = el('div', 'vt-topright');
  const loginPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(loginPill).h = icon('user') + '<span>Entrar no YouTube Music</span>';
  loginPill.style.display = 'none';
  loginPill.onclick = () => host.login?.();
  topRight.append(loginPill);

  const clock = el('div', 'vt-clock');
  const dateEl = el('div', 'vt-date'), timeEl = el('div', 'vt-time');
  clock.append(dateEl, timeEl);
  // Relógio de vidro de verdade: uma camada com o mesmo backdrop-filter da capa e da fila, recortada no formato
  // dos números (clipPath com <text>), e por cima o contorno de luz. O fundo aparece desfocado por dentro dos números.
  const timeGlass = el('div', 'vt-time-glass'), timeTxt = el('span', 'vt-time-txt'), timeBase = el('i', 'vt-time-base');
  const timeSpec = el('canvas', 'vt-time-spec'); // luz e sombra da curvatura do vidro (no lugar do contorno)
  timeEl.append(timeGlass, timeSpec, timeTxt, timeBase);
  const clkClip = document.createElementNS(NS, 'clipPath'); clkClip.id = 'vt-clk'; clkClip.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const clkText = document.createElementNS(NS, 'text'); clkClip.append(clkText); defs.append(clkClip);
  timeGlass.style.clipPath = 'url(#vt-clk)';
  function clockClip() {
    const cs = getComputedStyle(timeEl), fsz = parseFloat(cs.fontSize); if (!fsz) return;
    clkText.setAttribute('x', (timeTxt.offsetLeft - timeGlass.offsetLeft).toFixed(1));
    clkText.setAttribute('y', (timeBase.offsetTop - timeGlass.offsetTop).toFixed(1));
    clkText.style.cssText = 'font-family:' + cs.fontFamily + ';font-weight:' + cs.fontWeight + ';font-size:' + fsz + 'px;letter-spacing:' + cs.letterSpacing + ';font-variant-numeric:lining-nums';
    if (clkText.textContent !== timeTxt.textContent) clkText.textContent = timeTxt.textContent;
    clockLens(cs, fsz);
  }
  // Mesma lente dos painéis (feDisplacementMap), mas com o mapa desenhado no formato dos números:
  // perto da borda de cada número o fundo é "puxado" para dentro, como vidro grosso; no miolo passa quase limpo.
  const clkF = document.createElementNS(NS, 'filter'); clkF.id = 'vt-clk-lens'; clkF.setAttribute('color-interpolation-filters', 'sRGB');
  clkF.setAttribute('x', '0'); clkF.setAttribute('y', '0'); clkF.setAttribute('width', '100%'); clkF.setAttribute('height', '100%');
  const clkIm = document.createElementNS(NS, 'feImage'); clkIm.setAttribute('x', '0'); clkIm.setAttribute('y', '0'); clkIm.setAttribute('preserveAspectRatio', 'none'); clkIm.setAttribute('result', 'map');
  const clkDm = document.createElementNS(NS, 'feDisplacementMap'); clkDm.setAttribute('in', 'SourceGraphic'); clkDm.setAttribute('in2', 'map'); clkDm.setAttribute('xChannelSelector', 'R'); clkDm.setAttribute('yChannelSelector', 'G');
  clkF.append(clkIm, clkDm); defs.append(clkF);
  let clkKey = '';
  const clkPaint = () => { timeGlass.style.backdropFilter = 'url(#vt-clk-lens) blur(' + (1.6 * GT.blur).toFixed(1) + 'px) saturate(' + (1.9 * GT.sat).toFixed(2) + ') brightness(' + (1.12 * GT.bright).toFixed(2) + ')'; };
  glassList.push(() => { if (clkKey) clkPaint(); });
  function clockLens(cs, fsz) {
    const w = timeGlass.offsetWidth, h = timeGlass.offsetHeight, txt = timeTxt.textContent; if (!w || !h || !txt) return;
    const key = [w, h, txt, cs.fontWeight, document.fonts?.check?.(cs.fontWeight + ' ' + fsz + 'px "Vitral Clock"')].join('|');
    if (key === clkKey) return; clkKey = key;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const a = mk(), ax = a.getContext('2d', { willReadFrequently: true });
    ax.font = cs.fontWeight + ' ' + fsz + 'px ' + cs.fontFamily; ax.letterSpacing = cs.letterSpacing; ax.fillStyle = '#fff'; ax.textBaseline = 'alphabetic';
    ax.fillText(txt, timeTxt.offsetLeft - timeGlass.offsetLeft, timeBase.offsetTop - timeGlass.offsetTop);
    const b = mk(), bx = b.getContext('2d', { willReadFrequently: true });
    bx.filter = 'blur(' + Math.max(2, fsz * 0.03).toFixed(1) + 'px)'; bx.drawImage(a, 0, 0);
    const A = ax.getImageData(0, 0, w, h).data, B = bx.getImageData(0, 0, w, h).data;
    const out = ax.createImageData(w, h), d = out.data, at = (x, y) => B[(y * w + x) * 4 + 3];
    const sp = ax.createImageData(w, h), sd = sp.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let r = 128, g = 128;
      if (A[i + 3] > 8 && x > 1 && y > 1 && x < w - 2 && y < h - 2) {
        const gx = at(x + 2, y) - at(x - 2, y), gy = at(x, y + 2) - at(x, y - 2), l = Math.hypot(gx, gy);
        if (l > 1) { const t = Math.max(0, Math.min(1, 2.1 * (1 - B[i + 3] / 255))), m = t * t; r = 128 + (gx / l) * m * 127; g = 128 + (gy / l) * m * 127; // normal para fora = -gradiente
          // curvatura: a borda virada para a luz (cima-esquerda) clareia, a oposta escurece, e some suave para o miolo
          const s = ((gx / l) * 0.5 + (gy / l) * 0.86) * Math.pow(t, 1.5), k = A[i + 3] / 255;
          if (s > 0) { sd[i] = sd[i + 1] = sd[i + 2] = 255; sd[i + 3] = Math.min(255, s * 215 * k); } else { sd[i + 3] = Math.min(255, -s * 95 * k); }
        }
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = 128; d[i + 3] = 255;
    }
    timeSpec.width = w; timeSpec.height = h; timeSpec.getContext('2d').putImageData(sp, 0, 0);
    ax.putImageData(out, 0, 0);
    clkIm.setAttribute('width', w); clkIm.setAttribute('height', h); clkIm.setAttribute('href', a.toDataURL('image/png'));
    clkDm.setAttribute('scale', (fsz * 0.42).toFixed(0));
    clkPaint();
  }
  let clkResizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(clkResizeT);
    clkResizeT = setTimeout(() => { if (!document.hidden && !S.orig && cfg.clock) clockClip(); }, 120);
  });
  document.fonts?.ready?.then(() => { if (!document.hidden && !S.orig && cfg.clock) setTimeout(clockClip, 60); });

  const queue = glass(el('div', 'vt-queue vt-shadowed'), { blur: 4, scale: 90, bezel: 22, sat: 1.9, bright: 1.1 });
  const qHead = el('div', 'vt-qhead'); const qTitle = el('b', '', 'A seguir'); const qSub = el('span');
  qHead.append(qTitle, qSub);
  const qList = el('div', 'vt-qlist');
  queue.append(qHead, qList);

  const stage = el('div', 'vt-stage');
  const card = glass(el('div', 'vt-card'), { blur: 4, scale: 120, bezel: 26, sat: 1.9, bright: 1.1 });
  const art = el('div', 'vt-art');
  const note = el('div', 'vt-note'); H(note).h = icon('note');
  const artImgA = el('img'), artImgB = el('img');
  art.append(note, artImgA, artImgB);
  const titleEl = el('div', 'vt-title', 'Nada tocando'), artistEl = el('div', 'vt-artist', 'Escolha uma música');
  card.append(art, titleEl, artistEl);
  const lyrPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(lyrPill).h = icon('lyrics') + '<span>Letra</span>';
  const adPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(adPill).h = icon('next') + '<span>Pular anúncio</span>'; adPill.style.display = 'none';
  adPill.onclick = () => V.skipBtn?.click();
  stage.append(card, lyrPill, adPill);

  // Os clipes podem não oferecer o menu de créditos. A contraparte é a faixa oficial.
  const albumTracks = { 'g1-46Nu3HxQ': 'QVG6VY-PFGk', '_VRyoaNF9sk': 'e9LjL3XYoms' };
  const creditCache = new Map();
  let back = null;
  const flip = el('div', 'vt-flip');
  let leaveTimer;
  if (!SP) {
    back = glass(el('section', 'vt-card vt-credits'), { blur: 4, scale: 120, bezel: 26, sat: 1.9, bright: 1.1 }); // mesmo vidro da frente
    flip.tabIndex = 0;
    flip.setAttribute('role', 'button');
    flip.setAttribute('aria-label', 'Ver créditos da faixa');
    flip.setAttribute('aria-expanded', 'false');
    flip.append(card, back);
    stage.insertBefore(flip, lyrPill);
    back.setAttribute('aria-hidden', 'true');
    flip.onclick = () => setFlipped(!flip.classList.contains('vt-turned'));
    flip.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); flip.click(); }
    };
    flip.onpointerleave = () => { clearTimeout(leaveTimer); leaveTimer = setTimeout(() => setFlipped(false), 1200); };
    flip.onpointerenter = () => clearTimeout(leaveTimer);
  }
  function renderCredits(fields) {
    if (!back) return;
    const list = el('dl');
    for (const [label, value] of fields) if (value && label !== 'Título') list.append(el('dt', '', label), el('dd', '', value));
    back.replaceChildren(el('h2', '', fields.get('Título')), list);
  }
  async function setFlipped(open) {
    clearTimeout(leaveTimer);
    if (SP || !back) return;
    if (open && (!S.id || mp()?.classList.contains('ad-showing'))) return;
    flip.classList.toggle('vt-turned', open);
    flip.setAttribute('aria-expanded', String(open));
    flip.setAttribute('aria-label', open ? 'Voltar à capa' : 'Ver créditos da faixa');
    back.setAttribute('aria-hidden', String(!open));
    card.setAttribute('aria-hidden', String(open));
    if (!open) return;
    const id = S.id;
    const fields = new Map([['Título', S.title], ['Artista', S.artist]]);
    if (S.dur > 0) fields.set('Duração', fmt(S.dur));
    renderCredits(fields);
    if (!creditCache.has(id)) {
      if (creditCache.size >= 40) creditCache.delete(creditCache.keys().next().value);
      const result = readCredits(id, fields).catch(() => { creditCache.delete(id); return fields; });
      creditCache.set(id, result);
    }
    const info = await creditCache.get(id);
    if (id === S.id && flip.classList.contains('vt-turned')) renderCredits(info);
  }
  async function readCredits(id, fields) {
    const player = mp()?.getPlayerResponse?.();
    const micro = player?.microformat?.playerMicroformatRenderer || player?.microformat?.microformatDataRenderer;
    const description = player?.videoDetails?.shortDescription || (typeof micro?.description === 'string' ? micro.description : txt(micro?.description)) || '';
    for (const line of description.split('\n')) {
      const m = line.match(/^\s*(Released on|Release date|Record label|Label|Lyricist|Composer|Producer|Gravadora|Letrista|Compositor|Produtor)\s*:\s*(.+)/i);
      if (!m) continue;
      const labels = {'released on':'Lançamento','release date':'Lançamento','record label':'Gravadora',label:'Gravadora',lyricist:'Letrista',composer:'Compositor',producer:'Produtor'};
      const label = labels[m[1].toLowerCase()] || m[1];
      fields.set(label, [fields.get(label),m[2].trim()].filter(Boolean).join(', '));
    }
    if (micro?.publishDate) fields.set('Publicação no YouTube', micro.publishDate.slice(0, 10));
    async function panel(videoId) {
      const result = await api('/next', {videoId});
      const queue = findDeep(result.contents, n => n.playlistPanelRenderer)?.playlistPanelRenderer;
      const entries = (queue?.contents || []).flatMap(n => [n.playlistPanelVideoRenderer, n.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer]);
      const current = entries.find(n => n?.videoId === videoId);
      const wrapper = queue?.contents?.map(n => n.playlistPanelVideoWrapperRenderer)
        .find(n => n?.primaryRenderer?.playlistPanelVideoRenderer?.videoId === videoId);
      const pair = wrapper?.counterpart?.map(n => n.counterpartRenderer?.playlistPanelVideoRenderer)
        .find(n => n?.longBylineText?.runs?.some(r => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM'));
      return pair || current;
    }
    const item = await panel(id);
    const hasAlbum = item?.longBylineText?.runs?.some(r => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM');
    const track = !hasAlbum && albumTracks[id] ? await panel(albumTracks[id]) : item;
    const album = track?.longBylineText?.runs?.find(r => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM');
    const credits = findDeep(track?.menu, n => pageType(n) === 'MUSIC_PAGE_TYPE_TRACK_CREDITS');
    if (album) fields.set('Álbum', album.text);
    const requests = [];
    if (album) requests.push(api('/browse', album.navigationEndpoint.browseEndpoint).then(page => {
      const header = findDeep(page.contents, n => n.musicResponsiveHeaderRenderer)?.musicResponsiveHeaderRenderer;
      const year = header?.subtitle?.runs?.find(r => /^\d{4}$/.test(r.text))?.text;
      if (year && !fields.has('Lançamento')) fields.set('Ano do álbum', year);
    }));
    if (credits) requests.push(api('/browse', credits.browseEndpoint).then(page => {
      const dialog = findDeep(page.onResponseReceivedActions, n => n.dismissableDialogRenderer)?.dismissableDialogRenderer;
      for (const section of dialog?.sections || []) {
        const group = section.dismissableDialogContentSectionRenderer;
        const label = txt(group?.title), value = txt(group?.subtitle).replace(/\n/g, ', ');
        if (label && value) fields.set(label, value);
      }
    }));
    await Promise.allSettled(requests);
    return fields;
  }

  const lyrics = el('div', 'vt-lyrics'); const lyrCol = el('div', 'vt-lyr-col'); lyrics.append(lyrCol);

  const dock = glass(el('div', 'vt-dock vt-smoke'), { blur: 6, scale: 110, bezel: 30 });
  const srcBtn = el('button', 'vt-src'); H(srcBtn).h = icon('play'); srcBtn.title = 'Abrir o YouTube Music original';
  const bPrev = btn('', 'prev', 'Anterior'), bPlay = btn('big', 'play', 'Tocar / pausar (espaço)'), bNext = btn('', 'next', 'Próxima');
  const bShuf = btn('', 'shuffle', 'Embaralhar a fila'), bRep = btn('', 'repeat', 'Repetir');
  const now = el('div', 'vt-now'); const nowImg = el('img'); const nowTx = el('div'); const nowT = el('b', '', 'Nada tocando'); const nowA = el('span', '', 'Busque algo para ouvir');
  nowTx.append(nowT, nowA); const timeLbl = el('span', 'vt-timeLbl'); now.append(nowImg, nowTx, timeLbl);
  const bLike = btn('', 'heart', 'Gostei'), bLib = btn('', 'lib', 'Biblioteca'), bSearch = btn('', 'search', 'Buscar (Ctrl+K)'), bLyr = btn('', 'lyrics', 'Letra (L)');
  const vol = el('div', 'vt-vol'); const bVol = btn('', 'vol', 'Volume (M silencia)'); const volIn = el('input'); volIn.type = 'range'; volIn.min = 0; volIn.max = 100; vol.append(volIn, bVol);
  const bFull = btn('', 'full', 'Tela cheia (F11)');
  const seek = el('div', 'vt-seek'); const seekBar = el('i'); const seekFill = el('u'); seekBar.append(seekFill); const seekTip = el('span', 'vt-seek-tip'); seek.append(seekBar, seekTip);
  dock.append(srcBtn, bPrev, bPlay, bNext, bShuf, bRep, now, bLike, bLib, bSearch, bLyr, vol, bFull, seek);

  const search = glass(el('div', 'vt-search vt-smoke'), { blur: 8, scale: 70, bezel: 20 });
  H(search).h = icon('search');
  const input = el('input'); input.type = 'text'; input.placeholder = 'Buscar músicas, artistas, álbuns…'; input.spellcheck = false;
  search.append(input);
  const panel = glass(el('div', 'vt-panel vt-smoke'), { blur: 22, scale: 70, bezel: 26, bright: .98 });
  const pScroll = el('div', 'vt-pscroll'); panel.append(pScroll);

  const toastEl = glass(el('div', 'vt-toast vt-smoke'), { bezel: 14, scale: 40 });

  const origBar = glass(el('div', 'vt-origbar vt-smoke'), { bezel: 14, scale: 40, blur: 14 });
  const grip = el('div', 'grip', '⠿'); grip.title = 'Arraste para mover a janela';
  const backPill = el('button', 'vt-pill'); H(backPill).h = icon('back') + '<span>Voltar ao Vitral</span>';
  const oMin = btn('', 'minus', 'Minimizar'), oClose = btn('', 'x', 'Fechar');
  H(oMin).h = `<svg viewBox="0 0 10 10" style="fill:none;stroke:currentColor;stroke-width:1.300;stroke-linecap:round">${P.minus}</svg>`;
  H(oClose).h = `<svg viewBox="0 0 10 10" style="fill:none;stroke:currentColor;stroke-width:1.300;stroke-linecap:round">${P.x}</svg>`;
  oMin.onclick = () => host.minimize?.(); oClose.onclick = () => host.close?.();
  origBar.append(grip, backPill, oMin, oClose);

  const editLayer = el('div', 'vt-edit-layer');

  root.append(defs, bg, glow, editLayer, drag, lights, topRight, clock, queue, lyrics, stage, panel, search, dock, toastEl, origBar);
  (document.body || document.documentElement).append(root);

  let toastT = 0;
  const toast = (msg) => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); };

  // ---------------------------------------------------------------- YouTube Music por dentro
  const ytApp = () => $('ytmusic-app');
  const mp = () => { const p = $('#movie_player'); return p && typeof p.getVideoData === 'function' ? p : null; };
  const ytVideo = () => $('#movie_player video') || $('video.html5-main-video');
  const bar = () => $('ytmusic-player-bar');
  const loggedIn = () => !!window.ytcfg?.get?.('LOGGED_IN');
  const api = (path, body) => {
    const nm = ytApp()?.networkManager;
    if (!nm || typeof nm.fetch !== 'function') return Promise.reject(new Error('YTM API indisponível'));
    return nm.fetch(path, body);
  };
  const go = (endpoint) => {
    try {
      const app = ytApp();
      if (!app || typeof app.handleNavigateAction !== 'function') { toast('Player ainda carregando.'); return; }
      app.handleNavigateAction({ navigateAction: { endpoint } });
    } catch (e) { toast('Não consegui tocar isso.'); console.error('[vitral]', e); }
  };

  const txt = (o) => (o?.runs ? o.runs.map((r) => r.text).join('') : o?.simpleText || '');
  const thumbOf = (t, min = 220) => {
    const a = t?.musicThumbnailRenderer?.thumbnail?.thumbnails || t?.croppedSquareThumbnailRenderer?.thumbnail?.thumbnails || t?.thumbnail?.thumbnails || t?.thumbnails;
    if (!a?.length) return '';
    return (a.find((x) => (x.width || 0) >= min) || a[a.length - 1]).url;
  };
  const pageType = (ep) => ep?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType || '';
  const playOverlay = (o) => o?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint;

  function parseItem(n) {
    let m;
    if ((m = n.musicResponsiveListItemRenderer)) {
      const cols = (m.flexColumns || []).map((c) => c.musicResponsiveListItemFlexColumnRenderer?.text);
      const run0 = cols[0]?.runs?.[0]?.navigationEndpoint;
      const nav = m.navigationEndpoint;
      const open = nav?.browseEndpoint ? nav : run0?.browseEndpoint ? run0 : null;
      return {
        title: txt(cols[0]), sub: cols.slice(1).map(txt).filter(Boolean).join(' • '), thumb: thumbOf(m.thumbnail, 100),
        play: playOverlay(m.overlay) || (run0?.watchEndpoint ? run0 : nav?.watchEndpoint ? nav : null), open,
        dur: txt(m.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text), round: /ARTIST|USER_CHANNEL/.test(pageType(open)),
      };
    }
    if ((m = n.musicTwoRowItemRenderer)) {
      const nav = m.navigationEndpoint; const open = nav?.browseEndpoint ? nav : null;
      return { title: txt(m.title), sub: txt(m.subtitle), thumb: thumbOf(m.thumbnailRenderer),
        play: playOverlay(m.thumbnailOverlay) || (nav?.watchEndpoint || nav?.watchPlaylistEndpoint ? nav : null), open, round: /ARTIST|USER_CHANNEL/.test(pageType(open)) };
    }
    if ((m = n.musicCardShelfRenderer)) {
      const nav = m.title?.runs?.[0]?.navigationEndpoint; const open = nav?.browseEndpoint ? nav : null;
      const cmd = m.buttons?.[0]?.buttonRenderer?.command;
      return { title: txt(m.title), sub: txt(m.subtitle), thumb: thumbOf(m.thumbnail),
        play: nav?.watchEndpoint ? nav : playOverlay(m.thumbnailOverlay) || (cmd?.watchEndpoint || cmd?.watchPlaylistEndpoint ? cmd : null), open, round: /ARTIST|USER_CHANNEL/.test(pageType(open)) };
    }
    return null;
  }

  function parseSections(resp) {
    const secs = [];
    (function walk(n, sec) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x, sec); return; }
      let s = sec;
      const card = n.musicCardShelfRenderer;
      const shelf = n.musicShelfRenderer || n.musicCarouselShelfRenderer || n.musicPlaylistShelfRenderer || n.gridRenderer;
      if (card) { s = { title: txt(card.header?.musicCardShelfHeaderBasicRenderer?.title) || 'Melhor resultado', items: [] }; secs.push(s); }
      else if (shelf) {
        s = { title: txt(shelf.title) || txt(shelf.header?.musicCarouselShelfBasicHeaderRenderer?.title) || txt(shelf.header?.gridHeaderRenderer?.title) || '', items: [] };
        secs.push(s);
      }
      const it = parseItem(n);
      if (it) {
        if (it.title && (it.play || it.open)) {
          if (!s) { s = secs[secs.length - 1] || (secs.push({ title: '', items: [] }), secs[secs.length - 1]); }
          s.items.push(it);
        }
        if (card) walk(card.contents, s);
        return;
      }
      for (const k in n) walk(n[k], s);
    })(resp, null);
    return secs.filter((s) => s.items.length);
  }

  function findDeep(n, pred, depth = 0) {
    if (!n || typeof n !== 'object' || depth > 14) return null;
    if (pred(n)) return n;
    for (const k in n) { const r = findDeep(n[k], pred, depth + 1); if (r) return r; }
    return null;
  }

  // ---------------------------------------------------------------- faixa atual
  const S = { id: '', key: '', title: '', artist: '', art: '', playing: false, hasVideo: false, dur: 0, time: 0, atv: false, qualityFor: '', lyrOn: store.get('letra', true), orig: false };
  root.classList.toggle('vt-lyr-on', S.lyrOn);

  function loadImage(urls) {
    return new Promise((res) => {
      const list = urls.filter(Boolean);
      const run = (cors) => {
        let i = 0;
        const tryNext = () => {
          if (i >= list.length) return cors ? run(false) : res(null);
          const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.decoding = 'async';
          im.onload = () => { im.onload = im.onerror = null; im.naturalWidth > 130 ? res(im) : (i++, tryNext()); };
          im.onerror = () => { im.onload = im.onerror = null; i++; tryNext(); };
          im.src = list[i];
        };
        tryNext();
      };
      run(true);
    });
  }

  const accentCanvas = document.createElement('canvas');
  accentCanvas.width = accentCanvas.height = 28;
  const accentCtx = accentCanvas.getContext('2d', { willReadFrequently: true });
  const accentBins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  function accentFrom(im) {
    try {
      accentCtx.clearRect(0, 0, 28, 28);
      accentCtx.drawImage(im, 0, 0, 28, 28);
      const d = accentCtx.getImageData(0, 0, 28, 28).data;
      for (let k = 0; k < 12; k++) { const b = accentBins[k]; b.w = b.r = b.g = b.b = 0; }
      let total = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2, dl = mx - mn;
        if (dl < 0.08) continue;
        const s = dl / (1 - Math.abs(2 * l - 1) || 1); let hue = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; hue = (hue * 60 + 360) % 360;
        const w = s * s * Math.max(0, 1 - Math.abs(l - 0.52) * 1.6); const bin = accentBins[Math.floor(hue / 30) % 12];
        bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w; total += w;
      }
      let best = accentBins[0];
      for (let k = 1; k < 12; k++) if (accentBins[k].w > best.w) best = accentBins[k];
      if (total < 6 || best.w <= 0) return { ac: [225, 225, 235], acl: [245, 245, 250] };
      let r = best.r / best.w, g = best.g / best.w, b = best.b / best.w;
      // normaliza: bem saturado e claro o bastante para brilhar
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const mid = (mx + mn) / 2;
      const boost = (v) => mid + (v - mid) * 1.5; r = boost(r); g = boost(g); b = boost(b);
      const k = 0.92 / Math.max(r, g, b, 0.01); const cl = (v) => Math.round(Math.max(0, Math.min(1, v * k)) * 255);
      const ac = [cl(r), cl(g), cl(b)]; const acl = ac.map((v) => Math.round(v + (255 - v) * 0.45));
      return { ac, acl };
    } catch { return null; }
  }

  let artFlip = false, artToken = 0;
  async function setArt(urls) {
    const token = ++artToken;
    const im = await loadImage(urls);
    if (token !== artToken) return;
    if (!im) { artImgA.classList.remove('on'); artImgB.classList.remove('on'); artA.classList.remove('on'); artB.classList.remove('on'); nowImg.removeAttribute('src'); return; }
    const front = artFlip ? artImgA : artImgB, backI = artFlip ? artImgB : artImgA; artFlip = !artFlip;
    front.src = im.src; front.classList.add('on'); backI.classList.remove('on');
    nowImg.src = im.src;
    artA.style.backgroundImage = artB.style.backgroundImage = `url("${im.src.replace(/"/g, '\\"')}")`;
    artA.classList.add('on'); artB.classList.add('on');
    const col = accentFrom(im);
    if (col) { V.autoAc = col; applyAccent(); }
    stage.classList.remove('vt-pop'); void stage.offsetWidth; stage.classList.add('vt-pop');
  }

  function artCandidates(md, id) {
    const srcs = (md?.artwork || []).map((a) => a.src).filter(Boolean);
    const last = srcs[srcs.length - 1] || '';
    // capa de álbum (quadrada): pede a versão grande em vez da miniatura
    if (/googleusercontent\.com|ggpht\.com/.test(last)) return [last.replace(/=(w\d+-h\d+|s\d+)[^/]*$/, '=w1400-h1400-l95-rj'), last.replace(/=(w\d+-h\d+|s\d+)[^/]*$/, '=w800-h800-l90-rj'), last];
    // vídeo: tenta da maior miniatura para a menor (a "mqdefault" do site tem só 320 px)
    const th = (mp()?.getPlayerResponse?.()?.videoDetails?.thumbnail?.thumbnails || []).slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
    const yt = (n) => id && `https://i.ytimg.com/vi/${id}/${n}.jpg`;
    return [yt('maxresdefault'), th && th.width >= 1000 ? th.url : '', yt('hq720'), yt('sddefault'), th?.url, last, yt('hqdefault')];
  }

  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };

  // ---------------------------------------------------------------- vídeo de fundo + pulso do áudio
  let capSrc = null, capStream = null, actx = null, analyser = null, aSrc = null, freq = null;
  // Captura UMA vez por elemento de vídeo: o fluxo capturado acompanha sozinho as trocas de faixa.
  // Recriar a captura faz a imagem piscar, então só se refaz se o fundo ficar parado de verdade.
  let capFrames = -1, capStall = 0, capAudioT = 0;
  function ensureCapture() {
    const v = ytVideo(); if (!v) return;
    audioWatch();
    if (capSrc === v && video.srcObject === capStream) {
      if (!S.playing || !S.hasVideo || document.hidden) { capStall = 0; return; }
      const f = video.getVideoPlaybackQuality?.().totalVideoFrames ?? video.currentTime;
      if (f !== capFrames) { capFrames = f; capStall = 0; return; }
      if (++capStall < 10) return; // ~4 s tocando sem nenhum quadro novo
    }
    if (v.readyState < 2) return;
    try {
      const s = v.captureStream(); if (!s.getVideoTracks().length && !s.getAudioTracks().length) return;
      if (s.getVideoTracks().length) { video.srcObject = s; video.play().catch(() => {}); }
      capSrc = v; capStream = s; capStall = 0; capFrames = -1;
      s.onaddtrack = (e) => { if (e.track?.kind === 'audio') { clearTimeout(capAudioT); capAudioT = setTimeout(() => hookAudio(s), 300); } };
      hookAudio(s);
    } catch (e) { console.warn('[vitral] captura do vídeo falhou', e); }
  }
  function hookAudio(s) {
    try {
      const at = s.getAudioTracks().filter((t) => t.readyState === 'live').slice(0, 1); if (!at.length) return;
      if (!actx) { actx = new AudioContext(); analyser = actx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.6; freq = new Uint8Array(analyser.frequencyBinCount); }
      if (aSrc) { try { aSrc.disconnect(); } catch {} }
      aSrc = actx.createMediaStreamSource(new MediaStream(at)); aSrc.connect(analyser); // não liga na saída: só mede
      aTrack = at[0]; aSilent = 0;
      if (actx.state !== 'running') actx.resume().catch(() => {});
    } catch (e) { console.warn('[vitral] análise de áudio falhou', e); }
  }
  // Vigia da análise (a cada ~400 ms): o espectro parava quando a faixa de áudio capturada morria na troca
  // de música, quando o contexto de áudio ficava suspenso (criado sem gesto) ou quando a medição ficava muda.
  let aTrack = null, aSilent = 0;
  function audioWatch() {
    if (!capStream) return;
    if (actx && actx.state !== 'running') actx.resume().catch(() => {});
    const cur = capStream.getAudioTracks().find((t) => t.readyState === 'live');
    if (!cur) return;
    if (cur !== aTrack || !aSrc) return hookAudio(capStream);
    if (S.playing && !document.hidden && freq && actx.state === 'running') {
      let sum = 0; analyser.getByteFrequencyData(freq); for (let i = 0; i < freq.length; i++) sum += freq[i];
      const vol = mp()?.getVolume?.() ?? 100;
      if (sum === 0 && vol > 0 && !mp()?.isMuted?.()) { if (++aSilent >= 6) hookAudio(capStream); } else aSilent = 0;
    }
  }
  const audioGesture = () => { if (actx && actx.state !== 'running') actx.resume().catch(() => {}); };
  window.addEventListener('pointerdown', audioGesture, true); window.addEventListener('keydown', audioGesture, true);
  let beat = 0, avg = 0.3, lastGlowB = '', lastLyrB = '', lastSig = '', pulseSyncN = 0, pulseId = 0;
  function pulseNeeded() {
    if (document.hidden || S.orig) return false;
    const fx = cfg.glow ? cfg.glowFx : 'off';
    return S.playing || fx === 'respirar' || beat > 0.002;
  }
  function wakePulse() {
    if (!pulseId && pulseNeeded()) pulseId = requestAnimationFrame(pulse);
  }
  function pulse() {
    pulseId = 0;
    if (S.orig || document.hidden) return;
    let target = 0;
    if (analyser && S.playing) {
      analyser.getByteFrequencyData(freq);
      let b = 0; for (let i = 1; i < 7; i++) b += freq[i]; b /= 6 * 255;
      avg += (b - avg) * 0.02; target = Math.max(0, Math.min(1, (b - avg * 0.85) * 3.2));
    }
    beat += (target - beat) * (target > beat ? 0.5 : 0.12);
    if (!S.playing && beat <= 0.002) beat = 0;
    // efeito da luz da borda: pulso (grave), fixa, respirar; órbita e arco-íris somam um anel giratório; espectro desenha barras
    const fx = cfg.glow ? cfg.glowFx : 'off';
    const b = fx === 'fixa' || fx === 'espectro' ? 0.3 : fx === 'respirar' ? 0.5 + 0.5 * Math.sin(performance.now() / 900) : beat;
    if (fx !== 'off' && fx !== 'arco') {
      const bs = b.toFixed(3);
      if (bs !== lastGlowB) { lastGlowB = bs; glow.style.setProperty('--beat', bs); }
    }
    if (S.lyrOn && L.lines) {
      const lbs = beat.toFixed(3);
      if (lbs !== lastLyrB) { lastLyrB = lbs; lyrics.style.setProperty('--beat', lbs); }
    }
    pulseSyncN++;
    if (MEDIDOS[S.id]?.song && !SP) {
      if (cfg.editMode && analyser && S.playing) {
        let energy = 0;
        for (let i = 0; i < freq.length; i++) energy += freq[i];
        const sig = Math.min(1, beat * .6 + energy / (255 * freq.length) * .9).toFixed(3);
        if (sig !== lastSig) { lastSig = sig; lyrics.style.setProperty('--signal', sig); }
      }
      if (S.playing) syncLyrics();
    } else if (S.playing && S.lyrOn && L.lines) {
      if (SP ? (pulseSyncN % 5 === 0) : (pulseSyncN % 3 === 0)) syncLyrics();
    }
    if (fx === 'espectro') drawSpec();
    if (++ambiN % 6 === 0) ambiSample(); // ~10 vezes por segundo
    if (pulseNeeded()) pulseId = requestAnimationFrame(pulse);
  }
  const syncHidden = () => {
    const hidden = !!document.hidden;
    root.classList.toggle('vt-hidden', hidden);
    if (hidden) {
      if (pulseId) { cancelAnimationFrame(pulseId); pulseId = 0; }
    } else {
      lyrics.querySelectorAll('.vt-edit-rain, .vt-lyr-line.out').forEach((n) => n.remove());
      L.idx = -2;
      try { tick(); } catch {}
      tickClock(true);
      syncLyrics();
      wakePulse();
    }
  };
  document.addEventListener('visibilitychange', syncHidden);
  if (document.hidden) root.classList.add('vt-hidden');
  wakePulse();

  // ================================================================ MODO EDIT
  // Só reage à LETRA, na hora em que a palavra é cantada (mesmo relógio da letra na tela):
  //  1. palavra de direção (left, right, up, top, down...) sai da linha e aparece sozinha, grande, do lado que ela diz;
  //  2. marca (Nike, Ferrari, Gucci...) mostra a logo; se não houver logo, um desenho do tipo (tênis, carro, joia);
  //  3. alguns objetos concretos (tênis, carro, dinheiro, diamante, fogo, coração) mostram o desenho.
  // Nada aparece "sozinho" pelo som: sem palavra, sem efeito.
  const TRACK_ART = {
    helicopter: {
      sections: [[0, 'verse'], [24, 'hook'], [32, 'verse'], [41, 'bridge'], [44, 'hook'], [52, 'outro']],
      accents: 'hummer ticket vegetables decimals hundreds bag package riches dumb run porch sneakers puma hoodie money mercedes braids them opps pockets thin door lesbian helicopter helicopter spin flacko petey helicopter spin flacko petey check blue stripes puma strikes sweat breath time debt invented trend best helicopter spin flacko petey helicopter spin flacko petey helicopter spin flacko petey'.split(' '),
      motions: { intro: ['settle', .1], verse: ['cut', .32], hook: ['rotor', 1], bridge: ['settle', .22], outro: ['rotor', .55] },
    },
    franchise: {
      sections: [[0, 'intro'], [4, 'hook'], [8, 'verse'], [34, 'hook'], [38, 'bridge'], [47, 'verse'], [57, 'hook'], [62, 'outro']],
      accents: 'yeah yeahyeah mmmhmm _ tee hype wipe nikes cactis spike google hyphy incredible label chase spree face tee sprite flight hands rari cup million keep smoke nicely chain strings plane slime prime feisty napkin tee hype wipe nikes missin mississippi chippi spend beam saltfish kawasaki london fam slatt kodak rim athletic rock remedy utopia crosses phonin jackboys tee hype wipe checks checks light bangers system anunnaki bangers system mia'.split(' '),
      motions: { intro: ['settle', .12], verse: ['stamp', .42], hook: ['press', .95], bridge: ['cut', .65], outro: ['settle', .28] },
    },
  };
  function stageLine(box, idx, words) {
    const score = MEDIDOS[S.id];
    if (!cfg.editMode || cfg.lyricStyle !== 'edit' || !score?.song || !L.lines[idx]?.starts) return -1;
    const art = TRACK_ART[score.song];
    const part = art.sections.filter(([start]) => idx >= start).at(-1)[1];
    const [motion, weight] = art.motions[part];
    box.dataset.song = score.song;
    box.dataset.motion = motion;
    box.style.setProperty('--weight', weight);
    return words.findIndex(w => EditNLP.clean(w) === art.accents[idx]);
  }
  const drawing = path => '<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  const trackIcons = {
    tank: '<path d="M20 5h7c-1 10 11 10 10 0h7v11l5 7v20H15V23l5-7z"/>',
    verified: '<path d="m32 3 7 5 9 1 3 9 5 6-5 7-3 9-9 1-7 5-7-5-9-1-3-9-5-7 5-6 3-9 9-1zM21 25l7 6 15-16"/>',
    rock: '<path d="m8 35 9-21 18-7 17 10 5 21-29 4zM17 14l12 12 6-19m-6 19 23-9m-23 9-1 16"/>',
    rag: '<path d="m13 9 17 3 19-4 4 24-14 7-12-2-12 4-5-8 6-3zM17 21l11-3m2 11 13-5"/>',
    shoulder: '<path d="M7 38q1-12 13-15l7-4 2-11m8 0 2 12 10 4q9 3 9 14M12 38l2-7m37 0 2 7"/>',
    smoke: '<path d="M20 41c12-11-9-14 3-25m10 24c16-13-12-17 4-35m7 35c11-10-4-14 6-23"/>',
    judge: '<path d="m26 9 7-7 17 17-7 7zM18 17l7-7 17 17-7 7zm9 10L10 44l-5-5 17-17m17 14h15l4 7H34z"/>',
    devil: '<path d="M16 19 12 4l13 8q7-3 14 0L52 4l-4 15c4 12-4 23-16 25-12-2-20-13-16-25zM21 20l7 4m8 0 7-4m-18 12q7 7 14 0"/>',
    web: '<path d="M32 3v42M5 24h54M12 8l40 32M12 40 52 8M20 14q12 6 24 0-4 9 3 16-10 0-15 8-5-8-15-8 7-7 3-16z"/>',
    globe: '<circle cx="32" cy="24" r="20"/><ellipse cx="32" cy="24" rx="9" ry="20"/><path d="M12 24h40M16 13h32m-32 22h32"/>',
    hanger: '<path d="M27 12a5 5 0 1 1 9 3l-4 5v3l25 13q4 3-1 4H8q-5-1-1-4l25-13"/>',
    helicopter: '<path d="M5 26l20 1 6-10h12c8 0 16 8 16 14 0 4-4 6-10 6H31l-9-6-17-1zM40 17v-6M19 10h42M37 37l-2 5m14-5 2 5M25 42h28l5-3M4 21l4 7-4 6m39-17 1 11h12"/>',
    plane: '<path d="m30 18 1-12q1-5 4 0l2 12 23 13v4L37 29v8l7 5v2l-11-3-11 3v-2l7-5v-8L6 35v-4z"/>',
    chain: '<path d="m25 30-5 5a8 8 0 0 1-12-12l12-12a8 8 0 0 1 12 0m7 7 5-5a8 8 0 1 1 12 12L44 37a8 8 0 0 1-12 0M22 28l19-15"/>',
    watch: '<path d="m24 13 2-10h12l2 10m-16 22 2 10h12l2-10"/><circle cx="32" cy="24" r="13"/><path d="M32 16v9l6 3"/>',
    shirt: '<path d="m21 8-15 9 6 10 8-4v19h24V23l8 4 6-10-15-9c-4 9-17 9-22 0z"/>',
    hoodie: '<path d="M23 15q0-13 9-13t9 13l10 4 7 22-9 3-5-13v13H20V31l-5 13-9-3 7-22zM23 15l9 7 9-7m-13 9v8m8-8v8m-11 7 4-5h6l4 5"/>',
    ticket: '<path d="M6 10h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10zM41 13v3m0 5v3m0 5v5M14 18h18m-18 8h12"/>',
    box: '<path d="m8 14 24-10 24 10v24l-24 8-24-8zm0 0 24 9 24-9M32 23v22m-12-36 24 9v10"/>',
    vegetable: '<path d="M40 17C35 8 24 15 19 24L8 42l20-9c10-5 17-10 12-16zm-12 4 5 4m-14 3 4 3m17-16 6-12m-3 14 13-7m-12 10 12-1"/>',
    door: '<path d="M12 43h40M18 42V6h29v36M24 41V12l17-3v33m-5-16v2"/>',
    cup: '<path d="M14 13h33l-5 30H19zm32 5h5a6 6 0 0 1-1 12h-6M22 7h17"/>',
    camera: '<path d="M6 15h13l5-7h15l5 7h14v26H6z"/><circle cx="32" cy="27" r="9"/><path d="M48 20h5"/>',
    fish: '<path d="M8 24c11-18 31-19 43-4l9-7v23l-9-7C37 43 18 40 8 24zM23 13q10 11 0 22"/><circle cx="19" cy="22" r="1"/>',
    gate: '<path d="M5 42V8h6v34m42 0V8h6v34M12 16q10-9 20 0 10-9 20 0M12 35h40M20 16v19m12-20v27m12-26v19"/>',
    cross: '<path d="M27 4h10v12h13v9H37v20H27V25H14v-9h13z"/>',
    motorbike: '<circle cx="14" cy="34" r="9"/><circle cx="51" cy="34" r="9"/><path d="m14 34 11-17 10 17H14m19-19 8 1 10 18m-12-19-3-8h-7m-11 9h10"/>',
    pocket: '<path d="M13 9h38v22L32 43 13 31zm5 6h28m-28 5v8l14 9 14-9v-8"/>',
    church: '<path d="M8 42h48M14 41V25l18-12 18 12v16M32 13V2m-5 5h10M27 41V30a5 5 0 0 1 10 0v11"/>',
    drop: '<path d="M32 4C28 15 17 22 17 31a15 15 0 0 0 30 0C47 22 36 13 32 4z"/>',
    check: '<path d="M5 10h54v28H5zM11 17h19m-19 7h11m15 2 4 4 9-12"/>',
    napkin: '<path d="m10 37 29-30 15 33-44-3zm4-1 25-19-2 20"/>',
    string: '<path d="M6 33c13 1 10-24 24-22 13 1 9 31-2 26-8-4 6-15 14-12l16 5"/>',
    rim: '<ellipse cx="31" cy="15" rx="22" ry="6"/><path d="m12 18 7 23h24l7-23m-32 2 17 20m-6-19 16 14m-2-15-17 21m5-21-15 14"/>',
    light: '<path d="M22 30a14 14 0 1 1 20 0l-5 6H27zM27 40h10m-9 4h8"/>',
    can: '<rect x="20" y="4" width="23" height="40" rx="4"/><path d="M21 10h21m-20 26h19m-17-7 13-13"/>',
    fuel: '<path d="M8 42h29M12 42V7h21v35M16 12h13v11H16zm17 13h5q5 0 5 5v3a5 5 0 0 0 10 0V18l-8-9m3 5v7h5"/>',
    braid: '<path d="M26 4q-7 6 4 12t0 11q-10 6 1 12l3 5m4-40q7 6-4 12t0 11q10 6-1 12"/>',
    porch: '<path d="M5 19 31 6l28 13H5zm6 2v19m40-19v19M8 40h47m-14-5H21v-9h20zm-17-9v9m7-9v9"/>',
    face: '<path d="M18 17a14 14 0 0 1 28 0v10c0 10-9 16-14 16s-14-6-14-16zM24 21h3m10 0h3m-13 11q4 3 10 0"/>',
    hand: '<path d="M19 29V14q3-5 6 0v9-14q3-5 6 0v13-16q3-4 6 0v16-12q4-4 6 1v17l5-7q5-4 7 1L43 39q-4 5-12 5-9 0-13-8l-8-12q0-6 5-3z"/>',
    buggy: '<circle cx="15" cy="36" r="6"/><circle cx="48" cy="36" r="6"/><path d="M7 29h47v5M11 8h37l4 4H10m7 0 3 17m22-17 2 17m-18-7h9v7"/>',
    city: '<path d="M5 42h54M9 41V23h13V9h13v14h8V15h10v26m-26-26v3m0 5v3m-12 4v3m32-10v4m0 4v4"/>',
    phone: '<rect x="20" y="3" width="24" height="42" rx="4"/><path d="M27 8h10m-8 31h6"/>',
  };
  const songBrands = {
    'three stripes': ['adidas', 'sneaker'], 'wife beat': [null, 'tank'], 'blue check': [null, 'verified'],
    'spike lee': [null, 'diamond'], spike: [null, 'diamond'],
    hummer: [null, 'car'], rari: ['ferrari', 'car'], sprite: [null, 'cup'], cactis: [null, 'cup'], kawasaki: [null, 'motorbike'],
    scotts: null, kodak: null, strings: null, string: null, face: null, smoke: null, light: null, pop: null,
  };
  const songObjects = {
    helicopter: /^helicopters?$/, plane: /^(?:planes?|flights?)$/, chain: /^chains?$/, watch: /^watch(?:es)?$/,
    shirt: /^tees?$/, cup: /^(?:cups?|tea)$/, check: /^checks?$/, verified: /^verified$/, devil: /^devil$/,
  };
  const EDIT_ICONS = {
    ...Object.fromEntries(Object.entries(trackIcons).map(([name, path]) => [name, drawing(path)])),
    sneaker: '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 30V14c0-2 1.4-3.4 3.2-3 1.6 3.6 4.6 5.6 8.4 5.6 2.4 0 4.2-1 5.4-3.4L24 9c1-1.800 3.200-2.200 4.800-1L42 18.400l12.600 3.400C58.400 22.900 61 25.600 61 29v1"/><path d="M3 30h59v2.500c0 1.900-1.500 3.500-3.500 3.500h-52C4.600 36 3 34.400 3 32.500V30z" fill="currentColor" fill-opacity=".9"/><path d="M27 13.500l-3.600 3.600M31.500 16.600L28 20.200M36 19.800l-3.600 3.600"/><path d="M10 25c7 1.600 17 .800 25-3.400"/></svg>',
    car: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 24c0-3.400 2-5.600 5.400-6.200L16 16.500l7.600-7.300c1.300-1.300 3-2 4.800-2h10.200c2.200 0 4.300 1 5.700 2.700L49 16l7.300 1.300C59.600 18 61 20.200 61 23v3.500c0 .800-.700 1.500-1.500 1.500H54M3 24v2.500c0 .800.700 1.500 1.500 1.500H10M24 28h16"/><path d="M22 16h22M33 8v8"/><circle cx="17" cy="28" r="5.200" fill="currentColor" fill-opacity=".25"/><circle cx="47" cy="28" r="5.200" fill="currentColor" fill-opacity=".25"/></svg>',
    diamond: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7h24l9 12-21 23L3 19l9-12z" fill="currentColor" fill-opacity=".14"/><path d="M3 19h42M12 7l5 12 7 23 7-23 5-12M17 19l7-12 7 12"/></svg>',
    cash: '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="58" height="30" rx="4" fill="currentColor" fill-opacity=".14"/><circle cx="32" cy="20" r="8"/><path d="M32 15.500v9M34.600 17.300c-.600-.900-1.500-1.300-2.600-1.300-1.500 0-2.600.800-2.600 2s1 1.700 2.600 2c1.600.300 2.600.800 2.600 2s-1.100 2-2.600 2c-1.100 0-2-.400-2.600-1.300M11 12v16M53 12v16"/></svg>',
    flame: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M25 4c1 7-9 11-9 22a12 12 0 0 0 24 2c0-7-4-10-5-15-2 2-3 4-3 6-3-4-3-10-7-15z" fill="currentColor" fill-opacity=".18"/><path d="M24 44c-4 0-6.500-2.800-6.500-6.200 0-4 4-5.300 5-9.800 3.500 2.500 7 5.500 7 10 0 3.400-2.300 6-5.500 6z" fill="currentColor" fill-opacity=".5"/></svg>',
    heart: '<svg viewBox="0 0 48 48" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M24 41S6 29.500 6 17.500a10 10 0 0 1 18-6 10 10 0 0 1 18 6C42 29.500 24 41 24 41z"/></svg>',
  };

  // Logos oficiais verificadas (Wikimedia Commons Public Domain / CC0) para marcas ausentes no Simple Icons.
  const BRAND_SVGS = {
    gucci: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 936.15 150" fill="#fff"><g transform="matrix(1.33 0 0 -1.33 -526.63 571.5)"><g transform="matrix(4.46 0 0 4.46 -1369.4 -1486.1)"><g transform="translate(401.43 408.63)"><path d="m0 0c-1.24 2.00-2.04 4.71-2.04 7.34 0 2.58 0.67 5.01 1.86 7.11l0.13 0.24c1.19 2.39 3.87 4.02 6.49 4.02v3e-3c1.70 0 3.53-0.50 4.95-1.23 2.57-1.58 4.60-3.97 5.74-6.81v4.31c-5e-3 0.96-1.48 2.02-1.48 2.02-2.51 1.85-5.61 2.91-8.97 2.91-1.36 0-3.27-0.34-3.27-0.34-5.64-1.19-9.87-6.23-9.87-12.23 0-6.40 4.83-11.68 11.05-12.38 0 0 1.28-0.19 2.14-0.13 3.63 0 6.97 1.28 9.58 3.41l0.34 0.39c0.31 0.41 0.49 0.92 0.49 1.48v3.58c0 1.06 0.52 2.00 1.32 2.58h-6.68c0.79-0.58 1.32-1.52 1.32-2.58l0.04-3.35c0-0.66-0.26-1.27-0.70-1.71-0.54-0.60-2.64-1.67-2.64-1.67-1.01-0.54-2.17-0.85-3.40-0.85-2.78 0-5.22 1.57-6.42 3.89" fill="#fff"/></g><g transform="translate(469.51 416.04)"><path d="m0 0c0-6.00 4.22-10.92 9.87-12.11 0 0 1.90-0.35 3.27-0.34 3.35 1e-3 6.41 1.05 8.92 2.9 0 0 1.52 0.94 1.53 1.91l0.59 4.56c-1.73-4.30-4.65-5.92-6.34-6.89-1.41-0.73-3.24-1.26-4.95-1.26v4e-3c-2.61 0-5.28 1.49-6.48 3.88l-0.14 0.24c-1.18 2.10-1.87 4.52-1.87 7.11 0 2.58 0.68 5.01 1.87 7.11l0.13 0.23c1.19 2.39 3.87 4.02 6.49 4.02v2e-3c1.71 0 3.53-0.50 4.95-1.24 2.57-1.58 4.60-3.97 5.74-6.81v4.31c-6e-3 0.96-1.47 2.02-1.47 2.02-2.51 1.85-5.62 2.91-8.97 2.91-1.36 3e-3 -3.27-0.34-3.27-0.34-5.64-1.18-9.87-6.23-9.87-12.23" fill="#fff"/></g><g transform="translate(508.42 416.02)"><path d="m0 0c0-6.00 4.22-10.92 9.87-12.11 0 0 1.91-0.35 3.27-0.35 3.36 3e-3 6.41 1.05 8.92 2.90 0 0 1.53 0.94 1.53 1.91l0.59 4.55c-1.73-4.30-4.64-5.91-6.34-6.89-1.41-0.73-3.24-1.26-4.95-1.26-2.62 0-5.29 1.49-6.48 3.89l-0.14 0.24c-1.18 2.10-1.86 4.52-1.86 7.11 0 2.58 0.68 5.01 1.86 7.11l0.13 0.24c1.19 2.39 3.87 4.02 6.49 4.02v3e-3c1.70 0 3.53-0.50 4.95-1.24 2.57-1.58 4.60-3.97 5.74-6.81v4.31c-6e-3 0.96-1.47 2.02-1.47 2.02-2.51 1.84-5.61 2.91-8.98 2.91-1.36 3e-3 -3.27-0.34-3.27-0.34-5.64-1.19-9.87-6.23-9.87-12.24" fill="#fff"/></g><g transform="translate(552.15 427.53)"><path d="m0 0h-6.49c0.79-0.56 1.32-1.47 1.32-2.52v-18.96c0-1.01-0.49-1.92-1.25-2.48h6.36c-0.76 0.55-1.25 1.46-1.25 2.48v18.96c0 1.05 0.52 1.96 1.32 2.52" fill="#fff"/></g><g transform="translate(439.77 427.53)"><path d="m0 0h-6.49c0.79-0.56 1.32-1.50 1.32-2.55l-4e-3 -8e-3v-14.17c0.22-2.58 1.84-4.78 4.11-5.8l0.02-0.01c1.84-0.89 3.90-1.43 6.10-1.43 2.22 0 4.33 0.47 6.19 1.40l0.03 0.01c2.26 1.03 3.87 3.23 4.07 5.83v14.24c0 1.05 0.52 1.93 1.32 2.49h-3.79c0.79-0.56 1.32-1.44 1.32-2.49v-14.24l-4e-3 -0.04c-0.16-1.56-0.92-2.94-2.07-3.90l-0.05-0.05c-1.27-0.98-3.53-1.74-5.66-1.74-1.32 0-2.59 0.27-3.75 0.72l-0.12 0.04c-2.08 0.72-3.62 2.68-3.86 4.96l-3e-3 0.03v14.16l-3e-3 8e-3c0 1.04 0.53 1.99 1.32 2.55" fill="#fff"/></g></g></g></svg>',
    prada: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2279.41 353.7" fill="#fff"><path d="m41.37 353.67h-32c-2.67 0-9.35 0-9.35-4 0-2.65 1.34-4 5.34-5.34 29.37-9.35 36-25.35 36-48v-238.93c0-21.36-6.68-37.37-36-48-4 0-5.34-2.67-5.34-4 0-5.33 6.68-4 9.35-4h264.21c60.05 0 109.44 48 109.44 108.09s-49.39 108.03-109.44 108.03h-133.45v81.41c1.34 21.35 8 36 36 45.37 4 1.34 5.33 2.68 5.33 5.34 0 4-6.67 4-9.34 4h-130.75zm1969.8-129.45h62.72l-62.72-106.77-6.69-10.68-56 117.45zm0-224.19h42.71l178.81 315c5.35 8 12 16 20 20 6.67 5.35 14.67 6.7 21.34 9.35 2.68 1.35 5.34 2.69 5.34 5.35 0 4-6.67 4-9.35 4h-158.8c-2.66 0-10.69 0-10.69-4 0-2.66 2.68-4 5.37-5.35 8-2.65 13.32-6.66 16-14.66 2.68-9.36 0-14.67-6.67-26.71q-13.59-28.89-28-57.38h-149.47l-1.32 2.66c-1.35 5.35-12 24-20 44.05-10.66 21.35-14.67 26.68-12 37.36 1.35 8 8 12 16 14.67 2.69 1.35 4 2.69 4 5.34 0 4-6.69 4-9.35 4h-73.41c-2.66 0-9.35 0-9.35-4 0-2.65 1.35-4 5.34-5.34 6.69-2.66 14.67-4 21.35-9.35 8-4 14.69-12 20-20l9.35-20 101.43-212.26-14.7-25.36c-13.32-21.36-26.68-34.7-41.36-42.71-6.67-4-13.35-4-20-6.67-4-1.34-5.35-2.68-4-5.35 0-2.67 2.66-1.33 4-2.67h97.44v0zm-399 352.29h5.34c245.57 0 242.91-351 0-351h-201.51c-4 0-10.66-1.34-10.66 4 0 1.33 2.66 4 5.32 4 29.36 9.34 36 25.36 37.36 45.39v244.29c-1.32 21.34-8 36-37.36 45.36-2.66 1.35-5.32 2.69-5.32 5.35 0 4 6.67 4 10.66 4h129.45v-1.35h66.72zm0-325.62a68.36 68.36 0 0 1 68.09 68.06v162.82a68.35 68.35 0 0 1 -68.09 68.06h-66.77v-298.94zm-508.49 197.52h62.72l-62.72-106.77-6.68-10.68-56 117.45zm0-224.19h44l178.83 315c4 8 10.68 16 18.69 20 6.66 5.35 14.69 6.7 22.69 9.35 2.66 1.35 5.32 2.69 5.32 5.35 0 4-8 4-10.66 4h-158.75c-2.68 0-9.35 0-9.35-4 0-2.66 1.32-4 5.32-5.35 6.69-2.65 13.34-6.66 14.69-14.66 2.66-9.36 0-14.67-5.34-26.71-9.35-20-20-38.7-29.34-57.38h-149.51l-1.33 2.66c-1.33 5.35-10.68 24-20 44.05-9.34 21.35-14.67 26.68-12 37.36 2.67 8 8 12 16 14.67 2.66 1.35 5.33 2.69 5.33 5.34 0 4-6.67 4-10.66 4h-72.09c-2.67 0-10.68 0-10.68-4 0-2.65 2.67-4 5.34-5.34 8-2.66 14.68-4 22.7-9.35 6.66-4 14.68-12 18.67-20l9.34-20 102.77-212.26-14.66-25.36c-13.34-21.36-28-34.7-41.37-42.71-8-4-13.35-4-21.36-6.67-2.68-1.34-5.35-2.68-4-5.35s4-1.33 5.35-2.67h96.08zm-440.41 233.54c30.7 10.66 68.07 13.32 97.42 4l116.12 100.1 9.34 8a4.88 4.88 0 0 1 1.35 4c0 4-6.68 4-9.36 4h-122.77l-92.08-76.07-74.75-60.07v82.76c1.35 20 9.35 34.69 37.37 44 2.67 1.35 4 2.68 4 5.34 0 4-6.68 4-9.36 4h-161.47c-4 0-10.68 0-10.68-4 0-2.66 2.68-4 5.33-5.34 32-10.66 36-26.68 37.37-52v-230.89c-1.34-24-5.34-41.37-37.37-52-2.67 0-5.33-2.67-5.33-4 0-5.33 6.68-4 10.68-4h260.24a107.64 107.64 0 0 1 108.1 107.19v.9a107.65 107.65 0 0 1 -107.18 108.03h-85c4 8 13.34 10.68 21.34 14.69 2.68 0 4 1.36 6.68 1.36zm0-41.37h10.73c34.69 0 64.06-37.38 64.06-85.43-.06-46.71-29.42-84.07-64.06-84.07h-85.47v169.5zm-447.08-169.49h-76.06v169.5h88.09c36 0 64-37.38 64-85.43 0-46.7-28-84.07-64-84.07z"/></svg>',
    louisvuitton: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 815 980" fill="#fff"><g><path style="opacity:1;fill:#fff" d="M 599.07,6.2 C 667.63,6.2 736.2,6.19 804.76,6.21 C 804.8,21.65 804.68,37.1 804.83,52.55 C 787.41,53.31 769.6,55.26 753.56,62.55 C 737.29,69.86 723.65,83.16 716.63,99.63 C 633.26,295.61 549.95,491.61 466.67,687.63 C 465.23,690.85 464.07,694.18 462.39,697.29 C 432.57,696.94 402.74,697.24 372.92,697.13 C 359.76,670.98 346.81,644.72 333.54,618.63 C 318.33,659.39 303.03,700.11 287.82,740.86 C 386.19,740.87 484.56,740.86 582.93,740.87 C 600.94,741.11 619.49,740.36 636.34,733.32 C 664.34,722.07 686.63,700.33 704.77,676.76 C 726.67,648.2 743.29,616.05 758.1,583.38 C 774.71,583.24 791.31,583.43 807.91,583.4 C 776.43,650.64 744.79,717.82 713.03,784.93 C 486.35,784.94 259.68,784.93 33,784.93 C 38.52,770.52 43.77,755.99 49.69,741.73 C 50.05,740.26 51.88,740.63 52.99,740.49 C 81.29,740.28 109.78,739.18 137.55,733.29 C 152,729.9 166.95,725.38 178.07,715.06 C 183.95,709.45 185.78,701.26 187.73,693.7 C 214.5,622.06 241.31,550.43 268.1,478.8 C 211.48,358.16 154.67,237.59 98.02,116.96 C 93.46,106.41 87.44,95.96 77.97,89.09 C 58.37,74.41 32.9,72.55 9.3,71.61 C 9.28,54.32 9.3,37.04 9.29,19.75 C 88.88,19.72 168.46,19.73 248.05,19.74 C 248.06,37.03 248.07,54.32 248.04,71.61 C 237.67,72.27 226.66,72.1 217.27,77.23 C 212.61,79.43 209.87,84.97 211.07,90.01 C 212.54,98.26 219.06,104.15 222.36,111.6 C 255.97,183.99 289.58,256.39 323.29,328.75 C 340.18,281.52 357.07,234.3 374.03,187.1 C 376.52,180.54 377.4,172.96 374.56,166.36 C 372.33,161.15 367.27,157.93 362.28,155.76 C 352.58,151.76 341.92,151.8 331.64,151.06 C 336.89,136.47 342.17,121.88 347.61,107.37 C 348.87,106.56 350.62,107.18 352.07,106.98 C 432.82,107.03 513.58,106.98 594.34,107.01 C 588.76,121.67 583.21,136.33 577.69,151.01 C 558.24,151.91 538.19,152.4 519.95,160 C 511.59,163.5 503.68,168.85 498.74,176.59 C 495.31,182.26 493.18,188.59 490.88,194.77 C 457.14,286.79 423.09,378.69 389.73,470.85 C 408.21,512.62 427.47,554.03 446.32,595.63 C 514.77,433.99 583.2,272.33 651.73,110.72 C 656.35,101 663.87,92.13 664.46,80.95 C 665.03,72.2 658.54,64.65 651.02,61.06 C 634.81,53.58 616.59,53.21 599.07,52.58 C 599.05,37.12 599.05,21.66 599.07,6.2 z" /><path style="opacity:1;fill:#fff" d="M 723.54,876.54 C 745.15,898.92 766.59,921.45 787.99,944.02 C 787.96,923.04 788.08,902.05 788.06,881.07 C 791.76,881.08 795.46,881.04 799.17,880.99 C 799.18,910.94 799.18,940.9 799.17,970.85 C 777.54,948.58 756.23,926.01 734.71,903.63 C 734.74,924.74 734.66,945.86 734.65,966.98 C 730.94,967.01 727.24,967 723.54,967 C 723.53,936.84 723.52,906.69 723.54,876.54 z" /><path style="opacity:1;fill:#fff" d="M 94.45,879.62 C 118.26,875.96 143.45,894.6 145.57,918.88 C 147.57,932.77 142.18,947.25 132.01,956.82 C 115.29,973.18 85.22,972.88 68.99,955.94 C 60.22,947.44 55.22,935.19 55.75,922.96 C 55.99,901.68 73.58,882.67 94.45,879.62 M 94.46,890.62 C 80.6,892.88 69.32,905.05 67.38,918.84 C 64.74,934.51 74.41,951.37 89.54,956.49 C 102.78,961.49 118.89,956.78 127.39,945.48 C 138.38,931.69 136.52,909.44 123,897.99 C 115.4,891.08 104.41,888.8 94.46,890.62 z" /><path style="opacity:1;fill:#fff" d="M 266.39,884.25 C 278.59,875.09 298.52,878.88 305.56,892.72 C 302.62,894.38 299.68,896.05 296.74,897.71 C 291.45,889.44 278.56,887.42 271.45,894.44 C 268.44,896.64 268.77,900.67 269.09,903.98 C 269.95,908.3 274.55,910.13 277.94,912.16 C 286.68,916.76 297.18,919.41 303.32,927.75 C 310.17,937.06 309.04,950.92 301.57,959.54 C 293.76,968.99 279.48,971.29 268.56,966.34 C 260.18,962.2 255,953.45 253.32,944.48 C 257.07,943.59 260.84,942.77 264.6,941.93 C 264.98,950.11 271.33,958.38 279.97,958.53 C 291.63,959.8 300.9,944.64 294.11,934.97 C 286.86,925.1 272.88,924.96 264.54,916.43 C 254.72,908.4 255.71,891.09 266.39,884.25 z" /><path style="opacity:1;fill:#fff" d="M 664.46,879.56 C 680.06,877.61 696.18,884.81 705.76,897.15 C 719.57,914.43 717.36,942 700.97,956.86 C 691.61,966.11 677.85,969.92 664.93,968.55 C 652.16,967.71 640.21,960.55 632.84,950.19 C 624.9,939.14 622.84,924.37 626.6,911.38 C 631.51,894.55 647.17,881.76 664.46,879.56 M 662.55,890.77 C 645.35,893.7 633.05,912.02 636.07,929.06 C 637.98,945.45 653.53,958.79 669.98,958.48 C 681.2,958.67 691.9,952.31 697.95,943.01 C 707.14,929.69 704.72,910.01 692.88,899.05 C 685.13,891.2 673.16,888.55 662.55,890.77 z" /><path style="opacity:1;fill:#fff" d="M 18.23,881.01 C 21.78,880.99 25.33,880.99 28.88,881.01 C 28.89,906.4 28.87,931.8 28.89,957.19 C 37.71,957.21 46.52,957.19 55.34,957.2 C 55.36,960.46 55.36,963.72 55.35,966.99 C 42.97,967 30.6,967.01 18.23,966.99 C 18.24,938.33 18.24,909.67 18.23,881.01 z" /><path style="opacity:1;fill:#fff" d="M 154.18,881.08 C 157.94,881.05 161.7,881.06 165.47,881.07 C 165.5,897.99 165.42,914.92 165.51,931.84 C 165.68,939.28 166.6,947.46 171.86,953.19 C 180.23,961.4 196.67,960.23 202.51,949.59 C 205.46,944.59 206.32,938.67 206.24,932.95 C 206.17,915.66 206.17,898.37 206.18,881.07 C 209.94,881.05 213.7,881.06 217.46,881.07 C 217.46,898.72 217.5,916.37 217.45,934.02 C 217.47,942.03 216.08,950.5 210.96,956.94 C 199.95,972.19 174.43,973.06 162.37,958.65 C 156.64,952.65 154.28,944.19 154.2,936.05 C 154.15,917.73 154.19,899.4 154.18,881.08 z" /><path style="opacity:1;fill:#fff" d="M 231.35,881.02 C 235.05,880.98 238.76,880.99 242.47,881.01 C 242.47,909.67 242.48,938.33 242.46,967 C 238.76,967 235.05,967.01 231.34,966.98 C 231.36,938.33 231.36,909.67 231.35,881.02 z" /><path style="opacity:1;fill:#fff" d="M 342.7,881.09 C 346.77,880.98 350.86,880.98 354.94,881 C 363.48,901.9 371.89,922.85 380.28,943.81 C 388.65,922.92 397.26,902.13 405.44,881.17 C 409.63,880.82 413.83,881.06 418.03,881 C 405.54,911.41 393,941.8 380.4,972.16 C 367.58,941.91 355.22,911.46 342.7,881.09 z" /><path style="opacity:1;fill:#fff" d="M 423.12,880.99 C 426.82,881.04 430.52,881.08 434.23,881.07 C 434.36,897.73 434.21,914.4 434.35,931.06 C 434.61,938.97 435.22,947.94 441.26,953.8 C 448.23,959.77 459.33,960.14 466.77,954.83 C 471.1,951.75 473.48,946.63 474.42,941.53 C 475.9,932.75 475.37,923.82 475.47,914.96 C 475.53,903.67 475.54,892.38 475.52,881.09 C 479.08,881.05 482.65,881.06 486.22,881.07 C 486.38,896.73 486.25,912.38 486.29,928.04 C 486.54,937.75 486.23,948.29 480.32,956.49 C 469.97,971.42 446.15,973.03 433.05,960.9 C 426.5,954.84 423.21,945.9 423.16,937.08 C 423.06,918.38 423.14,899.69 423.12,880.99 z" /><path style="opacity:1;fill:#fff" d="M 500.18,881.07 C 504.04,881.08 507.9,881.04 511.77,881 C 511.77,909.66 511.76,938.32 511.77,966.99 C 507.88,967 504,967 500.12,966.99 C 500.08,938.35 500.21,909.71 500.18,881.07 z" /><path style="opacity:1;fill:#fff" d="M 518.71,881.07 C 553.38,881.1 588.04,881.01 622.71,881.02 C 622.7,884.45 622.7,887.88 622.71,891.32 C 616.06,891.35 609.42,891.32 602.78,891.33 C 602.75,916.55 602.77,941.77 602.77,966.99 C 598.9,967 595.04,967 591.17,966.99 C 591.15,941.77 591.24,916.55 591.13,891.33 C 577.52,891.35 563.91,891.32 550.3,891.34 C 550.28,916.56 550.3,941.77 550.29,966.99 C 546.74,967 543.19,967 539.65,966.99 C 539.64,941.77 539.66,916.56 539.64,891.34 C 532.66,891.32 525.69,891.35 518.71,891.32 C 518.7,887.9 518.7,884.48 518.71,881.07 z" /></g></svg>',
    balenciaga: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 923.22 95.2" fill="#fff"><defs /><g transform="translate(327.32,-141.90)"><path d="m -182.64,165.69 15.36,32.81 -30.83,0 15.36,-32.81 0.10,0 z m -21.77,47.07 43.54,0 8.17,17.57 17.90,0 -39.67,-81.66 -16.13,0 -39.67,81.66 17.67,0 8.17,-17.57 z m 544.01,-47.07 15.36,32.81 -30.83,0 15.36,-32.81 0.11,0 z m -21.77,47.07 43.53,0 8.17,17.57 17.90,0 -39.67,-81.66 -16.13,0 -39.66,81.66 17.67,0 8.17,-17.57 z M 155.73,189.33 c 0,24.97 18.45,42.76 45.41,42.76 17.57,0 27.07,-6.52 35.36,-13.36 l -9.17,-11.94 c -5.63,4.31 -13.59,10.27 -25.85,10.27 -17.01,0 -28.51,-11.37 -28.51,-27.73 0,-16.35 11.38,-27.40 27.84,-27.40 11.05,0 18.34,3.53 24.42,8.61 l 9.06,-12.04 c -8.50,-7.07 -18.45,-11.60 -33.48,-11.60 -25.85,0 -45.08,17.68 -45.08,42.43 m 320.79,-31.49 c -9.83,-7.07 -18.89,-10.94 -34.03,-10.94 -26.30,0 -45.63,17.46 -45.63,42.43 0,25.08 18.89,42.76 45.63,42.76 17.02,0 28.73,-5.74 38.45,-14.69 l 0,-31.38 -39.56,0 0,13.92 24.08,0 0,10.82 c -3.42,2.76 -10.49,6.63 -22.53,6.63 -17.12,0 -29.06,-11.71 -29.06,-28.07 0,-16.35 12.04,-27.51 28.62,-27.51 11.49,0 19.00,3.76 24.97,8.07 l 9.06,-12.04 z m -750.33,37.01 c 3.97,0 6.74,0.55 9.06,2.32 2.21,1.66 3.75,4.31 3.75,7.95 0,3.64 -1.54,6.40 -3.75,8.07 -2.31,1.76 -5.08,2.20 -9.06,2.20 l -32.37,0 0,-20.55 32.37,0 z m -3.20,-31.27 c 4.64,0 7.07,0.88 8.73,2.43 1.54,1.66 2.43,3.76 2.43,6.07 0,2.32 -0.88,4.42 -2.43,6.07 -1.65,1.54 -4.08,2.43 -8.73,2.43 l -29.17,0 0,-17.01 29.17,0 z m 238.47,66.74 68.95,0 0,-14.91 -52.81,0 0,-20.55 39.55,0 0,-14.25 -39.55,0 0,-17.01 50.61,0 0,-14.91 -66.74,0 0,81.66 z m 581.59,-64.64 15.35,32.81 -30.83,0 15.36,-32.81 0.11,0 z m -21.77,47.07 43.53,0 8.17,17.57 17.90,0 -39.67,-81.66 -16.13,0 -39.67,81.66 17.68,0 8.17,-17.57 z m -247.98,-64.09 -16.13,0 0,81.66 16.13,0 0,-81.66 z m -334.16,66.74 -39.11,0 0,-66.74 -16.13,0 0,81.66 55.25,0 0,-14.91 z m 132.38,-9.83 c 0,-17.34 -0.77,-32.59 -0.77,-32.59 l 0.22,0 c 0,0 7.51,10.71 21.21,27.62 l 24.09,29.72 15.80,0 0,-81.66 -16.13,0 0,25.19 c 0,17.34 0.66,32.71 0.66,32.71 l -0.21,0 c 0,0 -7.51,-10.71 -21.11,-27.74 l -24.08,-30.16 -15.80,0 0,81.66 16.13,0 0,-24.75 z m -344.23,24.75 c 9.28,0 14.91,-1.98 19.34,-5.41 5.85,-4.53 9.50,-11.60 9.50,-20.11 0,-12.04 -7.95,-18.45 -14.58,-20.11 l 0,-0.21 c 6.30,-2.87 9.72,-9.39 9.72,-15.80 0,-7.29 -2.87,-12.37 -7.40,-15.57 -4.42,-3.09 -10.38,-4.42 -20.77,-4.42 l -45.41,0 0,81.66 49.61,0 z" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /></g></svg>',
    cartier: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-21.52 -21.52 2622.27 760.4" fill="#fff"><defs /><path d="M 545.84,0.00 C 523.79,-0.05 499.16,2.51 472.44,9.31 C 472.44,9.31 335.44,43.31 184.44,184.31 C 184.44,184.31 112.44,257.31 61.44,351.31 C 61.44,351.31 8.44,449.31 0.44,531.31 C 0.44,531.31 -7.55,623.31 44.44,670.31 C 44.44,670.31 104.44,725.31 235.44,714.31 C 235.44,714.31 317.44,704.31 406.44,648.31 C 406.44,648.31 449.44,620.31 477.44,594.31 C 477.44,594.31 464.44,641.31 483.44,675.31 C 483.44,675.31 501.44,707.31 542.44,714.31 C 542.44,714.31 572.44,720.31 615.44,704.31 C 615.44,704.31 642.44,692.31 660.44,683.31 C 660.44,683.31 697.44,663.31 733.44,635.31 C 733.44,635.31 726.44,663.31 742.44,687.31 C 742.44,687.31 761.44,714.31 796.44,717.31 C 796.44,717.31 890.44,724.31 1021.44,563.31 L 929.44,711.31 L 1013.44,710.31 L 1086.44,584.31 C 1086.44,584.31 1162.44,454.31 1178.44,438.31 C 1178.44,438.31 1217.44,386.31 1276.44,374.31 L 1315.44,377.31 C 1315.44,377.31 1331.44,385.31 1331.44,403.31 L 1302.44,398.31 C 1302.44,398.31 1285.44,400.31 1276.44,418.31 C 1276.44,418.31 1268.44,435.31 1272.44,452.31 C 1272.44,452.31 1277.44,466.31 1290.44,471.31 L 1299.44,474.31 L 1328.44,470.31 C 1328.44,470.31 1379.44,451.31 1449.44,363.31 L 1433.44,392.31 L 1374.44,493.31 L 1305.44,615.31 C 1305.44,615.31 1285.44,655.31 1294.44,679.31 C 1294.44,679.31 1303.44,702.31 1333.44,708.31 L 1398.44,703.31 C 1398.44,703.31 1435.44,692.31 1465.44,666.31 L 1508.44,631.31 C 1508.44,631.31 1560.44,587.31 1607.44,535.31 L 1604.44,539.31 C 1604.44,539.31 1563.44,614.31 1556.44,639.31 C 1556.44,639.31 1540.44,692.31 1577.44,713.31 L 1619.44,717.31 C 1619.44,717.31 1654.44,712.31 1689.44,687.31 L 1746.44,638.31 C 1746.44,638.31 1795.44,592.31 1821.44,559.31 C 1821.44,559.31 1808.44,589.31 1805.44,611.31 C 1805.44,611.31 1795.44,681.31 1860.44,709.31 L 1921.44,714.31 C 1921.44,714.31 1945.44,712.31 1982.44,699.31 C 1982.44,699.31 2068.44,671.31 2189.44,560.31 C 2189.44,560.31 2250.44,504.31 2293.44,454.31 L 2141.44,709.31 L 2216.44,709.31 L 2272.44,615.31 L 2344.44,498.31 C 2344.44,498.31 2385.44,433.31 2460.44,391.31 C 2460.44,391.31 2490.44,373.31 2513.44,369.31 C 2513.44,369.31 2537.44,364.31 2542.44,376.31 C 2542.44,376.31 2508.44,369.31 2500.44,404.31 C 2500.44,404.31 2492.44,439.31 2520.44,450.31 C 2520.44,450.31 2541.44,457.31 2558.44,445.31 C 2558.44,445.31 2573.44,434.31 2578.44,413.31 C 2578.44,413.31 2582.44,392.31 2572.44,377.31 C 2572.44,377.31 2560.44,359.31 2532.44,357.31 C 2532.44,357.31 2501.44,356.31 2439.44,397.31 C 2439.44,397.31 2393.44,427.31 2374.44,446.31 L 2425.44,359.31 L 2349.44,359.31 C 2349.44,359.31 2277.44,481.31 2150.44,586.31 C 2150.44,586.31 2026.44,687.31 1956.44,690.31 C 1956.44,690.31 1888.44,695.31 1881.44,643.31 C 1881.44,643.31 1877.44,612.31 1895.44,568.31 C 1895.44,568.31 1937.44,572.31 1993.44,554.31 C 1993.44,554.31 2046.44,537.31 2090.44,507.31 C 2090.44,507.31 2137.44,475.31 2154.44,441.31 C 2154.44,441.31 2174.44,403.31 2151.44,371.31 C 2151.44,371.31 2109.44,330.31 2018.44,368.31 C 2018.44,368.31 1924.44,407.31 1854.44,500.31 L 1836.44,527.31 L 1834.44,530.31 L 1784.44,588.31 L 1733.44,639.31 C 1733.44,639.31 1671.44,700.31 1640.44,682.31 C 1640.44,682.31 1628.44,674.31 1628.44,655.31 C 1628.44,655.31 1628.44,636.31 1642.44,613.31 L 1787.44,361.31 L 1722.44,361.31 C 1722.44,361.31 1686.44,420.31 1644.44,476.31 C 1644.44,476.31 1562.44,585.31 1473.44,648.31 C 1473.44,648.31 1412.44,695.31 1378.44,679.31 C 1378.44,679.31 1363.44,672.31 1364.44,653.31 C 1364.44,653.31 1365.44,632.31 1385.44,603.31 L 1527.44,361.31 L 1606.44,360.31 L 1616.44,350.31 L 1536.44,350.31 L 1621.44,199.31 L 1549.44,200.31 C 1549.44,200.31 1499.44,285.31 1461.44,336.31 C 1461.44,336.31 1391.44,428.31 1333.44,453.31 C 1333.44,453.31 1343.44,440.31 1344.44,420.31 L 1343.44,404.31 C 1343.44,404.31 1339.44,383.31 1319.44,373.31 L 1301.44,368.31 L 1267.44,371.31 C 1267.44,371.31 1227.44,380.31 1190.44,412.31 L 1221.44,360.31 L 1149.44,360.31 C 1149.44,360.31 1084.44,476.31 999.44,575.31 C 999.44,575.31 888.44,703.31 827.44,688.31 C 827.44,688.31 809.44,679.31 808.44,657.31 C 808.44,657.31 808.44,635.31 827.44,604.31 L 972.44,359.31 L 900.44,360.31 L 877.44,400.31 L 862.44,429.31 C 862.44,429.31 865.44,420.31 862.44,401.31 C 862.44,401.31 856.44,356.31 813.44,347.31 L 779.44,344.31 C 779.44,344.31 693.44,343.31 595.44,429.31 C 595.44,429.31 528.44,489.31 477.44,580.31 C 477.44,580.31 375.44,675.31 267.44,696.31 C 267.44,696.31 171.44,716.31 130.44,673.31 C 130.44,673.31 85.44,627.31 85.44,547.31 C 85.44,547.31 86.44,452.31 154.44,323.31 C 154.44,323.31 226.44,217.31 270.44,169.31 C 270.44,169.31 382.44,46.31 498.44,15.31 C 498.44,15.31 593.44,-9.68 646.44,33.31 C 646.44,33.31 691.44,70.31 695.44,145.31 L 721.44,101.31 C 721.44,101.31 754.44,49.31 783.44,19.31 C 783.44,19.31 756.44,31.31 723.44,35.31 C 723.44,35.31 682.44,40.31 662.44,28.31 C 662.44,28.31 617.89,0.17 545.84,0.00 z M 790.06,353.37 C 819.36,353.52 834.44,367.31 834.44,367.31 C 869.44,399.31 841.44,459.31 841.44,459.31 C 787.44,571.31 708.44,639.31 708.44,639.31 L 660.44,673.31 C 585.44,710.31 553.44,684.31 553.44,684.31 C 527.44,662.31 538.44,612.31 538.44,612.31 C 545.44,578.31 573.44,529.31 573.44,529.31 L 627.44,450.31 C 676.44,396.31 732.44,368.31 732.44,368.31 C 755.47,356.96 774.72,353.29 790.06,353.37 z M 2076.47,362.18 C 2077.47,362.17 2078.47,362.21 2079.44,362.31 C 2079.44,362.31 2095.44,364.31 2102.44,372.31 C 2102.44,372.31 2109.44,382.31 2107.44,402.31 C 2107.44,402.31 2102.44,455.31 2043.44,505.31 C 2043.44,505.31 1976.44,562.31 1898.44,560.31 L 1913.44,529.31 C 1913.44,529.31 1947.44,463.31 1997.44,412.31 C 1997.44,412.31 2045.29,362.56 2076.47,362.18 z" style="fill:#fff;stroke:none" /><path d="M 1772.44,250.30 C 1772.44,250.30 1772.44,263.30 1782.44,273.30 C 1782.44,273.30 1791.44,282.30 1805.44,282.30 C 1805.44,282.30 1818.44,282.30 1827.44,273.30 C 1827.44,273.30 1836.44,263.30 1836.44,250.30 L 1827.44,227.30 C 1827.44,227.30 1817.44,218.30 1805.44,218.30 C 1805.44,218.30 1791.44,218.30 1782.44,227.30 C 1782.44,227.30 1772.44,236.30 1772.44,250.30" style="fill:#fff;stroke:none" /></svg>',
    fendi: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 243.6" fill="#fff"><g transform="translate(-12.73,-235.78)" /><g transform="matrix(0.50,0,0,0.50,-3.87,-0.80)"><path d="m 331.02,5.96 c 26,0.11 51.99,-0.01 77.99,0.06 9.43,0.65 18.89,0.03 28.33,0.38 -0.45,8.43 -0.32,16.86 -0.32,25.3 -26.26,0 -52.52,-0.06 -78.78,0.03 -0.01,12.59 0.03,25.19 -0.01,37.79 14.74,0.01 29.48,0.07 44.21,-0.04 0.07,8.05 -0.03,16.1 0.07,24.15 -14.75,0.18 -29.51,-0.05 -44.26,0.11 0.05,31.72 -0.14,63.43 0.1,95.14 -9.23,0.2 -18.46,0.2 -27.69,0.01 0.3,-26.96 -0.25,-53.93 0.34,-80.88 0,-34.02 -0.05,-68.04 0.02,-102.05 z" style="fill:#fff" /><path d="m 446.7,6.03 c 9.2,-0.02 18.4,-0.1 27.6,0.04 -0.24,24.32 0.26,48.66 -0.31,72.97 0.02,28.67 0,57.33 0.01,86 -0.04,7.99 0.17,15.99 -0.35,23.97 -14.89,0.22 -29.76,-0.47 -44.64,-0.31 -20.4,0.02 -40.79,-0.04 -61.18,0.04 0.01,-8.48 0.29,-16.96 0.18,-25.44 26.22,0.03 52.44,-0.03 78.67,0.04 0.15,-12.69 0.03,-25.38 0.05,-38.06 -14.74,-0.04 -29.47,-0.05 -44.21,-0.01 -0.02,-8.06 0.03,-16.13 -0.02,-24.19 14.74,-0.25 29.49,0.08 44.24,-0.17 -0.01,-31.63 0.05,-63.26 -0.04,-94.88 z" style="fill:#fff" /><path d="m 12.75,268.75 c 46.49,0 92.97,0.04 139.46,-0.02 0.05,12.5 0.1,25 -0.02,37.51 -32.83,-0.01 -65.67,-0.03 -98.51,0.01 0.02,15.69 -0.02,31.39 0.02,47.08 28.75,-0.06 57.5,-0.01 86.24,-0.02 0.16,12.46 -0.03,24.92 0.1,37.38 -28.78,-0.03 -57.55,0.03 -86.32,-0.03 -0.07,29.56 -0.04,59.12 -0.02,88.68 -13.63,-0.15 -27.26,-0.15 -40.89,-0.01 -0.15,-70.19 -0.02,-140.39 -0.06,-210.58 z" style="fill:#fff" /><path d="m 179.33,479.34 c -0.05,-70.22 -0.06,-140.44 0.01,-210.66 48.04,0.15 96.09,0.07 144.14,0.04 0.01,12.51 -0.05,25.02 0.03,37.52 -34.69,0 -69.39,-0.06 -104.08,0.04 0.11,14.68 0.01,29.37 0.05,44.06 31.86,-0.08 63.71,-0.03 95.57,-0.03 -0.12,12.45 0.02,24.91 -0.09,37.36 -31.82,0.03 -63.65,0.05 -95.47,-0.02 -0.08,18.02 0.08,36.04 -0.08,54.05 36.26,0.12 72.52,0.02 108.79,0.05 0.09,12.5 0.09,25 0,37.51 -49.62,0.04 -99.25,-0.13 -148.87,0.08 z" style="fill:#fff" /><path d="m 358.97,268.68 c 14.44,0.11 28.88,0.14 43.32,0 26.05,48.93 52.09,97.86 78.19,146.76 0.09,-48.89 0.08,-97.78 0,-146.66 12.73,-0.07 25.46,0.02 38.19,-0.05 0.06,70.19 0.05,140.38 0.01,210.57 -13.62,-0.1 -27.24,-0.04 -40.85,-0.04 -26.72,-50.11 -53.5,-100.19 -80.36,-150.23 0.01,50.1 0.02,100.19 -0.01,150.29 -12.83,-0.11 -25.67,-0.16 -38.51,0.03 0.09,-70.22 0.05,-140.45 0.02,-210.67 z" style="fill:#fff" /><path d="m 557.77,268.72 c 29.74,0.09 59.48,0 89.22,0.05 16.31,0.26 33.01,4.86 45.58,15.63 13.17,10.32 20.86,25.88 25.67,41.57 4.06,14.29 5.54,29.19 5.79,44.01 -0.59,22.89 -3.82,46.33 -14.39,66.93 -6.62,14.27 -17.65,26.58 -31.47,34.17 -10.13,5.51 -21.7,7.83 -33.14,8.13 -29.06,0.14 -58.13,-0.11 -87.19,0.13 -0.2,-70.21 -0.06,-140.42 -0.07,-210.62 m 40.53,36.7 c -0.11,45.71 -0.06,91.42 -0.03,137.13 12.93,-0.06 25.85,0 38.78,-0.03 5.29,-0.14 10.69,-0.8 15.57,-2.94 9.45,-3.9 16.16,-12.35 20.61,-21.28 7.51,-16.28 9.15,-34.62 8.66,-52.33 -0.45,-16.97 -3.03,-35.14 -14.22,-48.62 -6.73,-8.34 -17.87,-11.11 -28.09,-11.78 -13.76,-0.25 -27.52,0.05 -41.28,-0.15 z" style="fill:#fff" /><path d="m 751.38,479.39 c -0.15,-70.24 -0.13,-140.48 -0.01,-210.72 13.61,0.2 27.23,0.05 40.84,0.06 0.06,70.17 0.09,140.35 -0.01,210.53 -13.61,0.06 -27.22,-0.2 -40.82,0.13 z" style="fill:#fff" /></g></svg>',
    versace: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 283.48 62.78" fill="#fff"><g transform="translate(-60.52,-59.36)"></g><g transform="translate(-60.52,-59.36)"><path d="M 344,115.21 H 324.37 V 93.46 h 15.44 V 87.73 H 324.37 V 66.21 H 344 V 60.45 H 312.74 V 121 H 344 Z m -34.19,-38 c -0.36,-12.08 -8.85,-17.85 -20.07,-17.85 -18.48,0 -23.61,14.71 -23.61,31.24 0,17.39 5.54,31.42 24,31.42 9.63,0 19.26,-4.77 19.57,-17.75 H 300 c -0.14,6.85 -3.23,14 -9.81,14 -10.58,0 -11.67,-15.48 -11.67,-27.1 v -0.78 c 0,-8.94 0.23,-27.29 10.94,-27.29 7.22,0 9,8.45 9.26,14.13 z M 249.4,60.45 h -9 L 219.8,121 h 5.77 l 6.72,-20 h 17.43 l 5.95,20 h 12.71 z m -15.21,34.87 7,-20.93 h 0.5 L 248,95.32 Z m -13,7.08 c 0,-8.81 -4.54,-14.76 -14.39,-17.39 l -5,-1.32 c -5.81,-1.54 -10.44,-3.86 -10.44,-10.44 0,-5.86 3.72,-8.76 8.22,-8.76 4.5,0 9.62,2.9 12.66,8.62 l 6.36,-6.44 a 22.74,22.74 0 0 0 -16.57,-7.18 c -10.03,0 -19.51,6.81 -19.51,19.51 0,11.26 7.9,15.17 15.62,17.26 l 3.54,1 c 6.72,1.81 9.72,6.31 9.72,10.76 0,6.36 -4.4,9.72 -9.4,9.72 -6.45,0 -11.44,-5.22 -14.21,-10.58 -6.58,6.31 -6.67,6.44 -6.67,6.44 5.08,6.72 13.53,8.54 19.79,8.54 12.94,0 20.25,-8.76 20.25,-19.66 M 168,92.64 a 15.82,15.82 0 0 0 10.81,-15.21 c 0,-8.45 -5.95,-17 -19,-17 H 140 V 121 h 11.63 V 95.32 h 5 L 168.72,121 h 12.8 z m -1,-14.71 c 0,7.62 -2.82,13.12 -10.17,13.12 h -5.13 v -26.2 h 5.13 c 7.35,0 10.17,5.45 10.17,13.08 m -29.7,37.28 H 117.68 V 93.46 h 15.44 V 87.73 H 117.68 V 66.21 H 137.3 V 60.45 H 106.06 V 121 H 137.3 Z M 98.52,60.45 85.86,107.12 h -0.5 L 73.28,60.45 H 60.52 L 77.64,121 H 87 l 17.3,-60.52 z" /></g></svg>',
    burberry: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 167.08 412.48 65.27" fill="#fff"><g><path d="M298.35,225.06l-12.41-21.78c5.50-2.63,9.00-8.18,9.01-14.28c0-8.76-7.13-15.9-15.90-15.9h-26.56v51.97 h11.81v-20.17h9.40l11.49,20.17H298.35L298.35,225.06z M264.1,194.85V183.15h12.73l-0.04,0.02 c3.87,0.20,6.34,2.45,6.34,5.84c0,3.35-2.64,5.70-6.58,5.84H264.1V194.85z M204.24,225.06v-51.97h38.83v9.91 h-26.70v10.39h23.41v10.13h-23.41v11.08h28.02v10.43H204.24z M148.85,225.06l-12.41-21.78 c5.5-2.63,9.00-8.18,9.00-14.28c0-8.76-7.13-15.9-15.9-15.9h-26.56v51.97h11.81v-20.17h9.40l11.49,20.17H148.85z M114.6,194.85V183.15h12.73l-0.05,0.02c3.87,0.20,6.34,2.45,6.34,5.84c0,3.35-2.64,5.70-6.59,5.84H114.6V194.85z M71.50,226.34c14.21,0,22.69-8.17,22.69-21.85v-31.36h-12.13v30.55c0,7.39-3.85,11.64-10.56,11.64H71.5 c-6.71,0-10.56-4.24-10.56-11.64v-30.55H48.8v31.36c0,13.68,8.48,21.85,22.7,21.85H71.50z M32.93,196.28 c7,2.38,10.41,8.34,10.41,14.08c0,8.09-6.56,14.67-14.65,14.70H0.00v-51.97h26.42 c6.87,0.06,12.42,5.65,12.43,12.53c0.00,4.34-2.23,8.37-5.92,10.65V196.28z M11.91,215.36h13.26 c4.16,0,6.35-3.10,6.35-6.18c0-2.47-1.96-5.96-6.35-5.96H11.91V215.36z M21.62,193.52c3.05,0,5.45-2.35,5.45-5.37 c0-2.91-2.5-5.37-5.45-5.37H11.91v10.74H21.62z"/><g transform="translate(80 -.299)"><path d="M107.31,196.57c7,2.38,10.41,8.34,10.41,14.08c0,8.09-6.56,14.67-14.65,14.70l-28.69-0.00v-51.97 l26.42-0.00c6.88,0.06,12.42,5.65,12.43,12.53c0.00,4.34-2.23,8.37-5.92,10.65L107.31,196.57z M86.29,215.65 h13.26c4.16,0,6.35-3.10,6.35-6.18c0-2.47-1.97-5.96-6.35-5.96H86.29V215.65z M96.00,193.81 c3.05,0,5.45-2.35,5.45-5.37c0-2.91-2.5-5.37-5.45-5.37h-9.70v10.74H96.00z"/></g><path d="M349.75,225.06l-12.41-21.78c5.5-2.63,9.00-8.18,9.00-14.28c0-8.76-7.13-15.9-15.89-15.9h-26.56v51.97 h11.81v-20.17h9.40l11.49,20.17h13.16H349.75z M315.5,194.85V183.15h12.73l-0.05,0.02 c3.87,0.20,6.34,2.45,6.34,5.84c0,3.35-2.64,5.70-6.59,5.84H315.5V194.85z M367.01,225.06v-21.17l-20.61-30.79 h15.14l11.86,17.86l11.92-17.86h15.14l-20.66,30.79v21.17H367.01z"/></g></svg>',
    supreme: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 575.84 198.67" fill="#fff"><path d="M86.23 48.45C82.87 42.65 77.99 39 70.5 39c-7.17 0-14.96 5.5-16.18 12.97-3.05 19.38 43.95 11.3 37.85 49.9-3.66 23.05-20.6 39.38-44.1 39.38-15.88 0-26.1-9.16-31.9-22.44l16.79-14.19c1.68 8.85 8.39 16.79 18 16.79 9.16 0 16.18-7.78 17.56-16.63 1.83-11.9-8.55-15.27-17.1-18.78-13.73-6.1-23.5-13.58-20.6-31.43 3.05-19.08 19.69-34.5 39.07-34.5 10.22 0 23.5 5.04 29.3 12.83L86.23 48.45M124.65 63.26l-6.41 40.59c-1.37 8.55-1.68 18.77 9.16 18.77 10.83 0 13.88-10.22 15.26-18.77l6.4-40.6h21.37l-7.02 44.1c-3.5 21.83-16.63 33.28-38.91 33.28-22.28 0-31.75-11.45-28.24-33.27l7.02-44.1h21.37M226.9 100.64c1.52-10.07-3.37-20.9-14.35-20.9-11 0-19.54 10.83-21.06 20.9-1.53 10.08 3.35 21.06 14.34 21.06s19.53-10.98 21.06-21.06zm-28.4-30.52c5.8-5.8 14.2-9.3 22.13-9.3 21.22 0 31.14 19.83 27.93 39.52-3.2 20.45-18.92 40.29-41.05 40.29-7.63 0-15.1-3.36-18.47-9.46h-.3l-7.33 47h-21.36L178.2 63.26h21.36l-1.06 6.86M279.66 71.04h.3c5.34-6.56 12.21-10.23 20.15-10.23 3.05 0 6.1.77 8.54 1.84l-5.64 19.83a13.21 13.21 0 0 0-8.4-2.74c-14.8 0-18.46 13.12-20.3 24.72l-5.34 33.73h-21.36l11.9-74.93h21.37l-1.22 7.78M353.21 90.88c.15-7.63-3.51-15.11-11.75-15.11-8.55 0-14.5 7.32-16.79 15.1zm-31.28 13.27c-1.38 9.47.45 20.15 11.6 20.15 7.01 0 12.2-4.27 16.02-10.23l19.23 3.2c-7.63 14.96-22.13 23.36-37.85 23.36-23.2 0-34.64-16.48-31.13-39.22 3.66-22.74 18.46-40.6 42.73-40.6 24.57 0 32.66 18.16 29.15 40.75l-.46 2.6h-49.3M402.04 69.97h.3a26.6 26.6 0 0 1 19.7-9.16c9.3 0 16.02 3.82 19.68 11.75 5.8-7.32 14.95-11.75 23.65-11.75 19.08 0 21.52 14.35 18.93 30.68l-7.33 46.7h-21.36l6.25-39.38c1.07-7.32 3.82-20.9-6.71-20.9-11.6 0-14.04 15.71-15.26 23.5l-5.8 36.78h-21.37l5.95-38c1.23-7.33 4.58-22.28-6.56-22.28-11.9 0-13.88 15.56-15.1 23.5l-5.8 36.78h-21.37l11.9-74.93h21.37l-1.07 6.71M541.36 90.88c.16-7.63-3.5-15.11-11.75-15.11-8.54 0-14.5 7.32-16.78 15.1zm-31.28 13.27c-1.37 9.47.46 20.15 11.6 20.15 7.02 0 12.2-4.27 16.02-10.23l19.23 3.2c-7.63 14.96-22.13 23.36-37.85 23.36-23.2 0-34.64-16.48-31.13-39.22 3.66-22.74 18.47-40.6 42.73-40.6 24.57 0 32.66 18.16 29.15 40.75l-.46 2.6h-49.29" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none"/></svg>',
    vans: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 791.43 320" fill="#fff"><defs /><g transform="translate(394.28,-235.21)"><path d="M 376.86,262.87 C 371.40,275.67 382.00,295.95 366.73,299.93 L -107.68,298.34 L -158.01,299.38 L -165.14,310.28 L -224.52,535.53 L -232.74,539.27 L -312.88,537.86 L -320.41,522.23 C -342.71,430.39 -367.81,340.08 -389.28,248.35 C -368.75,245.66 -344.83,244.10 -323.98,248.49 C -302.25,315.58 -292.37,386.98 -273.44,456.45 L -270.95,458.46 L -265.09,451.84 L -213.99,251.48 L -208.27,246.68 L 330.52,247.56 C 345.96,252.37 378.19,236.55 376.86,262.87" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /><path d="M 377.60,349.39 C 378.94,364.47 364.59,378.29 354.12,387.09 C 334.59,378.42 310.49,360.54 286.48,373.47 C 278.98,379.10 273.70,389.21 279.18,397.54 C 312.43,422.41 371.75,408.86 384.25,459.30 C 390.43,481.01 385.49,508.78 368.29,524.16 C 340.57,550.01 300.39,555.48 261.66,544.33 C 244.66,536.75 225.67,531.65 210.95,518.04 C 216.60,502.60 226.56,489.40 237.24,477.87 C 258.85,483.22 277.67,500.74 304.36,497.61 C 313.18,497.47 324.28,491.37 328.64,481.94 C 331.78,444.36 283.79,458.88 261.71,448.18 C 239.25,442.80 221.50,423.64 217.08,402.16 C 212.74,379.70 218.96,358.16 236.10,343.72 C 276.25,316.26 339.41,320.59 377.60,349.39" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /><path d="M 194.22,338.48 C 195.82,403.01 195.55,470.02 193.72,534.20 C 172.92,539.56 149.51,534.92 127.49,534.88 C 109.70,505.24 98.81,476.89 78.40,447.03 C 75.82,445.93 74.66,449.37 72.85,450.04 L 71.17,532.90 C 57.28,540.51 37.65,533.60 21.54,536.65 L 18.00,525.73 C 18.66,464.97 16.27,398.61 21.18,339.07 C 39.18,335.29 59.48,335.19 79.68,335.98 L 85.53,340.00 L 130.78,421.35 L 137.06,420.14 C 135.51,396.17 140.72,365.81 139.40,339.18 C 154.96,332.54 177.62,336.17 194.22,338.48" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /><path d="M -81.91,444.18 C -83.28,428.18 -89.87,412.72 -96.57,398.87 C -105.64,411.34 -105.32,429.01 -109.24,443.67 C -101.82,450.48 -90.10,447.12 -81.91,444.18 M -33.92,387.34 L 2.35,534.20 C -13.14,539.90 -33.10,535.61 -50.73,535.87 C -59.44,523.68 -53.96,500.35 -74.00,497.78 C -92.64,498.91 -116.79,491.62 -129.42,506.39 L -138.11,536.49 C -155.03,538.66 -175.38,538.79 -190.89,534.73 C -173.89,468.26 -154.29,402.90 -133.88,337.55 C -108.70,332.61 -76.23,334.46 -50.14,337.52 L -33.92,387.34 z" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /><path d="M 385.87,315.47 C 385.46,315.29 384.89,315.19 384.12,315.19 L 383.43,315.19 L 383.43,318.47 L 384.56,318.47 C 385.27,318.49 385.80,318.34 386.18,318.10 C 386.57,317.78 386.77,317.32 386.77,316.71 C 386.78,316.09 386.45,315.67 385.87,315.47 M 380.55,324.39 L 380.55,313.32 C 381.26,313.29 382.27,313.32 383.66,313.32 C 385.03,313.34 385.80,313.32 385.92,313.32 C 386.84,313.38 387.57,313.57 388.13,313.91 C 389.12,314.43 389.60,315.33 389.60,316.53 C 389.60,317.48 389.36,318.15 388.84,318.53 C 388.33,318.96 387.70,319.21 386.93,319.26 C 387.64,319.42 388.15,319.66 388.51,319.93 C 389.17,320.48 389.54,321.33 389.53,322.45 L 389.54,323.42 C 389.53,323.53 389.57,323.64 389.53,323.77 C 389.53,323.86 389.57,323.99 389.57,324.08 L 389.65,324.44 L 386.90,324.38 C 386.81,324.07 386.75,323.53 386.73,322.85 C 386.72,322.20 386.65,321.77 386.53,321.51 C 386.38,321.10 386.10,320.82 385.73,320.67 C 385.49,320.60 385.15,320.53 384.69,320.51 L 384.06,320.51 L 383.43,320.48 L 383.43,324.40 L 380.55,324.39 z M 379.13,313.09 C 377.53,314.68 376.74,316.61 376.74,318.87 C 376.74,321.14 377.56,323.12 379.18,324.75 C 380.80,326.37 382.72,327.16 384.97,327.13 C 387.25,327.17 389.22,326.32 390.86,324.71 C 392.42,323.09 393.24,321.12 393.24,318.87 C 393.24,316.61 392.42,314.68 390.83,313.10 C 389.17,311.41 387.25,310.58 384.97,310.58 C 382.72,310.58 380.76,311.41 379.13,313.09 M 392.00,326.04 C 390.03,327.91 387.70,328.88 384.97,328.86 C 382.14,328.83 379.77,327.88 377.83,325.96 C 375.93,324.03 375.00,321.63 374.95,318.83 C 374.95,315.91 376.01,313.47 378.10,311.55 C 380.06,309.70 382.34,308.82 385.00,308.78 C 387.74,308.78 390.15,309.76 392.04,311.71 C 394.03,313.72 394.99,316.06 394.99,318.83 C 395.01,321.68 394.03,324.11 392.00,326.04" style="fill:#fff;fill-opacity:1;fill-rule:nonzero;stroke:none" /></g></svg>',
    converse: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 671.62" fill="#fff"><defs /><g style="fill:#fff" transform="matrix(3.39,0,0,3.39,-20.16,-25.34)"><g style="fill:#fff"><path d="M 116.46,118.17 116.34,88.29 144.94,77.68 116.13,68.25 115.53,38.81 98.06,62.56 69.47,53.75 86.06,78.68 69.87,103.66 98.08,94.31 z" style="fill:#fff;stroke:none" /><path d="m 120.03,149.58 51.23,0 64.21,-71.01 -64.52,-71.10 -50.74,0 60.34,70.99 z" style="fill:#fff;stroke:none" /></g><g style="fill:#fff"><path style="fill:#fff;stroke:none" d="m 5.94,187.80 c 0,-9.22 7.80,-18.30 18.46,-18.30 7.26,0 15.41,8.18 15.41,8.18 l -8.83,5.13 c 0,0 -1.45,-3.85 -6.90,-3.85 -5.53,0 -8.79,4.54 -8.83,8.67 -0.04,4.61 3.73,8.67 8.50,8.67 3.74,0 7.70,-4.01 7.70,-4.01 l 7.54,5.45 c 0,0 -5.64,6.90 -15.09,6.90 -9.46,0 -17.98,-5.70 -17.98,-16.85 z" /><path style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" d="m 61,169.96 c -9.93,0 -17.96,7.93 -17.96,17.68 0,9.75 8.03,17.65 17.96,17.65 9.93,0 18,-7.90 18,-17.65 0,-9.75 -8.06,-17.68 -18,-17.68 z m 0,8.84 c 4.96,0 9,3.96 9,8.84 0,4.87 -4.03,8.81 -9,8.81 -4.96,0 -8.96,-3.93 -8.96,-8.81 0,-4.87 4.00,-8.84 8.96,-8.84 z" /><path style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" d="m 85.75,170.46 0,33.06 8.65,0 0,-17.86 14.28,17.86 8.53,0 0,-33.06 -8.68,0 0,19.32 -14.12,-19.32 z" /><path style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" d="m 124.28,170.46 11.68,33.06 12.87,0 11.68,-33.06 -9.46,0 -8.65,26.25 -8.65,-26.25 z" /><path style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" d="m 166.75,170.46 0,33.06 26.59,0 0,-7.62 -17.93,0 0,-5.53 16.12,0 0,-6.75 -16.12,0 0,-5.28 17.93,0 0,-7.87 z" /><path d="m 273.92,170.46 0,33.06 26.59,0 0,-7.62 -17.93,0 0,-5.53 16.12,0 0,-6.75 -16.12,0 0,-5.28 17.93,0 0,-7.87 z" style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" /><path style="fill:#fff;fill-opacity:1;fill-rule:evenodd;stroke:none" d="m 203.12,171.09 0,32.59 7.68,0 0,-12.84 4.40,0 6.75,12.84 9.90,0 -6.68,-13.93 c 8.69,-5.21 6.97,-16.12 -2.71,-18.65 l -19.34,0 z m 7.53,7.87 8.87,0 c 3.08,0 2.88,4.78 0,4.78 l -8.87,0 0,-4.78 z" /><path style="fill:#fff;stroke:none" d="m 236.49,199.12 c 0.34,2.04 8.39,5.90 16.34,5.90 7.30,0 13.17,-3.50 13.17,-10.46 0,-8.55 -9.99,-10.53 -9.99,-10.53 0,0 -8.30,-0.11 -8.51,-3.97 -0.10,-1.81 2.42,-2.83 4.65,-2.83 3.64,0 7.72,3.63 7.72,3.63 l 5.79,-6.24 c 0,0 -7.32,-5.79 -13.51,-5.79 -5.90,0 -14.30,3.86 -14.30,11.92 0,6.85 9.72,10.00 9.72,10.00 0,0 10.25,1.09 10.25,4.30 0,2.18 -3.72,2.83 -5.90,2.83 -5.30,0 -9.76,-4.65 -9.76,-4.65 z" /></g></g></svg>',
    kawasaki: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 175.75 18.65" fill="#fff"><path fill-rule="evenodd" clip-rule="evenodd" fill="#fff" d="M0,11.19v7.09h16.19v-7.09v-1.00h3.15 c2.01,0,5.37,0.33,8.43,1.00c3.56,0.77,6.72,2.04,6.72,3.86c0,1.51-2.35,3.22-2.41,3.22h23.15 c0,0-0.57-2.55-1.78-4.23c-0.77-1.10-1.74-2.08-3.22-2.85c-1.27-0.67-2.92-1.21-5.17-1.58v-0.37 c1.04,0,3.83-1.00,6.25-2.62c3.25-2.18,3.86-6.25,3.86-6.25H32.26c0,0,1.91,1.58,1.91,3.02 c0,3.02-10.82,5.30-14.75,5.30h-3.22V0.37H0V11.19L0,11.19z M59.27,11.19V0.47h5.81v5.78l5.14-5.78h6.82l-6.48,6.72 l2.58,3.99l4.60,7.09H70.77l-4.30-7.09l-1.37,1.44v5.64h-5.81V11.19L59.27,11.19z M79.20,11.19 c2.75-1.10,6.78-0.47,6.78-2.08c0-0.94-1.14-1.04-1.68-1.04c-0.73,0-1.68,0.13-1.81,1.24h-4.94 c0-2.75,1.94-4.33,7.05-4.33c6.14,0,6.51,2.25,6.51,5.34v0.87v5.20c0,0.73,0.03,1.10,0.70,1.64v0.23h-5.34 l-0.23-1.37c-1.44,1.37-2.95,1.74-4.87,1.74c-2.45,0-4.63-1.20-4.63-3.89C76.75,12.77,77.82,11.76,79.20,11.19 L79.20,11.19z M92.51,11.19l-1.94-5.84h5.00l1.44,5.84l0.53,2.15l0.57-2.15l1.47-5.84h4.36l1.44,5.84l0.53,2.15 l0.53-2.15l1.51-5.84h4.87l-1.88,5.84l-2.25,7.09h-5.00l-1.88-7.09l-0.13-0.50l-0.13,0.50l-1.71,7.09H94.83 L92.51,11.19L92.51,11.19z M113.81,11.19c2.72-1.10,6.75-0.47,6.75-2.08c0-0.94-1.10-1.04-1.68-1.04 c-0.70,0-1.68,0.13-1.78,1.24h-4.97c0-2.75,1.98-4.33,7.09-4.33c6.11,0,6.48,2.25,6.48,5.34v0.87v5.20 c0,0.73,0.03,1.10,0.70,1.64v0.23h-5.31l-0.26-1.37c-1.44,1.37-2.92,1.74-4.87,1.74 c-2.41,0-4.60-1.20-4.60-3.89C111.36,12.77,112.40,11.76,113.81,11.19L113.81,11.19z M127.15,11.19 c-0.37-0.50-0.57-1.14-0.57-1.95c0-3.32,3.42-4.26,6.14-4.26c2.82,0,6.11,0.63,6.41,4.06h-4.67 c-0.06-0.43-0.23-0.70-0.50-0.94c-0.26-0.23-0.63-0.33-1.04-0.33c-0.87,0-1.44,0.30-1.44,0.94 c0,1.27,4.06,1.04,6.45,2.48c1.00,0.60,1.71,1.51,1.71,2.95c0,2.68-2.21,4.50-6.95,4.50 c-2.95,0-6.25-0.90-6.51-4.40h4.90c0,0.53,0.20,0.94,0.53,1.21c0.33,0.23,0.77,0.36,1.27,0.36 c0.77,0,1.61-0.23,1.61-1.14C134.51,12.93,128.93,13.81,127.15,11.19L127.15,11.19z M142.31,11.19 c2.72-1.10,6.75-0.47,6.75-2.08c0-0.94-1.14-1.04-1.68-1.04c-0.70,0-1.68,0.13-1.81,1.24h-4.93 c0-2.75,1.94-4.33,7.09-4.33c6.11,0,6.48,2.25,6.48,5.34v0.87v5.20c0,0.73,0.03,1.10,0.70,1.64v0.23h-5.34 l-0.23-1.37c-1.44,1.37-2.92,1.74-4.87,1.74c-2.45,0-4.63-1.20-4.63-3.89C139.82,12.77,140.90,11.76,142.31,11.19 L142.31,11.19z M155.21,11.19V0.47h5.14v8.80l3.29-3.93h6.01l-4.80,5.00l0.57,0.84l4.87,7.09h-6.18l-2.78-4.60 l-0.97,0.97v3.62h-5.14V11.19L155.21,11.19z M170.60,5.34v5.84v7.09h5.14v-7.09V5.34H170.60L170.60,5.34z M170.60,0 v3.66h5.14V0H170.60L170.60,0z M149.06,12.56c-1.68,0.80-3.89,0.40-3.89,2.08c0,0.63,0.60,1.07,1.61,1.07 C148.59,15.72,149.20,14.31,149.06,12.56L149.06,12.56z M120.57,12.56c-1.68,0.80-3.89,0.40-3.89,2.08 c0,0.63,0.60,1.07,1.64,1.07C120.10,15.72,120.70,14.31,120.57,12.56L120.57,12.56z M85.99,12.56 c-1.68,0.80-3.89,0.40-3.89,2.08c0,0.63,0.60,1.07,1.61,1.07C85.52,15.72,86.12,14.31,85.99,12.56L85.99,12.56z"/></svg>',
    maybach: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 461.91 341.93" fill="#fff"><defs /><path d="m 209.20,302.71 -11.53,13.62 -0.47,10.58 -4.39,-0.19 0.47,-10.58 -10.25,-14.60 5.21,0.23 7.42,10.40 8.33,-9.69 5.21,0.23 z m 37.8,17.29 c 0,4.40 -3.46,7.25 -8.81,7.25 h -17.11 v -24.72 h 14.52 c 6.14,0 9.25,2.39 9.25,7.12 0,1.39 -0.57,3.06 -1.68,4.18 2.23,1.06 3.83,3.51 3.83,6.16 z m -21.54,3.16 h 12.41 c 4.73,0 4.73,-2.51 4.73,-3.34 0,-2.63 -2.80,-3.18 -5.16,-3.18 h -11.98 v 6.53 z m 15.17,-13.47 c 0,-2.26 -1.09,-3.07 -4.18,-3.07 h -10.99 v 6.2 h 10.93 c 3.13,0 4.24,-0.81 4.24,-3.13 z m 115.73,-18.32 1.52,9.23 -16.55,2.73 -1.53,-9.23 -4.33,0.71 4.03,24.39 4.33,-0.71 -1.81,-11.00 16.55,-2.73 1.81,11.00 4.34,-0.71 -4.03,-24.39 -4.34,0.71 z m -183.04,33.91 -4.74,-0.42 -2.11,-6.03 -17.13,-1.53 -3.15,5.56 -4.74,-0.42 13.48,-23.61 9.33,0.83 9.07,25.63 z m -16.21,-22.03 -5.54,10.06 13.41,1.20 -3.66,-10.89 -4.2,-0.37 z m 134.06,22.58 -4.76,0.23 -2.93,-5.68 -17.17,0.83 -2.36,5.94 -4.76,0.23 10.10,-25.25 9.35,-0.45 12.52,24.14 z m -19.10,-19.58 -4.10,10.73 13.44,-0.65 -5.13,-10.28 -4.21,0.20 z m 51.46,-3.84 c -3.24,-3.07 -8.15,-4.57 -13.14,-4.00 -8.42,0.96 -14.61,7.49 -13.80,14.55 0.81,7.05 8.32,12.01 16.75,11.04 4.99,-0.57 9.44,-3.15 11.90,-6.90 l 0.41,-0.62 -3.38,-2.22 -0.41,0.62 c -1.81,2.75 -5.16,4.66 -8.98,5.10 -6.20,0.71 -11.71,-2.64 -12.26,-7.48 -0.55,-4.84 4.04,-9.35 10.24,-10.07 3.80,-0.43 7.50,0.65 9.89,2.92 l 2.78,-2.94 z m -195.36,-7.38 -14.74,17.6 -8.60,-21.28 -4.02,-0.63 -3.85,24.42 4.34,0.68 2.47,-15.65 6.94,17.14 3.86,0.61 11.89,-14.17 -2.47,15.65 4.34,0.68 3.85,-24.42 -4.02,-0.63 z" style="fill:#fff" /><path d="m 53.38,273.94 c 57.69,15.22 117.26,22.92 177.56,22.92 60.30,0 119.87,-7.7 177.56,-22.92 -28.49,-94.27 -91.49,-173.68 -177.56,-223.25 -86.07,49.57 -149.07,128.98 -177.56,223.25 z m 242.81,-166.69 v 179.55 c -8.13,0.76 -16.29,1.38 -24.46,1.86 V 128.69 l -40.78,40.78 -40.78,-40.78 v 159.96 c -8.17,-0.48 -16.32,-1.10 -24.46,-1.86 v -179.55 c 6.52,-6.01 13.26,-11.82 20.22,-17.39 l 45.02,45.02 45.02,-45.02 c 6.96,5.57 13.70,11.37 20.22,17.39 z m -27.33,86.76 v 34.60 l -37.91,37.91 -37.91,-37.91 v -34.60 l 37.91,37.91 37.91,-37.91 z m 71.94,-37.72 v 124.82 c -8.13,1.30 -16.28,2.48 -24.46,3.49 V 181.14 l -17.27,17.27 v -34.60 l 26.39,-26.39 c 5.31,6.12 10.43,12.41 15.34,18.86 z m -177.97,7.53 v 34.60 l -17.27,-17.27 v 103.46 c -8.18,-1.01 -16.33,-2.19 -24.46,-3.49 V 156.28 c 4.90,-6.45 10.02,-12.73 15.34,-18.86 l 26.39,26.39 z" style="fill:#fff" /><path d="m 230.95,337.93 c -76.70,0 -152.30,-11.77 -224.71,-34.98 l -2.24,-0.72 0.47,-2.30 C 17.43,237.06 45.03,176.82 84.30,125.72 c 38.72,-50.39 89.02,-92.27 145.45,-121.11 l 1.19,-0.61 1.19,0.61 C 288.58,33.45 338.88,75.33 377.60,125.72 c 39.26,51.1 66.87,111.33 79.82,174.19 l 0.47,2.30 -2.24,0.72 c -72.40,23.21 -148.00,34.98 -224.71,34.98 z m -220.86,-39.26 c 71.20,22.57 145.49,34.02 220.86,34.02 75.36,0 149.66,-11.44 220.86,-34.02 C 425.34,173.70 344.97,68.61 230.95,9.88 116.92,68.61 36.56,173.70 10.09,298.66 z" style="fill:#fff" /></svg>',
    armani: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 249 60" fill="#fff"><g fill="#fff" fill-rule="evenodd"><path d="m153.00 38.70 8.33-24.22 8.13 24.22h-16.46ZM63.21 28.08H58.71V4.93h3.73c6.62 0 11.06 4.26 11.06 12.14 0 4.33-3.39 11.00-10.30 11.00ZM12.72 38.70l8.32-24.22 8.13 24.22H12.72Zm235.5-33.77V2.94H220.22v1.98h4.34v38.24L198.46 2.94h-12.14v1.98h4.33v51.27h-7.52L164.20.52l-19.54 55.68h-7.24V4.93h4.35V2.94h-11.48l-14.48 42.01-15.18-42.01H89.35v1.98h4.34v51.27h-8.62c-2.44 0-4.57-2.18-4.57-5.88v-8.08c0-6.19-2.00-11.38-8.20-13.14 5.39-1.63 9.15-6.79 9.15-12.31 0-7.85-5.85-13.83-17.16-13.83H47.27v1.98h4.33v51.27h-8.76L23.92.518 4.38 56.20H.532v1.98H11.45v-1.98H6.62l5.45-15.54h17.74l5.19 15.54H28.35v1.98h37.07v-1.98H58.71V30.07h4.50c6.57 0 9.88 2.69 9.88 9.09v4.74c0 11.26 7.40 14.28 11.44 14.28h15.87v-1.98h-4.73V10.79l17.81 47.98L130.32 9.37v46.83h-4.34v1.98h25.75v-1.98h-4.82l5.45-15.54H170.1l5.19 15.54h-6.66v1.98h28.37v-1.98h-4.36V7.76L226.55 60V4.93h10.23v51.27h-4.34v1.98h15.79v-1.98h-4.35V4.93h4.35-.001Z" fill="#fff" fill-rule="nonzero"></path></g></svg>',
    oakley: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512.83 192.35" fill="#fff"><defs /><g transform="translate(80.93,-0.03)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="M 170.85,0.03 C 200.53,0 223.84,1.40 249.10,5.70 c 27.57,4.69 53.29,11.01 74.00,22.88 1.53,0.87 2.69,1.44 4.68,2.72 8.07,5.18 18.12,13.48 20.05,24.63 1.56,9.00 -2.65,16.34 -7.19,21.58 -4.71,5.42 -10.50,9.56 -16.67,13.07 -25.18,14.35 -58.39,21.98 -92.86,25.94 -16.01,1.83 -32.81,3.16 -52.53,3.16 -19.16,0 -36.09,-0.77 -52.42,-2.39 C 92.95,114.00 58.16,107.04 31.99,93.76 25.47,90.46 19.37,86.85 13.90,81.99 8.70,77.38 3.74,71.66 2.34,63.79 0,50.56 9.32,40.94 17.06,35.01 25.35,28.67 36.02,23.37 46.27,19.54 67.56,11.58 93.31,6.29 118.86,3.19 135.88,1.12 150.99,0.05 170.85,0.03 z m 0.76,11.87 c -23.03,0 -44.91,4.18 -64.08,11.22 -9.38,3.44 -17.73,7.68 -25.06,13.84 -6.40,5.37 -13.97,13.98 -12.20,25.83 1.52,10.21 9.64,17.50 16.56,22.34 7.72,5.40 16.98,9.49 26.37,12.53 20.28,6.57 43.01,9.40 66.48,9.15 22.3,-0.23 45.75,-4.10 64.19,-11.33 9.09,-3.56 17.81,-7.93 24.95,-13.95 6.57,-5.54 13.55,-14.48 11.77,-25.61 -1.60,-9.96 -9.2,-17.25 -16.56,-22.34 -8.10,-5.60 -16.69,-9.28 -26.37,-12.53 -14.83,-4.96 -31.68,-7.91 -47.84,-8.71 -5.07,-0.25 -11.74,-0.73 -17.98,-0.43 -0.07,0.00 -0.14,0 -0.21,0 z" style="fill:#fff" /></g><g transform="translate(-0.40,142.01)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="M 23.63,0.11 C 33.47,0.09 42.22,0 50.23,1.63 c 2.68,0.54 5.69,1.58 6.64,3.59 0.89,1.88 0.54,5.01 0.54,9.59 0,8.49 0,16.29 0,25.17 0,1.61 0.20,3.64 -0.21,4.79 -1.31,3.57 -8.44,4.41 -12.09,4.79 -9.83,1.01 -21.54,0.95 -31.60,0 C 9.55,49.22 2.49,48.37 0.96,45.01 0.05,43.01 0.53,38.30 0.53,35.31 c 0,-7.25 0,-12.56 0,-20.05 C 0.53,11.72 0,7.05 1.40,4.90 2.82,2.73 7.48,1.52 11.32,0.98 15.59,0.37 18.86,0.12 23.63,0.11 z m -0.87,6.21 c -0.39,0.80 -0.21,3.09 -0.21,4.46 0,8.41 0,15.48 0,23.76 0,2.81 -0.55,7.69 0.32,9.26 0.91,1.62 3.43,1.60 5.99,1.63 2.02,0.02 5.11,0.14 6.10,-1.52 0.89,-1.51 0.32,-6.03 0.32,-9.04 0,-7.71 0,-11.53 0,-18.96 0,-2.04 0.51,-7.80 -0.10,-9.37 -0.79,-2.00 -6.03,-1.87 -7.84,-1.74 -1.30,0.09 -3.90,0.14 -4.57,1.52 z" style="fill:#fff" /></g><g transform="translate(90.69,142.66)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="m 17.65,0.00 c 8.83,-0.00 18.59,0.00 27.79,0 6.38,16.21 12.78,32.41 19.07,48.72 -8.35,0 -16.71,0 -25.06,0 -1.37,-3.99 -2.63,-8.11 -4.03,-12.09 -4.69,-0.17 -10.12,-0.18 -14.82,0 -1.34,3.85 -2.36,8.02 -3.48,12.09 -5.70,0 -11.40,0 -17.11,0 4.24,-12.11 8.73,-24.24 13.07,-36.40 1.45,-4.08 3.14,-8.71 4.57,-12.31 z m 4.03,30.95 c 3.81,-0.17 8.38,-0.17 12.20,0 -2.17,-6.40 -4.26,-12.88 -6.64,-19.07 -1.74,6.46 -3.79,12.62 -5.55,19.07 z" style="fill:#fff" /></g><g transform="translate(192.05,142.31)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="m 23.87,19.97 c 5.18,-5.36 10.61,-11.38 16.02,-17.33 0.65,-0.72 1.82,-2.13 2.39,-2.28 1.29,-0.35 3.61,0 5.12,0 4.97,0 10.25,0.09 15.14,-0.10 0.21,0.58 -0.59,0.89 -0.87,1.19 -5.65,6.22 -11.72,12.82 -17.54,18.96 5.76,9.52 11.93,19.23 17.44,28.66 -8.39,0 -16.78,0 -25.17,0 C 31.95,42.26 28.19,34.76 23.87,27.82 c 0,7.08 0,14.16 0,21.25 -7.92,0 -15.84,0 -23.76,0 C 0.03,33.34 0.25,16.38 0,0.46 7.55,0.21 16.16,0.42 23.54,0.35 24.14,0.29 23.87,1.67 23.87,2.42 c 0,5.54 0,11.94 0,17.54 z" style="fill:#fff" /></g><g transform="translate(290.69,142.41)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="m 0.32,0.26 c 7.88,0 15.76,0 23.65,0 -0.00,13.98 0,28.55 0,42.18 7.84,0.07 15.98,-0.14 23.65,0.10 0,2.14 0,4.28 0,6.43 -15.84,0 -31.68,0 -47.52,0 C 0.36,34.03 0.14,16.35 0.21,0.47 0,0.38 0.26,0 0.32,0.26 z" style="fill:#fff" /></g><g transform="translate(373.59,142.49)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="m 0.15,0.17 c 15.51,0 31.02,0 46.54,0 0,2.07 0,4.14 0,6.21 -7.55,0 -15.11,0 -22.67,0 -0.25,4.76 -0.03,9.99 -0.10,14.93 5.81,0.07 11.91,-0.14 17.54,0.10 0.04,2.10 -0.07,4.11 0.10,5.66 -5.85,0 -11.69,0 -17.54,0 0,5.15 0,10.31 0,15.47 7.30,0.25 15.07,0.03 22.56,0.10 0,2.07 0,4.14 0,6.21 -15.51,0 -31.02,0 -46.54,0 0,-16.16 0,-32.33 0,-48.50 C 0,0.18 0.12,0 0.15,0.17 z" style="fill:#fff" /></g><g transform="translate(447.97,142.54)" style="fill:#fff;fill-rule:evenodd;stroke:none"><path d="M 64.74,0.02 C 64.83,0 64.84,0.06 64.85,0.12 58.42,10.30 51.20,20.63 44.46,30.86 c 0.07,5.85 -0.14,12.56 0.11,17.87 -7.77,0.25 -16.02,0.03 -23.97,0.10 -0.00,-4.26 0,-8.76 0,-13.40 0,-1.48 0.27,-3.17 0,-4.46 C 20.35,29.84 18.83,28.29 17.98,27.05 11.86,18.09 5.78,8.95 0,0.12 c 8.39,0 16.78,0 25.17,0 3.71,5.84 7.08,12.02 10.57,18.09 C 39.40,12.28 42.79,6.08 46.43,0.12 52.49,0.05 58.85,0.27 64.74,0.02 z" style="fill:#fff" /></g></svg>',
    rayban: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 772.32 415.77" fill="#fff"><path fill-rule="evenodd" fill="#fff" d="M501.25,48.11c-8.11,4.69-14.75,10.56-20.28,17.28 c-5.59,6.80-9.86,15.09-14.04,23.4c-4.41,8.79-7.06,18.24-8.64,28.92c-1.60,10.87-2.06,22.66-2.64,34.8 c-1.43,30.13-0.37,61.81-2.76,90.96c-0.20,2.47-0.34,5.50-0.96,8.39c-0.47,2.24-1.81,5.95-0.84,7.92 c1.70,3.39,8.27,0.26,10.2-0.72c7.13-3.64,13.63-8.11,15.72-16.19c1.41-5.47,0.84-13.68,0.84-20.39 c0-14.66,0.47-27.88,0.47-42.12c0-6.94,0.15-13.87,0.48-20.76c0.64-13.67,0.45-27.13,2.15-40.44 c1.63-12.74,3.49-24.35,7.32-35.16c3.46-9.79,8.83-20.56,16.08-26.52c3.85-3.16,9.74-5.75,16.08-3.72 c5.33,1.71,8.87,5.33,10.92,10.44c4.49,11.2,0.75,26.87-3.12,35.4c-9.03,19.86-23.41,33.29-36.72,48.36 c-3.17,3.59-6.74,8.85-5.76,15.24c0.94,6.15,4.5,9.45,7.92,13.44c3.03,3.53,6.56,7.64,10.07,11.16 c3.73,3.73,7.37,6.90,9.60,11.76c2.59,5.64,1.46,12.33-0.96,17.16c-2.41,4.79-5.37,9.10-8.28,12.95 c-6.38,8.45-12.87,15.99-19.43,23.16c-3.13,3.42-6.72,7.32-10.32,10.92c-1.61,1.61-3.55,3.50-5.28,5.4 c-1.87,2.06-3.51,3.84-4.56,6.11c-3.92,8.54,1.47,18.92,4.68,24.60c1.08,1.92,2.50,5.14,5.04,5.63 c2.03,0.39,3.27-0.55,4.08-1.19c1.36-1.09,2.31-2.80,3.36-4.56c2.97-5.00,6.50-9.89,9.84-14.16 c11.62-14.84,24.39-29.19,37.08-42.71c5.18-5.52,10.68-10.58,13.8-18.12c1.61-3.91,2.52-8.62,1.92-13.56 c-1.10-9.09-6.14-15.24-12.24-19.67c-9.70-7.06-18.00-13.15-26.76-21.12c-3.08-2.80-9.63-7.99-6.36-13.68 c1.48-2.58,4.49-4.18,7.2-6c2.85-1.91,5.19-3.56,7.8-5.4c15.32-10.80,29.55-22.69,39.36-39.96 c3.10-5.45,5.94-11.56,7.32-19.08c2.98-16.34-3.09-31.64-11.28-39.84c-4.62-4.62-10.30-7.62-19.32-7.2 C519.01,39.75,509.13,43.55,501.25,48.11z M185.41,358.31c3.47-4.99,3.36-12.03,3.36-20.4 c0-4.65-0.46-10.07,4.08-10.19c1.47-0.03,3.45,1.24,5.16,2.03c21.52,10.04,41.74,20.42,63.12,30.48 c3.11,1.46,6.53,3.99,10.68,3.84c3.83-0.14,6.00-3.16,7.8-5.87c1.94-2.95,3.83-5.97,4.44-9.36 c1.23-6.92-5.92-8.86-10.68-11.16c-25.37-12.21-50.66-24.63-75.84-37.08c-2.00-0.99-4.36-1.76-5.88-2.87 c-3.32-2.43-2.16-9.78-2.16-16.19c0-2.30,0.12-4.36,0.12-6.72c0-2.33-0.26-4.91,0.24-6.60 c0.72-2.41,3.37-3.54,5.76-5.03c21.56-13.44,38.98-29.91,54.12-49.56c5.55-7.21,10.85-14.68,15.12-22.68 c4.44-8.33,7.99-17.30,9-28.68c1.06-12.14-2.08-22.54-6.96-30.36c-4.43-7.1-11.44-13.55-20.04-17.64 c-10.46-4.98-25.33-7.34-40.08-5.52c-2.58,0.32-5.04,0.70-7.56,1.2c-14.53,2.88-27.91,6.90-41.04,11.52 c-26.15,9.20-49.99,20.17-72.36,32.88c-7.37,4.18-14.80,8.45-21.72,13.32c-6.81,4.78-12.45,10.74-15.24,19.8 c-1.97,6.41-2.03,15.18-2.16,24.11c-0.03,2.57,0.34,5.95,2.4,6.24c1.66,0.23,3.53-1.77,4.68-3 c8.50-9.11,18.70-16.60,28.68-23.75c29.40-21.10,61.77-37.76,96.84-53.16c7.07-3.10,14.51-5.92,22.44-7.56 c8.68-1.79,18.68-2.35,27.36-1.08c9.06,1.33,15.55,4.05,20.28,9.72c4.81,5.77,6.96,12.97,6.96,23.04 c0,9.63-2.10,18.23-4.68,25.32c-5.37,14.78-15.25,25.02-24.72,35.28c-6.91,7.49-15.08,14.90-23.76,21.24 c-2,1.46-6.79,5.33-9.96,5.03c-3.59-0.33-3.08-6.24-2.88-10.56c0.19-4.15,0.32-8.53,0.36-12.23 c0.21-20.64,1.03-40.98,1.44-61.68c0.08-4.18,0.59-8.85-0.12-12.12c-1.72-7.82-10.21-2.70-14.64-0.48 c-3.26,1.64-5.66,2.70-7.8,5.04c-2.80,3.07-1.98,9.97-2.16,15.6c-0.14,4.51-0.24,9.21-0.24,13.68 c0,25.53-0.81,49.55-1.08,75.12c-0.02,2.34,0.18,4.73-0.48,6.47c-0.70,1.83-2.14,2.38-4.08,3.47 c-8.77,4.95-17.43,9.75-26.16,14.64c-2.67,1.5-6.96,3.11-6.96,6.95c0,3.55,3.14,4.37,5.76,5.64 c8.18,3.96,15.51,7.70,23.64,11.27c3.88,1.70,6.47,2.71,7.32,6.72c0.84,4,0.12,8.63,0.12,12.84 c0,14.07-0.62,26.00-0.72,39.84C173.57,366.93,180.88,364.82,185.41,358.31z M677.29,160.07 c-3.24,5.23-5.56,9.51-8.88,14.64c-1.25,1.93-3.65,5.75-6.72,5.04c-3.47-0.80-0.93-9.86-1.2-12.96 c-0.34-3.93-2.87-8.30-7.44-7.68c-3.70,0.51-6.84,5.02-8.76,8.04c-4.36,6.86-6.99,15.70-10.68,23.04 c-1.92,3.81-3.85,7.52-6.84,10.08c-1.16,0.99-3.18,2.33-5.04,2.03c-1.75-0.27-3.25-3.07-3.96-5.39 c-0.73-2.41-1.16-5.48-1.44-7.92c-0.84-7.42-0.05-16.55-5.64-18.72c-4.11-1.59-7.59,1.50-9.24,3.36 c-1.03,1.17-1.82,2.49-3.36,3c-2.25,0.73-4.49,0.01-6.6,0.12c-6.26,0.32-11.50,3.69-15.36,6.48 c-5.36,3.87-10.10,9.42-13.92,15.12c-3.89,5.82-6.92,12.29-8.88,20.16c-2.04,8.21-2.40,18.71,3.96,22.31 c5.3,3.00,11.72-1.35,15.12-3.84c7.10-5.18,11.12-10.52,16.8-16.92c1.19-1.35,2.50-2.83,3.84-4.56 c1.01-1.30,2.42-4.47,4.08-4.20c1.31,0.21,2.03,3.02,2.64,4.43c0.80,1.87,1.47,3.45,2.27,4.80 c1.68,2.81,4.68,6.60,8.27,7.08c7.53,0.99,12.30-4.07,15.60-8.27c1.69-2.16,3.26-4.38,4.92-7.08 c1.17-1.91,3.08-6.69,5.76-6.35c1.69,0.21,1.70,2.37,2.16,4.68c1.08,5.42,4.14,9.87,10.19,7.32 c3.09-1.30,5.81-4.12,8.15-6.96c5.02-6.07,7.80-11.64,11.64-18.84c1.59-2.99,3.15-8.50,6.6-8.64 c4.35-0.16,5.19,6.59,6,9.83c1.69,6.78,3.96,14.37,9.84,16.92c3.62,1.56,7.78,0.53,10.68-0.72 c3.28-1.41,5.57-3.29,7.56-5.28c2.66-2.66,6.93-7.30,8.28-11.03c0.42-1.17,0.96-4.14-0.84-4.68 c-2.26-0.67-3.95,2.62-6.24,2.87c-3.58,0.39-6.52-2.09-8.04-4.31c-2.71-3.97-3.88-10.29-5.28-16.32 c-1.39-5.99-2.24-12.09-5.64-15.96c-1.37-1.56-3.81-2.89-6.24-2.64C680.93,152.61,679.31,156.81,677.29,160.07z M592.21,191.15c5.93-0.88,2.77,6.48,1.32,9.12c-1.40,2.54-2.89,4.81-4.2,6.95c-1.50,2.47-2.98,4.65-4.56,6.60 c-1.52,1.89-3.56,4.31-5.88,5.27c-1.17,0.49-3.67,0.72-4.56,0.12c-2.10-1.43-0.13-6.77,0.72-8.88 c2.41-5.93,5.02-9.82,9.12-13.91C586.28,194.32,589.04,191.62,592.21,191.15z M398.89,217.55 c-3.52,2.93-7.24,7.16-8.16,12.72c-1.79,10.80,7.86,15.45,18.11,13.56c7.76-1.43,13.85-5.72,17.52-11.03 c1.79-2.60,3.62-6.64,3.24-11.04c-0.64-7.36-7.67-10.95-15.84-10.31C407.41,211.92,402.66,214.40,398.89,217.55z M363.61,225.35c-3.43,5.49-6.2,11.15-9,17.03c-1.79,3.77-3.52,7.77-5.88,11.52c-1.61,2.56-5.22,8.32-9.36,8.04 c-1.95-0.13-3.43-2.19-4.08-3.48c-1.36-2.71-2.12-7.01-2.52-10.80c-0.38-3.68,0.26-9.41-1.32-12.11 c-1.91-3.27-6.08-2.16-8.64-0.23c-3.19,2.40-3.74,5.46-4.92,9.60c-2.41,8.5-5.38,17.07-9.84,23.76 c-1.62,2.43-4.34,6.12-7.68,5.88c-2.02-0.14-3.77-2.40-4.92-4.56c-2.31-4.37-3.72-9.01-4.56-14.16 c-0.48-2.95-0.46-5.71-1.56-7.80c-0.64-1.22-1.96-2.56-3.12-3.11c-3.42-1.64-8.71,0.11-10.92,1.43 c-2.45,1.47-3.19,4.23-5.52,5.16c-3.07,1.22-5.32-0.10-8.52-0.24c-6.51-0.26-10.92,2.74-14.64,6 c-6.9,6.05-13.12,15.51-16.2,25.08c-1.61,5.01-3.13,11.85-1.92,18.11c1.10,5.70,4.75,10.15,10.2,10.43 c6.08,0.31,10.91-3.18,14.76-6c4.30-3.14,7.07-6.32,10.44-10.19c2.28-2.63,5.05-5.31,7.08-8.39 c0.48-0.73,1.63-2.63,2.76-2.52c1.38,0.14,1.83,2.9,2.52,4.56c0.71,1.72,1.64,3.40,2.4,4.68 c1.58,2.68,4.13,6.05,7.32,6.96c3.79,1.08,8.18-1.08,10.8-2.88c6.69-4.58,11.06-11.20,15.12-18.47 c0.77-1.39,2.06-3.42,3.6-3.23c1.39,0.16,1.77,2.44,2.28,3.96c1.50,4.48,4.00,9.09,8.28,10.56 c2.73,0.93,4.80,0.00,6.6-1.08c4.67-2.82,8.08-7.83,11.04-12.47c1.01-1.59,2.17-3.90,4.08-3.84 c3.53,0.12,2.64,6.47,2.64,10.56c0,4.60-0.24,9.13-0.24,13.31c0,9.20-0.18,17.12-0.48,26.64 c-0.40,12.97-0.57,26.59-0.84,39.84c-0.08,4.12-0.77,10.42,1.2,12.12c1.54,1.32,5.43,0.84,9,0.84 c2.95,0,6.59,0.4,8.52-0.24c3.83-1.27,2.97-5.95,3.12-11.27c0.61-22.21,0.59-44.33,1.2-66.24 c0.63-22.70,0.66-43.69,1.2-66.24c0.05-2.22,0.62-7.31-0.12-9.35c-0.65-1.81-2.54-2.49-3.96-2.27 C366.42,220.58,364.94,223.22,363.61,225.35z M267.85,262.67c6.64-1.06,2.58,8.64,1.2,11.39 c-2.84,5.66-6.35,11.69-10.56,16.08c-1.56,1.63-5.92,5.62-8.64,3.60c-2.07-1.54-0.38-7.27,0.36-9.72 c1.03-3.39,2.18-6.14,3.48-8.39c2.72-4.74,7.23-9.80,11.64-12.11C266.06,263.12,266.95,262.81,267.85,262.67z"/></svg>',
    dolcegabbana: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 467.72 225.81" fill="#fff"><path fill-rule="evenodd" clip-rule="evenodd" d="M0,6.50h49.72c11.90,0,23.59,0.88,35.17,2.75 c11.46,1.76,22.27,6.83,32.41,14.99c9.48,8.05,16.86,18.30,22.16,30.76c5.40,12.45,8.38,25.24,8.82,38.48 c0.22,0.88,0.33,1.87,0.33,2.86c0,0.88,0,1.87,0,2.86c0,0.33,0,0.66,0,0.99c0,0.22,0,0.55,0,0.99 c-0.33,13.78-3.19,27.01-8.60,39.91c-5.29,12.79-13.12,23.26-23.48,31.53c-9.15,6.72-18.85,11.02-29.32,13.01 c-10.36,2.09-21.05,3.19-31.86,3.63c-1.76,0-3.63,0-5.51,0c-1.87,0-3.74,0-5.73,0H0V6.50L0,6.50z M36.38,156.34 c1.21,0,2.53,0,3.97,0.11c1.43,0.10,2.97,0.10,4.52,0.10c0.55,0,0.99,0,1.54,0c0.44,0,0.88,0,1.43,0 c1.10,0.22,2.09,0.33,3.19,0.33c1.10,0,2.09,0,2.97,0c1.76,0,3.52-0.10,5.29-0.22c1.76,0,3.52-0.22,5.40-0.33 c5.29-0.43,10.58-1.43,15.76-2.86c5.07-1.54,9.59-3.85,13.34-6.94c5.84-4.96,10.25-11.68,13.23-20.06 s4.52-17.09,4.63-26.13c0-0.22,0-0.44,0-0.66c0-0.33,0-0.66,0-1.10c0-0.33,0-0.66,0-0.99c0-0.22,0-0.55,0-0.99 c-0.11-8.93-1.65-17.64-4.52-25.91c-2.86-8.38-7.16-15.21-12.79-20.50c-4.07-3.85-8.82-6.50-14.22-7.93 c-5.29-1.43-10.80-2.20-16.54-2.42c-1.21-0.22-2.53-0.33-3.74-0.33c-1.21,0-2.53,0-3.74,0H36.38V156.34 L36.38,156.34z M251.05,186.33l-11.13-13.12c-4.74,4.41-10.25,8.05-16.42,10.80c-6.17,2.86-12.56,4.52-18.96,5.07 c-0.66,0.10-1.32,0.22-1.98,0.22s-1.32,0-1.98,0c-1.43,0-2.75-0.11-4.19-0.22c-1.43-0.11-2.75-0.33-4.18-0.43 c-2.75-0.55-5.51-1.32-8.26-2.31c-2.75-0.99-5.29-2.20-7.83-3.74c-4.52-3.09-8.04-7.16-10.80-12.12 c-2.75-5.07-4.41-10.25-4.96-15.54c-0.11-0.66-0.11-1.32-0.11-1.87s0-1.10,0-1.65c0-0.43,0-0.87,0-1.43 c0.11-0.55,0.11-1.10,0.11-1.65c0-0.22,0.11-0.33,0.11-0.43c0.10-0.22,0.10-0.33,0.10-0.66 c0-0.22,0.11-0.55,0.11-0.99c0.11-0.33,0.11-0.66,0.11-0.88c1.43-7.82,4.74-14.33,10.03-19.51 c5.29-5.18,11.13-9.70,17.42-13.78c-3.96-4.18-7.16-8.71-9.81-13.56c-2.64-4.74-3.97-9.81-3.97-14.88 c0-0.99,0-1.98,0.22-3.08c0.11-0.99,0.22-2.09,0.33-2.97c0.22-0.77,0.33-1.43,0.55-2.09 c0.22-0.77,0.44-1.43,0.55-2.09c2.20-6.94,6.50-11.90,12.79-15.10c6.28-3.19,12.9-4.85,20.06-4.85 c8.93,0,17.09,2.42,24.47,7.27c7.38,4.74,11.13,11.90,11.13,21.16v2.31c-0.55,5.84-2.75,10.91-6.50,15.10 c-3.74,4.18-7.82,7.93-12.12,11.35c-0.99,0.55-1.98,1.10-2.86,1.87c-0.88,0.66-1.76,1.32-2.64,1.87l22.38,26.13 c1.21-1.10,2.31-2.20,3.41-3.31c1.10-1.10,2.09-2.20,3.08-3.41c2.31-2.20,4.51-4.52,6.72-6.83 c2.20-2.42,4.3-4.74,6.28-7.16l14.88,15.77c-1.65,1.76-3.41,3.52-5.07,5.28c-1.65,1.76-3.30,3.53-4.96,5.40 c-1.87,1.76-3.63,3.52-5.29,5.29c-1.65,1.76-3.30,3.52-4.96,5.29l24.47,29.54H251.05L251.05,186.33z M187.55,158.88c1.43,1.87,2.86,3.41,4.19,4.62c1.43,1.32,2.86,2.20,4.40,2.97c1.43,0.77,2.75,1.43,4.19,1.76 s2.75,0.55,4.18,0.55c2.97,0,5.73-0.65,8.26-1.76c2.53-1.21,4.96-2.64,7.05-4.18 c1.87-1.32,4.07-3.19,6.39-5.62l-25.02-29.87c-0.55,0.32-1.10,0.77-1.76,1.09c-0.55,0.33-0.99,0.77-1.43,1.10 c-2.64,2.31-5.18,4.85-7.49,7.72c-2.42,2.86-4.07,5.84-5.07,8.93c-0.22,0.77-0.44,1.54-0.55,2.31 c-0.22,0.77-0.22,1.65-0.22,2.42c0,1.43,0.22,2.75,0.77,4.07S186.77,157.66,187.55,158.88L187.55,158.88z M207.61,101.54c0.22-0.11,0.33-0.22,0.44-0.33c0.22-0.11,0.32-0.11,0.66-0.33c0.11-0.11,0.33-0.22,0.44-0.44 c0.11-0.11,0.22-0.11,0.44-0.11c2.75-1.98,5.29-4.07,7.71-6.17c2.31-2.20,3.85-5.07,4.63-8.49v-2.53 c0-3.63-1.32-6.61-3.85-8.82c-2.42-2.20-5.18-3.52-8.15-3.97c-0.22,0-0.55,0-0.77,0c-0.33,0-0.55,0-0.88,0 c-0.11,0-0.33,0-0.55,0c-0.11,0-0.44,0-0.66,0c-2.20,0.22-4.40,1.21-6.39,2.86c-1.98,1.54-3.19,3.97-3.41,7.16 c0,0.11-0.11,0.33-0.11,0.55c-0.11,0.22-0.11,0.44-0.11,0.77c0,0.11-0.11,0.22-0.11,0.44c-0.11,0.22-0.11,0.44-0.11,0.77 c0,2.75,0.77,5.40,2.31,7.71c1.54,2.42,3.19,4.74,4.96,6.94c0.77,0.66,1.32,1.32,1.87,1.98 C206.51,100.22,207.06,100.88,207.61,101.54L207.61,101.54z M467.71,89.75v6.06c0,16.53-2.75,31.97-8.27,46.41 s-16.09,26.13-32.08,35.06c-5.07,3.30-10.58,5.73-16.75,7.60c-6.06,1.76-12.12,3.08-18.19,3.85 c-2.20,0.11-4.30,0.33-6.28,0.43c-2.09,0-4.08,0.11-6.06,0.11c-1.21,0-2.31,0-3.52,0c-1.21,0-2.31-0.11-3.53-0.33 c-14.77-0.87-28.88-4.96-42.66-12.12c-13.67-7.05-24.81-16.64-33.18-28.66c-4.18-6.39-7.49-13.34-10.03-20.61 c-2.53-7.28-4.18-14.66-5.07-22.16c-0.11-1.43-0.33-3.08-0.44-4.63c0-1.65-0.11-3.30-0.11-4.96 c0-17.53,4.52-34.18,13.67-50.05c9.15-15.87,22.05-27.89,38.70-36.05c3.52-1.76,7.16-3.19,10.91-4.30 c3.74-1.21,7.49-2.20,11.46-3.19c3.74-0.77,7.38-1.32,11.13-1.65C371.13,0.11,374.77,0,378.29,0 c0.33,0,0.77,0,1.32,0c0.44,0,0.88,0,1.32,0c14.33,0.33,28.22,3.74,41.79,10.03c13.45,6.39,25.13,15.21,34.95,26.46 l-26.46,19.29c-7.27-7.16-14.88-12.67-23.04-16.64c-8.15-3.85-16.87-5.84-26.02-5.84c-2.97,0-6.06,0.22-9.15,0.55 c-3.19,0.44-6.39,0.99-9.70,1.76c-13.56,4.18-23.70,12.02-30.65,23.48c-6.83,11.57-10.25,23.70-10.25,36.71 c0,0.88,0,1.87,0.10,2.97c0.11,0.99,0.33,1.98,0.44,2.97c0,0.55,0.11,1.10,0.22,1.54s0.10,0.99,0.10,1.54 c0.22,0.44,0.33,0.88,0.44,1.43c0.11,0.55,0.11,1.10,0.11,1.43c2.42,14.22,8.49,25.46,18.41,33.52 c9.92,8.04,20.62,13.00,32.19,14.66c1.54,0.43,3.30,0.65,5.07,0.77s3.41,0.11,4.96,0.11 c11.02,0,20.72-2.97,29.44-8.82c8.6-5.95,12.89-14.33,12.89-25.35l0.55-1.21h-44.98V89.75H467.71L467.71,89.75z M127.23,205.74h2.75h0.22h3.96c4.85,0,8.93,4.29,8.93,9.70c0,5.29-4.08,9.59-8.93,9.70h-3.96l0,0h-0.33h-2.64 V205.74L127.23,205.74z M130.21,208.05v14.77h3.19c4.41-0.11,6.61-3.63,6.61-7.28c0-3.75-2.20-6.83-5.84-7.38 L130.21,208.05L130.21,208.05z M154.80,205.3c5.95,0,10.69,4.52,10.69,10.14c0,5.62-4.74,10.14-10.69,10.14 c-5.84,0-10.69-4.52-10.69-10.14C144.10,209.82,148.96,205.3,154.80,205.3L154.80,205.3z M154.80,207.72 c4.30,0,7.82,3.41,7.82,7.72c0,4.18-3.52,7.60-7.82,7.60c-4.18,0-7.71-3.41-7.71-7.60 C147.08,211.14,150.61,207.72,154.80,207.72L154.80,207.72z M166.38,205.74h2.86v17.09h5.51v2.31h-5.51h-1.32h-1.54 V205.74L166.38,205.74z M184.02,205.19c2.20,0,4.30,0.65,6.06,1.76v3.53c-1.43-1.76-3.63-2.87-6.06-2.87 c-4.30,0-7.71,3.53-7.71,7.83c0,4.18,3.41,7.71,7.71,7.71c2.42,0,4.63-1.09,6.06-2.86v3.63 c-1.76,1.10-3.86,1.76-6.06,1.76c-5.84,0-10.69-4.63-10.69-10.25C173.32,209.82,178.17,205.19,184.02,205.19 L184.02,205.19z M193.94,222.83h6.94v2.31h-6.94h-2.97v-2.31v-6.83v-2.31v-5.73v-2.20h2.97h6.94v2.20h-6.94v5.73 h6.94v2.31h-6.94V222.83L193.94,222.83z M211.80,223.82c-0.33,0.33-0.66,0.55-1.10,0.77 c-0.33,0.22-0.77,0.33-1.21,0.43c-0.11,0-0.22,0-0.33,0.11c-0.11,0-0.22,0-0.33,0c-0.33,0-0.55-0.11-0.88-0.11 c-0.33-0.10-0.55-0.22-0.88-0.43c-0.22-0.22-0.44-0.55-0.66-0.88c-0.11-0.32-0.22-0.65-0.33-0.99v-0.11 c0-0.10,0-0.10,0-0.10c0-0.11,0-0.11,0-0.11c0-0.10,0-0.10,0-0.22l0,0h0.11c0-0.10,0-0.10,0-0.10s0,0,0-0.11 c0.10-0.55,0.33-0.99,0.77-1.43c0.44-0.32,0.88-0.65,1.32-0.99c-0.22-0.32-0.44-0.65-0.66-0.99 c-0.22-0.22-0.33-0.65-0.33-0.99v-0.11c0-0.10,0-0.10,0-0.22l0,0l0,0c0-0.11,0-0.11,0-0.11c0.11,0,0.11-0.10,0.11-0.10 c0.11-0.43,0.33-0.77,0.66-1.10c0.44-0.22,0.77-0.33,1.21-0.33c0,0,0,0,0.11,0l0,0h0.11c0,0,0,0,0.11,0 c0.44,0,0.99,0.22,1.43,0.55c0.33,0.33,0.55,0.77,0.55,1.43c0,0.55-0.10,0.99-0.44,1.32 c-0.44,0.43-0.77,0.77-1.21,0.99l2.09,2.53c0.11-0.22,0.33-0.43,0.55-0.77c0.22-0.22,0.33-0.43,0.55-0.65 l0.66,0.65c-0.11,0.22-0.33,0.44-0.44,0.66s-0.33,0.43-0.55,0.65c0,0,0,0-0.11,0.11c0,0,0,0.10-0.11,0.10l1.54,1.76 h-1.32L211.80,223.82L211.80,223.82z M209.27,224.15c0.33,0,0.66-0.11,0.99-0.33c0.22-0.22,0.55-0.43,0.77-0.66 c0.10,0,0.10,0,0.10,0s0,0,0.11-0.10l-2.42-2.75l0,0c0,0.11,0,0.11-0.11,0.11l0,0c-0.11,0.10-0.11,0.10-0.11,0.10 c-0.22,0.11-0.33,0.22-0.55,0.33c-0.22,0.22-0.33,0.33-0.44,0.55c-0.10,0-0.10,0.11-0.10,0.22 c-0.11,0.11-0.11,0.22-0.11,0.33c-0.11,0.11-0.11,0.22-0.11,0.22c0,0.11,0,0.22,0,0.33c0,0.43,0.11,0.77,0.44,1.21 c0.44,0.33,0.77,0.44,1.32,0.44l0,0h0.11l0,0l0,0C209.16,224.15,209.16,224.15,209.27,224.15L209.27,224.15z M208.38,217.32c0,0.10,0,0.10,0,0.10l0,0v0.11l0,0c0,0.22,0,0.43,0.11,0.65c0.11,0.22,0.33,0.44,0.44,0.55 c0.11,0.11,0.11,0.11,0.22,0.22l0.11,0.11h0.11c0,0,0.11,0,0.11-0.11c0.22-0.10,0.44-0.22,0.66-0.43 c0.22-0.22,0.33-0.43,0.44-0.77l0,0c0-0.11,0-0.11,0-0.11l0,0c0-0.10,0-0.10,0-0.10c0-0.33-0.11-0.55-0.33-0.77 c-0.22-0.11-0.44-0.22-0.66-0.22c-0.11,0-0.11,0-0.11,0s0,0-0.11,0l0,0l0,0c-0.22,0-0.44,0-0.66,0.22 C208.5,216.87,208.38,217.09,208.38,217.32L208.38,217.32z M229.66,205.08c3.85,0,7.27,1.98,9.26,4.85l-2.53,1.32 c-1.43-2.20-3.86-3.64-6.61-3.64c-4.41,0-7.82,3.53-7.82,7.83c0,4.29,3.41,7.71,7.82,7.71 c3.63,0,6.50-1.76,6.72-5.51h-6.28v-2.31h6.06c0,0,3.08,0,3.31,0c0,0,0-5.95,0,0.11s-3.31,10.36-9.92,10.36 c-6.61,0-10.80-4.62-10.80-10.36C218.86,209.70,223.71,205.08,229.66,205.08L229.66,205.08z M237.93,225.14 l8.05-19.40h1.87l8.04,19.40h-3.08l-2.20-5.51h-7.38l-2.20,5.51H237.93L237.93,225.14z M244.33,217.20l2.64-6.94 l2.53,6.94H244.33L244.33,217.20z M284.13,225.14l7.93-19.40h1.87l8.04,19.40h-3.08l-2.20-5.51h-7.39l-2.20,5.51 H284.13L284.13,225.14z M290.42,217.20l2.64-6.94l2.64,6.94H290.42L290.42,217.20z M322.50,225.14l8.05-19.40h1.87 l8.05,19.40h-3.08l-2.31-5.51h-7.27l-2.20,5.51H322.50L322.50,225.14z M328.90,217.20l2.53-6.94l2.64,6.94H328.90 L328.90,217.20z M262.85,207.94c1.98,0.22,2.64,0.99,2.64,2.97c0,1.87-1.32,2.86-2.97,2.86h-2.53v-5.84H262.85 L262.85,207.94L262.85,207.94z M263.07,216.10h0.10c1.43,0,3.97,0.33,3.97,3.53c0,2.53-2.20,3.19-4.3,3.19h0.43 h-3.30v-6.72h2.53H263.07L263.07,216.10z M259.33,225.14h0.65h4.30l0,0c3.41,0,5.95-2.31,5.95-5.51 c0-2.53-1.54-4.40-3.75-5.18c1.21-0.77,1.87-2.20,1.87-3.97c0-2.87-1.87-4.74-4.85-4.74c-1.54-0.11-3.19,0-4.74,0 h-0.11c0,0,0,0-0.10,0l0,0h-1.54v19.40H259.33L259.33,225.14z M277.63,207.94c1.87,0.22,2.53,0.99,2.64,2.97 c0,1.87-1.32,2.86-2.97,2.86h-2.53v-5.84H277.63L277.63,207.94L277.63,207.94z M277.74,216.10c0.11,0,0.11,0,0.11,0 c1.43,0,3.96,0.33,3.96,3.53c0,2.53-2.20,3.19-4.29,3.19h0.55h-3.30v-6.72h2.53H277.74L277.74,216.10z M273.99,225.14h0.77h4.30l0,0c3.41,0,5.84-2.31,5.84-5.51c0-2.53-1.54-4.40-3.74-5.18 c1.32-0.77,1.98-2.20,1.98-3.97c0-2.87-1.98-4.74-4.85-4.74c-1.65-0.11-3.19,0-4.85,0l0,0c-0.10,0-0.10,0-0.10,0 h-0.11h-1.54v19.40H273.99L273.99,225.14z M303.32,205.74h1.87l13.56,14.33v-14.33h2.64v19.40h-1.98l-13.34-14.22 v14.22h-2.75V205.74L303.32,205.74z"/></svg>',
    chanel: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3000 500.09" fill="#fff"><defs /><path d="M 248.17,20 C 123.14,20 20,115.63 20,250.04 c 0,134.40 103.14,230.04 228.17,230.04 85.64,0 161.28,-46.23 200.04,-117.50 l -77.51,-44.38 c -22.50,46.25 -68.14,74.37 -122.52,74.37 -78.14,0 -137.52,-58.13 -137.52,-142.53 0,-84.39 59.38,-142.53 137.52,-142.53 54.38,0 100.02,28.13 122.52,74.39 l 77.51,-44.38 C 409.46,66.26 333.82,20 248.17,20 Z m 309.42,11.24 0,437.57 87.52,0 0,-187.52 218.79,0 0,187.54 87.51,0 0,-437.59 -87.51,0 0,162.53 -218.79,0 0,-162.53 -87.52,0 z m 675.15,0 -193.80,437.59 95.65,0 43.12,-100.01 228.78,0 43.14,100.01 95.63,0 -193.77,-437.59 -118.77,0 z m 400.07,0 0,437.59 81.25,0 0,-344.44 234.43,344.44 78.14,0 0,-437.59 -81.26,0 0,290.07 -196.90,-290.07 -115.65,0 z m 562.59,0 0,437.59 325.08,0.01 0,-81.26 -243.82,0 0,-100.01 200.04,0 0,-81.28 -200.04,0 0,-93.77 231.29,0 0,-81.26 -312.56,0 z m 465.73,0 0,437.59 0,0.01 318.82,0 0,-87.51 -231.29,0 0,-350.09 -87.52,0 z m -1369.03,71.88 79.40,184.42 -158.80,0 79.40,-184.42 z" /></svg>',
    rolex: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 101.5 18.4" fill="#fff"><defs /><g fill="#fff" transform="translate(-0.9,-38.7)"><path d="M 19.6,55.2 18.5,51.9 C 18,50.4 17.6,49.8 16.8,49 c -0.5,-0.5 -1.3,-0.7 -1.9,-0.9 2.1,-0.3 3.7,-2.2 3.7,-4.4 0,-2.4 -2,-4.4 -4.4,-4.4 0,0 -0.1,0 -0.1,0 v 0 H 7.4 3.4 1 v 1.3 H 3.4 V 55.2 H 0.9 v 1.3 h 6.4 v 0 H 9.8 V 55.2 H 7.4 v -7 h 1.9 c 0.1,0 0.1,0 0.2,0 h 0.4 c 0.6,0 1.1,0.1 1.6,0.2 0.4,0.1 0.9,0.3 1.2,0.5 0.4,0.3 0.9,0.7 1.3,1.3 0.1,0.2 0.2,0.4 0.3,0.5 0.7,1.4 1.2,3.3 1.7,5.7 h 3 v 0 h 2.7 v -1.3 z m -8,-8.3 H 7.4 v -6.3 h 4.2 c 1.8,0.1 3.2,1.3 3.2,3.1 0,1.8 -1.4,3.1 -3.2,3.2 z" fill="#fff" /><path d="m 31.9,38.7 c -5.2,0 -9.3,4.2 -9.3,9.2 0,5 4.2,9.2 9.3,9.2 5.2,0 9.3,-4.2 9.3,-9.2 0,-5 -4.1,-9.2 -9.3,-9.2 z m 3.9,14.5 c -0.3,0.4 -0.7,0.8 -1.1,1.1 -0.7,0.5 -1.5,0.9 -2.3,0.9 -0.2,0 -0.3,0 -0.5,0 -0.2,0 -0.3,0 -0.5,0 -0.8,0 -1.6,-0.4 -2.3,-0.9 C 28.7,54 28.3,53.6 28,53.2 27,51.9 26.4,50 26.4,47.9 c 0,-2 0.5,-3.7 1.4,-5.1 0.5,-0.9 1.2,-1.6 2.2,-2 0,0 0,0 0,0 0,0 0.1,0 0.1,-0.1 0.1,-0.1 0.2,-0.1 0.4,-0.1 0.4,-0.1 0.9,-0.2 1.3,-0.2 0.5,0 0.9,0.1 1.3,0.2 0.1,0 0.3,0.1 0.4,0.1 0,0 0.1,0 0.1,0.1 0,0 0,0 0,0 0.9,0.4 1.7,1.1 2.2,2 0.9,1.3 1.4,3.1 1.4,5.1 0.2,2.1 -0.4,4 -1.4,5.3 z" fill="#fff" /><path d="m 59.7,49.8 h -1.3 v 2.6 c 0,1.6 -1.3,2.8 -2.9,2.8 0,0 0,0 0,0 v 0 H 51.5 50 V 40.6 h 2.5 V 39.3 H 50 v 0 h -0.3 -6.2 v 1.3 H 46 v 14.6 h -2.5 v 1.3 h 14.9 1.1 0.1 0.1 v 0 0 -4.2 0 z" fill="#fff" /><path d="m 79.5,39.4 v 0 h -0.1 -4 -12.9 v 1.3 H 65 v 14.6 h -2.5 v 1.3 0 h 12.9 2.9 1.1 0.1 v 0 h 0.1 v -4.2 -1.9 h -1.3 v 2 0 c 0,1.6 -1.3,2.8 -2.9,2.8 0,0 0,0 0,0 v 0 h -4.6 v 0 H 69 68.9 v -7 -0.3 h 1.3 c 0,0 0,0 0,0 H 71 v 0 c 1.2,0 2.1,1 2.1,2.1 0,0 0,0 0,0 v 0 0.7 0 0.3 h 1.2 v -0.1 -3 0 -1.1 0 -2.9 -0.1 h -1.2 v 0.8 0 c 0,0 0,0 0,0 0,1.2 -0.9,2 -2.1,2 v 0 h -0.8 -0.8 -0.5 v -6.2 h 0.1 3.7 c 0,0 0,0 0.1,0 h 2.6 c 1.6,0 2.8,1.3 2.9,2.8 v 0 1.8 h 1.3 v -1.7 z" fill="#fff" /><path d="m 101.8,55.3 c -1.2,0 -1.5,-0.4 -2.5,-1.5 l -5.7,-7.1 3.8,-4.5 v 0 c 1,-1.2 1.3,-1.6 2.6,-1.6 h 0.8 0.2 V 39.3 H 100.8 97 96.8 94.1 94 v 1.3 h 0.2 1.4 v 0 c 0,0 0,0 0,0 0.3,0 0.6,0.3 0.6,0.6 0,0.1 0,0.2 -0.1,0.3 l -3.3,4 -2.8,-3.2 -0.5,-0.7 c -0.1,-0.1 -0.1,-0.2 -0.1,-0.4 0,-0.3 0.3,-0.6 0.6,-0.6 h 1.5 v -1.3 h -2.7 -3.9 -2.1 v 1.3 h 0.4 c 1.1,0.1 1.4,0.4 2.3,1.4 l 5,6.3 -4.5,5.4 v 0 c -1,1.2 -1.3,1.6 -2.6,1.6 h -0.8 -0.3 v 1.3 h 0.3 4.3 0.3 2.3 0.3 v -1.3 h -0.3 -1.6 v 0 c 0,0 0,0 0,0 -0.3,0 -0.6,-0.3 -0.6,-0.6 0,-0.1 0.1,-0.3 0.1,-0.4 l 4,-4.8 3.3,4.2 0.5,0.6 c 0.1,0.1 0.1,0.2 0.1,0.4 0,0.3 -0.3,0.6 -0.6,0.6 0,0 0,0 0,0 v 0 h -1.6 v 1.3 0 0 h 9.3 v -1.3 z" fill="#fff" /></g></svg>',
    lexus: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130.89 96.26" fill="#fff"><defs /><path d="m 66.98,5.24 c 2.06,0.05 1.84,1.50 1.50,2.00 -6.08,9.46 -20.45,26.11 -30.91,44.39 -1.73,2.96 -3.02,5.14 -3.02,8.39 0,4.40 2.75,9.61 8.27,11.85 3.63,1.45 5.92,1.50 9.84,1.55 29.12,0.90 40.80,0.11 66.86,-0.77 1.50,-0.00 2.90,-1.01 3.40,-1.63 5.03,-5.25 7.94,-14.69 7.94,-23.03 0,-18.56 -13.36,-35.28 -34.22,-43.32 l -3.34,4.29 C 111.6,16.54 121.04,31.62 121.04,47.78 c 0,3.63 -0.61,7.15 -1.73,10.52 -0.82,2.34 -1.84,3.69 -4.80,3.73 -21.23,0.45 -33.26,0.78 -54.56,0.22 -2.74,-0.05 -3.63,-1.05 -4.08,-3.23 -0.34,-1.29 -0.05,-2.36 0.83,-3.97 11.29,-20.00 30.97,-42.88 34.83,-48.30 0.73,-1.00 0.38,-3.02 -2.13,-3.69 C 82.02,0.88 73.75,-9.61e-8 65.36,-9.61e-8 27.39,0.15 0.61,21.51 -7.53e-7,48.01 1.52,79.83 29.18,96.26 65.36,96.26 c 22.14,0 42.42,-7.82 54.28,-20.23 l -10.96,0.44 c -10.12,9.00 -26.33,13.81 -43.11,13.81 -30.57,0 -55.46,-15.20 -55.46,-42.49 0,-23.47 24.88,-42.59 55.46,-42.59 z" style="fill:#fff;fill-rule:evenodd" /></svg>',
    ysl: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 183.81 18" fill="#fff"><path d="M9.35,8C5,6.86,4.24,6.69,4.24,5.38s1.4-1.95,2.59-1.95c1.8,0,3.27.53,3.4,2.59h3.66c0-4-3.3-5.53-6.89-5.53C3.89.49.58,2.18.58,5.69c0,3.23,2.58,4.21,5.13,4.89s5.1,1,5.1,2.84-2,2.14-3.34,2.14c-2,0-3.81-.89-3.81-3.18H0c-.06,4.22,3.52,6.11,7.31,6.11,4.67,0,7.14-2.36,7.14-5.52C14.45,9.08,10.61,8.29,9.35,8Z" transform="translate(0 -0.49)"/><path d="M32.47.89h3.77v17.2H32.47Z" transform="translate(0 -0.49)"/><path d="M50.05,12.42h0L42.83.89H39.08V18.07h3.53V6.57h.06l7.15,11.5h3.77v-14h5v14h3.78v-14h5.16V.89H50.05Z" transform="translate(0 -0.49)"/><path d="M20.91.89,14.38,18.07h3.84l1.34-3.83H26l1.3,3.83H31.2L24.79.89Zm-.36,10.54,2.23-6.31h.06L25,11.43Z" transform="translate(0 -0.49)"/><path d="M144,10.69h8.33V7.75H144V4.06H153V.89H140.19V18.07h13V14.9H144Z" transform="translate(0 -0.49)"/><path d="M166.38.89V12.42h0L159.16.89h-3.74V18.07H159V6.57H159l7.14,11.5h3.78v-14h5v14h3.77v-14h5.15V.89Z" transform="translate(0 -0.49)"/><path d="M134.74,10V9.94a4.23,4.23,0,0,0,2.72-4.31,4.72,4.72,0,0,0-5-4.74h-9.26V18.07h3.77V11.36h3.78c1.9,0,2.59.79,2.87,2.59a18.14,18.14,0,0,0,.6,4.12H138c-.68-1-.65-3-.72-4.06C137.13,12.28,136.6,10.48,134.74,10Zm-3.65-1.33H127V3.83h4.13c1.69,0,2.6.72,2.6,2.38S132.76,8.66,131.09,8.66Z" transform="translate(0 -0.49)"/><path d="M116.62,11.57c0,2.55-.86,3.73-3.55,3.73-3.06,0-3.53-1.85-3.53-3.73V.89h-3.78V11.57c0,4.67,2.69,6.9,7.32,6.9s7.33-2.26,7.33-6.9V.89h-3.77V11.57Z" transform="translate(0 -0.49)"/><path d="M94.87.89,88.34,18.07h3.83l1.34-3.83h6.43l1.29,3.83h3.92L98.74.89ZM94.5,11.43l2.24-6.31h.06L99,11.43Z" transform="translate(0 -0.49)"/><path d="M79,.89H75.18V18.07H87.33V14.9H79Z" transform="translate(0 -0.49)"/></svg>',
    givenchy: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260.13 195.68" fill="#fff"><g><path fill-rule="evenodd" clip-rule="evenodd" d="M74.44,55.69h50.24V44.63H85.19V11.04h27.99v10.74H102.44v11.79h22.09V0 h-50.24L74.44,55.69L74.44,55.69z M185.69,55.69h-50.24V44.63h39.50V11.04h-27.99v10.74h10.74v11.79h-22.09V0h50.24 L185.69,55.69L185.69,55.69z M74.44,66.76h50.24v11.04H85.19v33.58h27.99v-10.74H102.44V88.85h22.09v33.59h-50.24 L74.44,66.76L74.44,66.76z M185.69,66.76h-50.24v11.04h39.50v33.58h-27.99v-10.74h10.74V88.85h-22.09v33.59h50.24 L185.69,66.76L185.69,66.76z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M225.11,160.63h7.21l10.42,13.47l10.01-13.48h7.36l-14.08,18.48v13.69 h-6.58v-13.77L225.11,160.63L225.11,160.63z M216.68,160.62h5.81v32.88h-5.81v-14.18h-16.94v14.18h-5.80v-32.88 h5.80v13.11h16.94V160.62L216.68,160.62z M188.68,191.91v-6.70c-3.78,3.23-10.53,5.11-16.35,4.56 c-11.93-1.13-14.31-14.19-7.16-20.10c5.58-4.61,16.19-3.41,23.44,1.76v-6.61 c-19.61-12.20-42.53,4.25-31.31,23.00C162.77,196.98,176.65,197.85,188.68,191.91L188.68,191.91z M119.79,194.03 h6.02v-22.29l20.62,22.29h5.50v-33.40h-5.96l0.19,22.56l-20.62-22.42h-5.7L119.79,194.03L119.79,194.03z M48.52,160.62h7.33l10.62,25.06l10.55-25.06h7.33l-15.05,33.01h-5.45L48.52,160.62L48.52,160.62z M87.60,160.62 h6.31h20.72v5.81H93.92v7.86h13.09v5.65H93.92v8.25h20.72v5.38H93.92h-6.31v-5.38v-8.25v-5.65v-7.86V160.62 L87.60,160.62z M40.26,160.62h5.43v33.10h-5.43V160.62L40.26,160.62z M35.18,171.24l-0.08-6.80 c-5.54-2.94-12.52-4.40-18.88-3.57c-26.60,3.44-20.72,45.16,19.69,29.55v-12.6H20.87v5.39h9.12v3.62 c-25.97,7.19-26.54-14.29-17.49-19C19.89,163.98,33.04,168.48,35.18,171.24L35.18,171.24z"/></g></svg>',
    tiffany: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 634 70" fill="#fff"><path fill-rule="evenodd" clip-rule="evenodd" d="M523.18 70C533.49 70 543.66 65.44 547.81 62.10L549.28 47.24H547.67C544.19 65.04 531.21 67.72 523.72 67.72C509.53 67.72 500.69 56.21 500.69 36.53C500.69 13.11 510.06 3.21 523.45 3.21C535.23 3.21 543.93 12.31 547.00 22.75H548.61L547.00 0H545.40C545.00 4.01 543.52 5.21 541.38 5.21C537.37 5.21 532.42 0.93 522.64 0.93C504.84 0.93 489.59 16.06 489.59 36.53C489.45 54.20 503.51 70 523.18 70Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M233.95 14.05L245.06 42.42H223.24L233.95 14.05ZM223.91 68.79V67.05C219.49 67.05 216.68 66.25 216.68 62.10C216.68 60.36 217.08 58.22 218.15 55.54L222.30 44.70H245.99L252.42 60.63C253.09 62.23 253.22 63.04 253.22 63.70C253.22 65.71 251.08 67.05 247.73 67.05H246.66V68.79H272.23V67.05C267.94 67.05 265.80 64.91 262.99 58.62L238.1 0H236.89L215.61 55.00C211.33 65.85 207.45 67.05 202.36 67.05V68.79H223.91Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M437.39 66.11C427.75 66.11 422.66 59.42 422.66 51.39C422.66 44.70 424.94 38.54 432.03 34.79L450.91 59.29C446.35 64.11 441.80 66.11 437.39 66.11ZM436.05 26.36C432.84 22.21 429.89 17.80 429.89 12.58C429.89 7.49 433.24 2.94 438.86 2.94C444.88 2.94 448.36 8.16 448.36 14.72C448.36 20.07 446.89 25.83 438.59 29.71L436.05 26.36ZM432.84 69.99C439.39 69.99 446.09 67.72 452.51 61.16L453.45 62.23C455.46 64.64 457.06 67.32 457.86 68.79H479.82V67.05C472.05 67.05 467.50 65.85 458.00 54.07C469.91 36.27 471.38 34.93 477.94 34.93V33.19H454.92V34.93C459.87 34.93 461.88 36.80 461.88 40.01C461.88 43.09 460.01 47.38 456.66 52.33L439.93 31.45C451.98 25.96 454.65 19.13 454.65 14.45C454.65 6.55 448.23 0.80 439.26 0.80C429.62 0.80 422.93 8.69 422.93 16.86C422.93 21.81 425.21 26.09 430.03 32.12L430.83 33.05C416.51 40.15 413.70 48.45 413.70 54.20C413.70 64.91 424.27 69.99 432.84 69.99Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M589.83 67.85C578.46 67.85 567.88 57.68 567.88 35.46C567.88 13.25 578.46 3.07 589.83 3.07C601.21 3.07 611.78 13.38 611.78 35.46C611.65 57.68 601.21 67.85 589.83 67.85ZM589.83 70C608.30 70 623.03 54.47 623.03 35.33C623.03 16.32 608.30 0.66 589.83 0.66C571.36 0.66 556.64 16.32 556.64 35.33C556.64 54.47 571.36 70 589.83 70Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M43.62 68.79V67.05H41.75C35.86 67.05 35.05 65.71 35.05 58.89V4.14H38.13C50.18 4.14 55.53 7.76 58.74 15.65H60.35L57.14 2.00H3.20L-0.00 15.65H1.59C4.81 7.76 10.16 4.14 22.21 4.14H25.28V58.89C25.28 65.71 24.48 67.05 18.59 67.05H16.72V68.79H43.62Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M93.54 68.79V67.05H92.47C86.58 67.05 85.78 65.71 85.78 58.89V11.91C85.78 5.21 86.58 3.74 92.47 3.74H93.54V2.00H68.11V3.74H69.18C75.07 3.74 75.88 5.08 75.88 11.91V58.89C75.88 65.71 75.07 67.05 69.18 67.05H68.11V68.79H93.54Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M132.76 68.79V67.05H129.68C124.19 67.05 123.39 65.71 123.39 58.89V34.53H128.21C138.38 34.53 142.53 36.94 142.80 45.50H144.40V21.95H142.80C142.53 31.18 136.51 32.65 128.21 32.65H123.39V4.01H129.55C143.47 4.01 149.76 5.75 153.24 15.79H154.84L152.03 2.00H105.86V3.74H107.46C112.95 3.74 113.89 5.08 113.89 11.91V58.89C113.89 65.71 113.08 67.05 107.46 67.05H105.86V68.79H132.76Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M187.37 68.79V67.05H184.29C178.80 67.05 178.00 65.71 178.00 58.89V34.53H182.82C192.99 34.53 197.14 36.94 197.41 45.50H199.01V21.95H197.41C197.14 31.18 191.12 32.65 182.82 32.65H178.00V4.01H184.16C198.08 4.01 204.37 5.75 207.85 15.79H209.45L206.64 2.00H160.47V3.74H162.07C167.56 3.74 168.50 5.08 168.50 11.91V58.89C168.50 65.71 167.69 67.05 162.07 67.05H160.47V68.79H187.37Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M329.38 69.59V11.24C329.38 6.29 331.65 3.61 335.80 3.61V1.87H318.67V3.61H320.41C324.56 3.61 326.83 6.29 326.83 11.24V51.93L289.22 1.87H270.89V3.61C274.90 3.61 278.92 4.68 282.67 9.63V59.42C282.67 64.37 280.39 67.05 276.24 67.05V68.79H293.77V67.05H291.50C287.35 67.05 285.07 64.37 285.07 59.42V12.44L328.04 69.46H329.38V69.59Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M387.46 68.79V67.05H384.65C379.70 67.05 378.90 66.25 378.90 61.30V37.07L393.22 14.85C399.78 4.68 402.05 3.61 408.21 3.61V1.87H384.79V3.61C390.27 3.61 392.42 5.08 392.42 8.43C392.42 10.97 390.94 13.65 388.94 16.73L377.29 35.20L362.30 10.03C361.23 8.29 360.7 7.09 360.7 6.02C360.7 4.68 361.50 3.74 364.44 3.74H367.25V2.00H340.89V3.74C346.11 3.74 348.11 4.14 351.46 9.77L369.13 39.08V61.43C369.13 66.38 368.32 67.18 363.37 67.18H360.56V68.92H387.46V68.79Z" fill="#fff"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M628.25 69.06C631.46 69.06 634.00 66.52 634.00 63.30C634.00 60.09 631.46 57.55 628.25 57.55C625.04 57.55 622.49 60.09 622.49 63.30C622.36 66.52 625.04 69.06 628.25 69.06Z" fill="#fff"></path></svg>',
    harley: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1055.5 818.4" fill="#fff"><g transform="translate(-12.9,-132.60)"><g><path d="M 415.8,727.9 400,684.6 h -29.6 l 29.5,68.8 v 68.8 c 3,1.9 19.8,11.9 27.1,15.9 V 763 l 37.8,-78.3 H 435.2 L 415.9,728 Z" /><path d="m 468.2,703.9 v 143.4 c 0,6.3 3.6,12.9 8.2,15.5 2.9,1.7 39,17.2 61.2,20.1 v -26.5 c -15.6,-2.2 -35.8,-9.7 -35.8,-9.7 -3.4,-1.3 -5.6,-4.1 -5.8,-7.8 V 717 c 0,-4.8 4,-8.6 9,-8.6 h 32.5 v -23.6 h -49.2 c -11.2,0 -20.2,8.6 -20.2,19.3 z" /><path d="m 328.8,740.9 v -24.7 c 0,-4.8 4,-8.6 9,-8.6 h 23.8 V 684.7 H 321.2 C 310,684.7 301,693.3 301,704 v 40.4 c 0,6.3 1.8,10.2 8.2,15.5 3.2,2.7 40.2,30.4 63.5,45 v -28.2 c -15.6,-10.1 -38.1,-26.2 -38.1,-26.2 -3.3,-2.4 -5.7,-5.9 -5.7,-9.6 z" /><path d="M 578.8,684.6 H 551 v 198.5 c 18.7,-2.6 40.2,-11.3 62,-20.8 v -26.5 c -8.2,4 -28.1,12.2 -34.2,13.8 z" /><path d="m 650.3,805.4 v -40.5 h 29.3 v -22.7 h -29.3 v -25.5 c 0,-4.7 3.8,-8.4 8.7,-8.4 h 29.6 v -23.6 h -45.9 c -11.2,0 -20.2,8.7 -20.2,19.3 v 126.4 c 0.6,25.3 24.4,14.3 25.7,13.6 3.5,-1.7 33.7,-19.3 40.8,-24 v -27.5 c 0,0 -24.9,14.4 -31.2,18.1 -4,2.4 -7.5,1.1 -7.5,-5.1 z" /><path d="m 780.1,736.6 c 0,-7.9 -6.7,-12.2 -15.3,-12.2 h -33.2 c -2.4,0 -4.3,-1.9 -4.3,-4.1 v -7.9 c 0,-2.3 1.6,-4.1 4,-4.1 h 46.6 v -23.6 l -59,-0.2 c -9,0 -16.4,6.2 -16.4,13.9 v 34.9 c 0,7.6 6.6,12.5 14.8,12.5 0,0 25.7,-0.2 29.2,-0.2 6,0 6.2,4.3 2.7,6.8 -7.8,5.8 -46.6,31.6 -46.6,31.6 0,0 0.2,24.8 0.2,27.3 10.4,-5.8 63.3,-43.3 69.8,-48.8 6.5,-5.5 7.2,-11.3 7.4,-15 0.1,-2.6 0,-10.8 0,-10.8 z" /><path d="m 526.6,395.5 h 26.8 V 253 c 4.6,3.3 29.9,17.7 34.4,19.5 0,-5 0.2,-24.9 0.2,-27.1 -18,-9.7 -36.8,-20.6 -47.5,-28.2 -10.3,7.3 -37.5,22.8 -47.2,27.5 0,4.4 -0.2,24.1 -0.2,27.5 7.1,-3.4 30.7,-16.9 33.5,-18.8 z" /><path d="m 638.6,395.6 h 0.4 c 29.2,0 42.1,-0.6 42.1,-23.4 v -71 c 0,-17.8 -13.5,-21.9 -20.3,-24.3 -6.8,-2.4 -31.2,-13.1 -37.4,-15.4 -15,-5.5 -27.3,2.4 -26.9,23.7 v 86.9 c 0,22.8 13,23.4 42.1,23.4 z M 620.1,292.1 c 0,-3.1 3,-3.6 4.7,-2.9 2.6,1.1 24.5,10.2 27.8,11.5 3,1.2 4.9,3.7 4.9,6.9 v 59.1 c 0,3 -3,5 -4.7,5.1 -11,0.5 -17.8,0 -27.9,0 -2.3,0 -4.8,-1.7 -4.8,-5.1 z" /><path d="m 443.2,395.6 h 0.4 c 29.2,0 42.1,-0.6 42.1,-23.4 v -88 c 0.3,-21.4 -11.9,-29.2 -26.9,-23.7 -6.3,2.3 -30.6,13 -37.4,15.4 -6.8,2.4 -20.2,6.4 -20.3,24.3 v 72.1 c 0,22.8 13,23.4 42.1,23.4 z m -18.5,-89.1 c 0,-3.1 1.9,-5.7 4.9,-6.9 3.7,-1.4 25.6,-10.6 27.8,-11.5 1.7,-0.7 4.7,-0.2 4.7,2.9 v 75.6 c 0,3.5 -2.4,5.1 -4.8,5.1 -9.9,0 -16.4,0.5 -27.9,0 -1.7,0 -4.7,-2.1 -4.7,-5.1 v -60.2 z" /><path d="m 325.4,395.5 v -45.3 l 18.1,37.1 21.3,-45.9 v 54.1 h 23.4 V 287 l -25.2,7.7 -18.9,47 c 0,0 -18.7,-35.6 -19.4,-36.9 -5.4,1.3 -18.6,4.2 -23.5,5.1 0,1.7 0.3,85.7 0.3,85.7 h 23.9 z" /><path d="m 717.3,367.6 h 23.2 c 12.1,0 14.2,1.3 14.2,9.4 v 18.6 h 23.6 v -18.5 c 0.3,-10 -3.2,-15 -7.8,-17.7 4.2,-2.6 7.7,-7.5 7.8,-17.5 v -4.5 c 0,-17.8 -4.1,-27.3 -16.3,-29.7 -9.5,-1.9 -53.1,-12.1 -68.4,-17.7 v 105.7 h 23.6 v -28.1 z m 0,-48.1 c 3.5,0.9 31.4,7.9 32.5,8.3 1.8,0.7 3.1,1.9 3.9,3.4 0.6,1 0.9,2.2 0.9,3.4 v 7.1 c 0,2.6 -1.5,4.8 -5.3,4.8 h -32.1 v -27.2 z" /></g><g><polygon points="145.9,615.1 123.6,615.1 123.6,553.3 107.8,553.3 107.9,615.1 85.6,615.1 85.6,466.9 107.7,466.9 107.7,523.5 123.8,523.5 123.8,466.9 145.9,466.9 " /><polygon points="292.5,467.1 316.1,467.1 316.1,590.1 338.2,590.1 338.2,615.1 292.5,615.1 " /><path d="m 389,490.4 h -22.4 v 34.5 h 22.2 v 25.9 h -22.2 v 39.3 h 22.1 v 25 h -45.6 v -148 H 389 Z" /><path d="m 416.6,467 10.1,48.3 11.3,-48.2 h 21.8 l -22.2,86.6 v 61.4 h -22.2 v -61.3 l -21.9,-86.7 h 23.1" /><polygon points="719.7,615.1 697.4,615.1 697.4,466.9 719.6,466.9 " /><path d="m 260.6,467 c 21.6,0 24,25.3 24,40.9 0,7.1 0.5,20.3 -11.1,31.9 7.3,6.5 11.1,11.7 11.2,27.9 v 47.5 h -23.3 c 0,0 -0.2,-37.6 0,-48.6 0.1,-9 -4.9,-11.1 -14.6,-10.1 v 58.7 h -24 l 0.3,-148 h 37.4 m -13.8,23.3 v 39.3 c 9.1,1.5 14.6,-1.8 14.5,-7.6 0.2,-6.8 0,-17 0.1,-23.3 0,-8.2 -5.9,-8.7 -14.6,-8.3" /><path d="m 218.3,615.1 h -20.9 l -4.6,-35.8 h -16.9 l -4.4,35.8 h -21.1 l 17.7,-148.2 h 31.8 z m -33.8,-112.5 -5,49.3 h 10.2 z" /><path d="m 637.3,615.1 h -20.9 l -4.6,-35.8 h -16.9 l -4.4,35.8 h -21.1 l 17.7,-148.2 h 31.8 z m -33.8,-112.5 -5,49.3 h 10.2 z" /><rect x="453.5" y="532.40" width="40.70" height="18.4" /><path d="M 564.6,493.3 C 564.5,481.2 556.2,467 538,467.1 H 506.2 V 615.3 H 538 c 18.2,0 26.4,-14.1 26.6,-26.2 z m -28,97 h -8 V 492 h 8 c 3.1,0.1 5.4,2.9 5.5,6.9 v 84.6 c 0,4 -2.4,6.8 -5.5,6.9 z" /><polygon points="670.3,466.9 659.9,553.3 650.8,466.9 628.2,466.9 646.7,614.9 673.3,614.9 692.3,466.9 " /><path d="m 922.3,492.5 v 0 c 0,-14.4 -13.2,-26.1 -29.4,-26.1 -16.2,0 -29.4,11.7 -29.4,26.1 v 0 l 0.3,97.1 v 0 c 0,14.4 13.2,26.1 29.4,26.1 16.2,0 29.4,-11.7 29.4,-26.1 v 0 z M 900.5,585 c 0,3.6 -3.3,6.5 -7.4,6.5 -4.1,0 -7.4,-2.9 -7.4,-6.5 l -0.3,-87.7 c 0,-3.6 3.3,-6.5 7.4,-6.5 4.1,0 7.4,2.9 7.4,6.5 z" /><path d="m 818.4,507.1 v -9.5 c 0,-3.6 3.3,-6.5 7.4,-6.5 4.1,0 7.4,2.9 7.4,6.5 v 19.2 h 22.5 v -24.3 0 c 0,-14.4 -13.6,-26.1 -29.9,-26.1 -16.3,0 -29.4,11.7 -29.4,26.1 v 0 22.3 c 0,32.8 37.2,30 37.2,56.2 v 13.6 c 0,3.6 -3.3,6.5 -7.4,6.5 -4.1,0 -7.4,-2.9 -7.4,-6.5 v -27 h -22.5 v 32.1 0 c 0,14.4 13.6,26.1 29.9,26.1 16.3,0 29.4,-11.7 29.4,-26.1 v 0 -26.4 c 0.1,-32.2 -37.2,-30 -37.2,-56.2 z" /><polygon points="955.1,615.2 955.1,543.4 974.9,615.2 995.5,615.2 995.4,467 973.2,467 973.2,537.4 953.7,467 932.7,467 932.7,615.2 " /><path d="m 787.7,493.3 c -0.1,-12.1 -8.4,-26.3 -26.6,-26.2 h -31.8 v 148.2 h 31.8 c 18.2,0 26.4,-14.1 26.6,-26.2 z m -28,97 h -8 V 492 h 8 c 3.1,0.1 5.4,2.9 5.5,6.9 v 84.6 c 0,4 -2.4,6.8 -5.5,6.9 z" /></g><g><path d="M 36.1,422.4 V 660 H 1045 V 422.4 Z m 988.7,217.4 H 56.3 V 442.5 h 968.6 v 197.3 z" /><path d="m 829.4,685 h -20.2 c 0,19.8 9.9,39.5 26.9,54.5 -28.9,25.8 -73.4,59.2 -119.4,89.4 -70,46.1 -132.6,73.9 -176.4,78.6 C 496.4,902.8 433.8,875 363.8,828.9 318.6,799.2 274.3,765.8 244.9,739.5 262.3,724.4 271.8,705.4 271.8,685 h -20.2 c 0,22 -15.2,36.8 -28,45.4 l -10.4,7 9.1,8.7 c 29.6,28 79.6,66.2 130.4,99.6 42.4,27.9 123,75.6 186.6,81.9 h 2 c 47,-4.7 113.2,-33.7 186.4,-81.9 51.9,-34.1 102,-72.3 130.9,-99.6 l 9.1,-8.7 -10.5,-7 c -17.5,-11.8 -28,-28.7 -28,-45.4 z" /><path d="m 255.6,395.3 20.2,0.3 c 0.4,-26.8 -13.6,-60.9 -44.9,-76 v -26.5 c 51.2,-4.3 186.2,-23.4 309.8,-107.5 123.5,84.1 258.5,103.2 309.8,107.5 v 26.5 c -31.4,14.9 -45.3,49.1 -44.9,76.1 l 20.2,-0.3 c -0.3,-22.6 12.7,-50.4 38.3,-59.6 l 6.6,-2.4 v -59.1 l -9.4,-0.6 C 820.2,271.1 675.9,255.5 546.6,165.1 l -5.8,-4 -5.8,4 c -129.4,90.4 -273.6,106 -314.7,108.6 l -9.4,0.6 v 59 l 6.6,2.4 c 25.6,9.5 38.7,37.2 38.4,59.6 z" /></g></g><path d="m 838.1,556.49 c 0,-8.5 6.9,-14.8 15,-14.8 8.1,0 15,6.3 15,14.8 0,8.5 -6.9,14.9 -15,14.9 -8.1,0 -15,-6.3 -15,-14.9 z m 15.1,12.3 c 6.7,0 12,-5.3 12,-12.4 0,-7.1 -5.3,-12.3 -12,-12.3 -6.7,0 -12.1,5.3 -12.1,12.3 0,7 5.3,12.4 12.1,12.4 z m -3.2,-3.8 h -2.6 v -17.1 h 6.5 c 4,0 6,1.5 6,4.9 0,3.4 -1.9,4.4 -4.4,4.7 l 4.9,7.5 h -2.9 l -4.5,-7.4 h -3 z m 3.1,-9.6 c 2.2,0 4.2,-0.2 4.2,-2.8 0,-2.6 -1.9,-2.5 -3.7,-2.5 h -3.5 v 5.3 h 3.1 z" /></svg>',
  };
  const WIDE_LOGOS = new Set(["gucci","prada","balenciaga","cartier","versace","burberry","supreme","vans","kawasaki","armani","oakley","rayban","dolcegabbana","chanel","rolex","ysl","tiffany","dior","hermes","fila","reebok","newbalance","ford","jeep","cocacola","google","netflix","uber","visa","yamahamotorcorporation"]);
  const SI9_SLUGS = new Set(['mercedes', 'pepsi', 'xbox', 'nintendo', 'yamahamotorcorporation']);
  // marca → [slug em BRAND_SVGS / SI9_SLUGS / simpleicons.org (ou null), desenho 3D reserva]
  const EDIT_BRANDS = {
    // Tênis & Streetwear
    nike: ['nike', 'sneaker'], nikes: ['nike', 'sneaker'], 'air force': ['nike', 'sneaker'], af1: ['nike', 'sneaker'],
    'air max': ['nike', 'sneaker'], dunk: ['nike', 'sneaker'], dunks: ['nike', 'sneaker'], swoosh: ['nike', 'sneaker'],
    jordan: ['jordan', 'sneaker'], jordans: ['jordan', 'sneaker'], jumpman: ['jordan', 'sneaker'],
    adidas: ['adidas', 'sneaker'], yeezy: ['adidas', 'sneaker'], yeezys: ['adidas', 'sneaker'],
    puma: ['puma', 'sneaker'], reebok: ['reebok', 'sneaker'], 'new balance': ['newbalance', 'sneaker'],
    vans: ['vans', 'sneaker'], converse: ['converse', 'sneaker'], 'all star': ['converse', 'sneaker'],
    fila: ['fila', 'sneaker'], 'under armour': ['underarmour', 'sneaker'], mizuno: [null, 'sneaker'],
    supreme: ['supreme', 'cap'], bape: [null, 'hoodie'], 'off white': [null, 'sneaker'], palm: [null, 'palm'],
    // Luxo & Alta Moda
    gucci: ['gucci', 'handbag'], gg: ['gucci', 'handbag'], prada: ['prada', 'handbag'],
    chanel: ['chanel', 'handbag'], coco: ['chanel', 'diamond'], dior: ['dior', 'diamond'],
    versace: ['versace', 'crown'], medusa: ['versace', 'crown'], fendi: ['fendi', 'handbag'],
    balenciaga: ['balenciaga', 'boot'], 'louis vuitton': ['louisvuitton', 'handbag'], louis: ['louisvuitton', 'handbag'], lv: ['louisvuitton', 'handbag'],
    hermes: ['hermes', 'handbag'], birkin: ['hermes', 'handbag'], burberry: ['burberry', 'hoodie'],
    givenchy: ['givenchy', 'diamond'], ysl: ['ysl', 'heels'], 'saint laurent': ['ysl', 'heels'],
    armani: ['armani', 'tophat'], dolce: ['dolcegabbana', 'dress'], 'dolce gabbana': ['dolcegabbana', 'dress'],
    tiffany: ['tiffany', 'ring'], rayban: ['rayban', 'sunglasses'], 'ray ban': ['rayban', 'sunglasses'],
    oakley: ['oakley', 'sunglasses'], moncler: [null, 'hoodie'], 'chrome hearts': [null, 'cross'],
    amiri: [null, 'jeans'], rick: [null, 'boot'], 'stone island': [null, 'compass'], 'north face': [null, 'mountain'],
    // Relógios & Joias
    rolex: ['rolex', 'watch'], rollie: ['rolex', 'watch'], rollies: ['rolex', 'watch'],
    cartier: ['cartier', 'watch'], patek: [null, 'watch'], philippe: [null, 'watch'],
    audemars: [null, 'watch'], richard: [null, 'watch'], mille: [null, 'watch'], hublot: [null, 'watch'],
    // Carros & Motos
    ferrari: ['ferrari', 'car'], lamborghini: ['lamborghini', 'car'], lambo: ['lamborghini', 'car'],
    aventador: ['lamborghini', 'car'], urus: ['lamborghini', 'suv'], porsche: ['porsche', 'car'], porsches: ['porsche', 'car'],
    bmw: ['bmw', 'car'], beamer: ['bmw', 'car'], bimmer: ['bmw', 'car'],
    mercedes: ['mercedes', 'car'], benz: ['mercedes', 'car'], amg: ['mercedes', 'car'],
    maybach: ['maybach', 'car'], audi: ['audi', 'car'], tesla: ['tesla', 'car'],
    bentley: ['bentley', 'car'], 'rolls royce': ['rollsroyce', 'car'], rolls: ['rollsroyce', 'car'], wraith: ['rollsroyce', 'car'], cullinan: ['rollsroyce', 'suv'],
    maserati: ['maserati', 'car'], bugatti: ['bugatti', 'car'], mclaren: ['mclaren', 'car'], 'aston martin': ['astonmartin', 'car'],
    cadillac: ['cadillac', 'car'], caddy: ['cadillac', 'car'], escalade: ['cadillac', 'suv'],
    chevrolet: ['chevrolet', 'car'], chevy: ['chevrolet', 'car'], corvette: ['chevrolet', 'car'], camaro: ['chevrolet', 'car'],
    ford: ['ford', 'car'], mustang: ['ford', 'car'], jeep: ['jeep', 'suv'], trackhawk: ['jeep', 'suv'],
    lexus: ['lexus', 'car'], honda: ['honda', 'car'], toyota: ['toyota', 'car'], nissan: ['nissan', 'car'], gtr: ['nissan', 'car'],
    mazda: ['mazda', 'car'], subaru: ['subaru', 'car'], volkswagen: ['volkswagen', 'car'], volvo: ['volvo', 'car'],
    dodge: [null, 'car'], hellcat: [null, 'car'], srt: [null, 'car'],
    harley: ['harley', 'motorbike'], 'harley davidson': ['harley', 'motorbike'], ducati: ['ducati', 'motorbike'],
    kawasaki: ['kawasaki', 'motorbike'], yamaha: ['yamahamotorcorporation', 'motorbike'], ktm: ['ktm', 'motorbike'],
    // Tecnologia, Redes & Finanças
    apple: ['apple', 'phone'], iphone: ['apple', 'phone'], ipad: ['apple', 'laptop'], macbook: ['apple', 'laptop'], airpods: ['apple', 'headphones'],
    google: ['google', 'globe'], instagram: ['instagram', 'camera'], insta: ['instagram', 'camera'],
    tiktok: ['tiktok', 'notes'], youtube: ['youtube', 'tv'], spotify: ['spotify', 'headphones'], netflix: ['netflix', 'tv'],
    snapchat: ['snapchat', 'ghost'], twitter: ['x', 'letter'], facebook: ['facebook', 'globe'], whatsapp: ['whatsapp', 'phone'], zap: ['whatsapp', 'phone'],
    playstation: ['playstation', 'gamepad'], ps5: ['playstation', 'gamepad'], ps4: ['playstation', 'gamepad'],
    xbox: ['xbox', 'gamepad'], nintendo: ['nintendo', 'gamepad'], uber: ['uber', 'car'],
    bitcoin: ['bitcoin', 'coin'], btc: ['bitcoin', 'coin'], ethereum: ['ethereum', 'diamond'], eth: ['ethereum', 'diamond'],
    cashapp: ['cashapp', 'cash'], 'cash app': ['cashapp', 'cash'], paypal: ['paypal', 'card'],
    visa: ['visa', 'card'], mastercard: ['mastercard', 'card'], 'american express': ['americanexpress', 'card'], amex: ['americanexpress', 'card'],
    // Bebidas & Lifestyle
    'coca cola': ['cocacola', 'cup'], cocacola: ['cocacola', 'cup'], pepsi: ['pepsi', 'cup'],
    mcdonalds: ['mcdonalds', 'crown'], starbucks: ['starbucks', 'coffee'],
    'red bull': ['redbull', 'lightning'], redbull: ['redbull', 'lightning'], monster: ['monster', 'lightning'],
    hennessy: [null, 'tumbler'], henny: [null, 'tumbler'], ciroc: [null, 'champagne'], lean: [null, 'doublecup'], actavis: [null, 'doublecup'],
  };
  const EDIT_OBJECTS = {
    sneaker: /^(tenis|sneakers?|kicks|shoes?|pisante|boot|boots|bota|botas)$/,
    car: /^(carros?|cars?|whips?|naves?|coupes?|sedans?|supercars?)$/,
    diamond: /^(diamonds?|diamantes?|joias?|jewels?|jewelry|vvs|baguettes?)$/,
    cash: /^(money|cash|dinheiro|grana|racks|bands|dollars?|dolares?|bread|guap|cheddar|stacks?)$/,
    flame: /^(fire|fogo|flames?|chamas?)$/,
    heart: /^(hearts?|corac(?:ao|oes)|love|amor)$/,
  };
  // Categorias de movimento 3D para o CSS ([data-cat])
  const OBJECT_CAT = {
    car: 'vehicle', suv: 'vehicle', taxi: 'vehicle', buggy: 'vehicle', rim: 'vehicle', motorbike: 'vehicle', bicycle: 'vehicle', train: 'vehicle', skateboard: 'vehicle', sailboat: 'vehicle', yacht: 'vehicle', rocket: 'vehicle',
    helicopter: 'air', plane: 'air', jet: 'air', dove: 'air', eagle: 'air', butterfly: 'air', phoenix: 'air', ufo: 'air', balloon: 'air', wings: 'air', tornado: 'air',
    diamond: 'gem', crown: 'gem', watch: 'gem', ring: 'gem', key: 'gem', trophy: 'gem', medal: 'gem', coin: 'gem', sparkles: 'gem', star: 'gem', shooting_star: 'gem', magic: 'gem', hourglass: 'gem', sun: 'gem',
    chain: 'pendulum', anchor: 'pendulum', alarm: 'pendulum', candle: 'pendulum', disco: 'pendulum', guitar: 'pendulum', violin: 'pendulum', sax: 'pendulum', trumpet: 'pendulum', drum: 'pendulum', headphones: 'pendulum', mic: 'pendulum', mic_hand: 'pendulum', sword: 'pendulum', lock: 'pendulum', unlock: 'pendulum', cross: 'pendulum',
    smoke: 'float', ghost: 'float', angel: 'float', full_moon: 'float', moon: 'float', planet: 'float', rainbow: 'float', wave: 'float', drop: 'float', snowflake: 'float', rose: 'float', red_rose: 'float', bouquet: 'float', hot: 'float', cold: 'float', storm: 'float',
    card: 'flip', dice: 'flip', slot: 'flip', eightball: 'flip', hundred: 'flip', check: 'flip', verified: 'flip', money_face: 'flip', phone: 'flip', laptop: 'flip', tv: 'flip', camera: 'flip', camcorder: 'flip', disc: 'flip',
  };
  // Variações por conceito semântico para evitar repetição monótona de ícones
  const CONCEPT_VARIANTS = {
    wealth: ['cash', 'bill', 'coin', 'money_face', 'card'],
    luxury: ['diamond', 'crown', 'watch', 'ring', 'trophy'],
    fire: ['flame', 'boom', 'phoenix', 'heart_fire'],
    cold_flex: ['ice', 'snowflake', 'diamond', 'cold'],
    style: ['sunglasses', 'chain', 'hoodie', 'sneaker', 'cap'],
    drive: ['car', 'suv', 'buggy', 'rim'],
    love: ['heart', 'heart_fire', 'arrow_heart', 'red_rose'],
    heartbreak: ['broken_heart', 'rose', 'drop'],
    night: ['moon', 'full_moon', 'night_city', 'city', 'star'],
    music: ['notes', 'headphones', 'mic', 'disc', 'speaker'],
    party: ['champagne', 'cheers', 'disco', 'confetti', 'party'],
    power: ['crown', 'lion', 'goat', 'eagle', 'trophy'],
    danger: ['skull', 'bomb', 'siren', 'gun', 'devil'],
    drink: ['doublecup', 'tumbler', 'cocktail', 'wine', 'beer'],
  };
  // Vocabulário semântico bilíngue (EN + PT-BR, palavras normalizadas sem acento) → [ícone, conceito]
  const CONCEPT_LEXICON = {
    // Riqueza & Dinheiro
    money: ['cash', 'wealth'], cash: ['cash', 'wealth'], dinheiro: ['cash', 'wealth'], grana: ['cash', 'wealth'],
    racks: ['cash', 'wealth'], bands: ['bill', 'wealth'], dollar: ['bill', 'wealth'], dollars: ['bill', 'wealth'],
    dolar: ['bill', 'wealth'], dolares: ['bill', 'wealth'], notas: ['bill', 'wealth'], bread: ['cash', 'wealth'],
    guap: ['cash', 'wealth'], stacks: ['bill', 'wealth'], rich: ['money_face', 'wealth'], rico: ['money_face', 'wealth'],
    rica: ['money_face', 'wealth'], riqueza: ['cash', 'wealth'], fortuna: ['cash', 'wealth'],
    bankroll: ['bill', 'wealth'], coin: ['coin', 'wealth'], coins: ['coin', 'wealth'], moeda: ['coin', 'wealth'],
    gold: ['trophy', 'luxury'], golden: ['trophy', 'luxury'], ouro: ['trophy', 'luxury'], dourado: ['trophy', 'luxury'],
    spend: ['wings', null], spent: ['wings', null], gastar: ['wings', null], gastei: ['wings', null],
    // Luxo, Joias & Realeza
    diamond: ['diamond', 'luxury'], diamonds: ['diamond', 'luxury'], diamante: ['diamond', 'luxury'], diamantes: ['diamond', 'luxury'],
    joia: ['diamond', 'luxury'], joias: ['diamond', 'luxury'], jewels: ['diamond', 'luxury'], jewelry: ['diamond', 'luxury'],
    vvs: ['diamond', 'cold_flex'], carat: ['diamond', 'luxury'], baguettes: ['diamond', 'luxury'],
    crown: ['crown', 'power'], crowns: ['crown', 'power'], coroa: ['crown', 'power'], king: ['crown', 'power'],
    queen: ['crown', 'power'], rei: ['crown', 'power'], rainha: ['crown', 'power'],
    ring: ['ring', 'luxury'], rings: ['ring', 'luxury'], anel: ['ring', 'luxury'], alianca: ['ring', 'luxury'],
    watch: ['watch', 'luxury'], watches: ['watch', 'luxury'], relogio: ['watch', 'luxury'],
    chain: ['chain', 'style'], chains: ['chain', 'style'], corrente: ['chain', 'style'], cordao: ['chain', 'style'],
    trophy: ['trophy', 'power'], trofeu: ['trophy', 'power'], champion: ['trophy', 'power'], campeao: ['trophy', 'power'],
    medal: ['medal', 'power'], medalha: ['medal', 'power'],
    // Gelo & Estilo
    ice: ['ice', 'cold_flex'], iced: ['ice', 'cold_flex'], icy: ['ice', 'cold_flex'], gelo: ['ice', 'cold_flex'],
    frozen: ['snowflake', 'cold_flex'], froze: ['snowflake', 'cold_flex'], freeze: ['snowflake', 'cold_flex'],
    snow: ['snowflake', 'cold_flex'], neve: ['snowflake', 'cold_flex'], frio: ['cold', 'cold_flex'],
    drip: ['sunglasses', 'style'], drippin: ['sunglasses', 'style'], dripping: ['sunglasses', 'style'],
    style: ['sunglasses', 'style'], estilo: ['sunglasses', 'style'], shades: ['sunglasses', 'style'],
    glasses: ['sunglasses', 'style'], oculos: ['sunglasses', 'style'],
    sneaker: ['sneaker', 'style'], sneakers: ['sneaker', 'style'], kicks: ['sneaker', 'style'], tenis: ['sneaker', 'style'],
    pisante: ['sneaker', 'style'], boot: ['boot', 'style'], boots: ['boot', 'style'], bota: ['boot', 'style'],
    heels: ['heels', 'style'], salto: ['heels', 'style'], hoodie: ['hoodie', 'style'], moletom: ['hoodie', 'style'],
    jacket: ['hoodie', 'style'], jaqueta: ['hoodie', 'style'], cap: ['cap', 'style'], bone: ['cap', 'style'],
    bag: ['handbag', 'luxury'], bolsa: ['handbag', 'luxury'],
    // Veículos & Velocidade
    car: ['car', 'drive'], cars: ['car', 'drive'], carro: ['car', 'drive'], carros: ['car', 'drive'],
    whip: ['car', 'drive'], whips: ['car', 'drive'], nave: ['car', 'drive'], naves: ['car', 'drive'],
    coupe: ['car', 'drive'], sedan: ['car', 'drive'], supercar: ['car', 'drive'],
    suv: ['suv', 'drive'], jeep: ['suv', 'drive'], caminhonete: ['buggy', 'drive'], pickup: ['buggy', 'drive'],
    taxi: ['taxi', 'drive'], rim: ['rim', 'drive'], rims: ['rim', 'drive'], roda: ['rim', 'drive'], rodas: ['rim', 'drive'],
    moto: ['motorbike', 'drive'], motorcycle: ['motorbike', 'drive'], motorbike: ['motorbike', 'drive'],
    helicopter: ['helicopter', null], helicopters: ['helicopter', null], helicoptero: ['helicopter', null], chopper: ['helicopter', null],
    plane: ['plane', null], planes: ['plane', null], aviao: ['plane', null], jet: ['jet', null], jets: ['jet', null], jatinho: ['jet', null], flight: ['plane', null],
    rocket: ['rocket', null], rockets: ['rocket', null], foguete: ['rocket', null],
    yacht: ['yacht', null], iate: ['yacht', null], boat: ['sailboat', null], barco: ['sailboat', null],
    train: ['train', null], trem: ['train', null], skate: ['skateboard', null], skateboard: ['skateboard', null], ufo: ['ufo', null],
    // Fogo, Energia & Tempestade
    fire: ['flame', 'fire'], fogo: ['flame', 'fire'], flames: ['flame', 'fire'], flame: ['flame', 'fire'], chamas: ['flame', 'fire'],
    hype: ['flame', 'fire'], hyped: ['flame', 'fire'], lit: ['flame', 'fire'], burn: ['flame', 'fire'], burning: ['flame', 'fire'],
    queima: ['flame', 'fire'], inferno: ['flame', 'fire'], hot: ['hot', 'fire'], quente: ['hot', 'fire'],
    heat: ['flame', 'fire'], calor: ['hot', 'fire'], phoenix: ['phoenix', 'fire'], fenix: ['phoenix', 'fire'],
    dragon: ['dragon', null], dragao: ['dragon', null],
    boom: ['boom', null], explosao: ['boom', null], bomb: ['bomb', 'danger'], bombs: ['bomb', 'danger'], bomba: ['bomb', 'danger'],
    lightning: ['lightning', null], thunder: ['lightning', null], raio: ['lightning', null], trovao: ['lightning', null],
    storm: ['storm', null], tempestade: ['storm', null], tornado: ['tornado', null], furacao: ['tornado', null],
    wave: ['wave', null], waves: ['wave', null], onda: ['wave', null], ondas: ['wave', null], tsunami: ['wave', null],
    smoke: ['smoke', null], smokin: ['smoke', null], smokey: ['smoke', null], fumaca: ['smoke', null],
    // Noite, Céu & Cidade
    moon: ['moon', 'night'], lua: ['moon', 'night'], madrugada: ['moon', 'night'],
    night: ['night_city', 'night'], noite: ['night_city', 'night'], midnight: ['full_moon', 'night'],
    city: ['city', 'night'], cidade: ['city', 'night'], downtown: ['night_city', 'night'],
    star: ['star', 'night'], stars: ['star', 'night'], estrela: ['star', 'night'], estrelas: ['star', 'night'],
    planet: ['planet', null], planeta: ['planet', null], sun: ['sun', null], sol: ['sun', null],
    rainbow: ['rainbow', null], arcoiris: ['rainbow', null],
    island: ['island', null], ilha: ['island', null], beach: ['palm', null], praia: ['palm', null],
    palm: ['palm', null], palmeira: ['palm', null], mountain: ['mountain', null], montanha: ['mountain', null],
    // Música & Palco
    music: ['notes', 'music'], musica: ['notes', 'music'], melody: ['notes', 'music'], melodia: ['notes', 'music'],
    beat: ['notes', 'music'], beats: ['notes', 'music'], ritmo: ['notes', 'music'],
    mic: ['mic', 'music'], microphone: ['mic', 'music'], microfone: ['mic', 'music'],
    guitar: ['guitar', 'music'], guitarra: ['guitar', 'music'], violao: ['guitar', 'music'],
    piano: ['piano', 'music'], keys: ['key', null], drums: ['drum', 'music'], bateria: ['drum', 'music'],
    sax: ['sax', 'music'], trumpet: ['trumpet', 'music'], trompete: ['trumpet', 'music'],
    violin: ['violin', 'music'], violino: ['violin', 'music'],
    headphones: ['headphones', 'music'], fone: ['headphones', 'music'], speaker: ['speaker', 'music'],
    radio: ['radio', 'music'], disco: ['disco', 'party'], vinyl: ['disc', 'music'], vinil: ['disc', 'music'],
    // Festa & Bebidas
    party: ['party', 'party'], festa: ['party', 'party'], champagne: ['champagne', 'party'], champanhe: ['champagne', 'party'],
    cheers: ['cheers', 'party'], brinde: ['cheers', 'party'], confetti: ['confetti', 'party'],
    fireworks: ['fireworks', 'party'], fogos: ['fireworks', 'party'],
    wine: ['wine', 'drink'], vinho: ['wine', 'drink'], beer: ['beer', 'drink'], cerveja: ['beer', 'drink'],
    cocktail: ['cocktail', 'drink'], drink: ['cocktail', 'drink'], drinks: ['cocktail', 'drink'], whiskey: ['tumbler', 'drink'], uisque: ['tumbler', 'drink'],
    coffee: ['coffee', null], cafe: ['coffee', null], cup: ['cup', 'drink'], copo: ['cup', 'drink'],
    // Amor, Emoções & Perigo
    heart: ['heart', 'love'], coracao: ['heart', 'love'], love: ['heart', 'love'], amor: ['heart', 'love'],
    kiss: ['kiss', 'love'], beijo: ['kiss', 'love'], rose: ['red_rose', 'love'], rosa: ['red_rose', 'love'], roses: ['bouquet', 'love'],
    heartbreak: ['broken_heart', 'heartbreak'], heartbroken: ['broken_heart', 'heartbreak'], rip: ['rose', 'heartbreak'], luto: ['rose', 'heartbreak'],
    angel: ['angel', null], anjo: ['angel', null], devil: ['devil', 'danger'], demon: ['devil', 'danger'], demons: ['devil', 'danger'], diabo: ['devil', 'danger'],
    ghost: ['ghost', null], fantasma: ['ghost', null], alien: ['alien', null],
    skull: ['skull', 'danger'], caveira: ['skull', 'danger'], dead: ['skull', 'danger'], death: ['skull', 'danger'], morte: ['skull', 'danger'],
    mask: ['mask', null], mascara: ['mask', null],
    gun: ['gun', 'danger'], guns: ['gun', 'danger'], glock: ['gun', 'danger'], glocks: ['gun', 'danger'],
    pistol: ['gun', 'danger'], draco: ['gun', 'danger'], chopper2: ['gun', 'danger'], choppa: ['gun', 'danger'],
    siren: ['siren', 'danger'], sirene: ['siren', 'danger'], police: ['police', 'danger'], policia: ['police', 'danger'],
    sword: ['sword', 'danger'], espada: ['sword', 'danger'], shield: ['shield', null], escudo: ['shield', null],
    // Animais & Arquétipos
    goat: ['goat', 'power'], lion: ['lion', 'power'], leao: ['lion', 'power'],
    tiger: ['tiger', 'power'], tigre: ['tiger', 'power'], wolf: ['wolf', 'power'], lobo: ['wolf', 'power'],
    eagle: ['eagle', 'power'], aguia: ['eagle', 'power'], shark: ['shark', 'power'], tubarao: ['shark', 'power'],
    snake: ['snake', null], cobra: ['snake', null], serpente: ['snake', null], scorpion: ['scorpion', null], escorpiao: ['scorpion', null],
    spider: ['spider', null], aranha: ['spider', null], butterfly: ['butterfly', null], borboleta: ['butterfly', null],
    dove: ['dove', null], pomba: ['dove', null], owl: ['owl', null], coruja: ['owl', null],
    // Símbolos, Tempo & Sorte
    key: ['key', null], chave: ['key', null], chaves: ['key', null],
    lock: ['lock', null], locked: ['lock', null], cadeado: ['lock', null], unlock: ['unlock', null],
    hourglass: ['hourglass', null], ampulheta: ['hourglass', null],
    compass: ['compass', null], bussola: ['compass', null], anchor: ['anchor', null], ancora: ['anchor', null],
    dice: ['dice', null], dado: ['dice', null], dados: ['dice', null], casino: ['slot', null], cassino: ['slot', null],
    luck: ['clover', null], lucky: ['clover', null], sorte: ['clover', null],
    magic: ['magic', null], magia: ['magic', null], crystal: ['crystal_ball', null],
    hundred: ['hundred', null], camera: ['camera', null], flash: ['flashlight', null], paparazzi: ['camera', null],
    phone: ['phone', null], telefone: ['phone', null], celular: ['phone', null],
    pill: ['pill', null], pills: ['pill', null], perc: ['pill', null], percs: ['pill', null], xan: ['pill', null], xans: ['pill', null],
    pray: ['pray', null], reza: ['pray', null], cross: ['cross', null], cruz: ['cross', null], church: ['church', null], igreja: ['church', null],
    verified: ['verified', null], verificado: ['verified', null], peace: ['peace', null], paz: ['peace', null],
    power: ['lightning', 'power'], poder: ['crown', 'power'],
    sunglasses: ['sunglasses', 'style'], doublecup: ['doublecup', 'drink'], handbag: ['handbag', 'luxury'],
    dress: ['dress', 'style'], jeans: ['jeans', 'style'], tophat: ['tophat', 'style'],
  };
  const LEXICON_PHRASES = {
    'no cap': ['verified', 'power'], 'double cup': ['doublecup', 'drink'],
    'shooting star': ['shooting_star', 'night'], 'estrela cadente': ['shooting_star', 'night'],
    'broken heart': ['broken_heart', 'heartbreak'], 'coracao partido': ['broken_heart', 'heartbreak'],
    'crystal ball': ['crystal_ball', null], 'bola de cristal': ['crystal_ball', null],
    'black card': ['card', 'wealth'], 'cartao black': ['card', 'wealth'],
    'money bag': ['cash', 'wealth'], 'iced out': ['diamond', 'cold_flex'],
    'hot boy': ['flame', 'fire'], 'dark night': ['night_city', 'night'],
  };
  const EditNLP = {
    clean(w) { return (w || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, ''); },
    pickVariant(icon, concept, recent) {
      const pool = concept && CONCEPT_VARIANTS[concept];
      if (!pool || !recent?.length) return icon;
      if (!recent.includes(icon)) return icon;
      return pool.find((cand) => FLUENT[cand] && !recent.includes(cand)) || icon;
    },
    // Palavra → Contexto → Conceito → Recurso visual → Categoria 3D
    thingAt(words, i, opts) {
      const lineWords = opts?.cleaned || words.map((w) => this.clean(w));
      const a = lineWords[i] || '', prev = lineWords[i - 1] || '', next = lineWords[i + 1] || '';
      if (!a) return null;
      const two = a + ' ' + next, three = two + ' ' + (lineWords[i + 2] || '');
      if (/^(million|millions|milli|milly|bilhao|billion|milhao|milhoes)$/.test(a)) return { fx: 'rain', span: 1, concept: 'wealth' };
      if (MEDIDOS[S.id]?.song) {
        if (songBrands[a] === null || songBrands[two] === null) return null;
        if (/^tees?$/.test(a) && prev === 'iced') return { icon: 'cup', span: 1, brand: false, cat: 'drink' };
        const phrase = songBrands[two];
        if (Array.isArray(phrase)) return { slug: phrase[0], icon: phrase[1], span: 2, brand: true };
        const brand = songBrands[a];
        if (Array.isArray(brand)) return { slug: brand[0], icon: brand[1], span: 1, brand: true };
        if (a === 'checks' && lineWords.some((w) => /^(sneakers|nikes)$/.test(w))) {
          return { slug: 'nike', icon: 'sneaker', span: 1, brand: true };
        }
        if (a === 'love' || a === 'amor' || (a === 'bag' && next === 'it')) return null;
        for (const [icon, pattern] of Object.entries(songObjects)) {
          if (pattern.test(a)) return { icon, span: 1, brand: false, cat: OBJECT_CAT[icon] || 'heavy' };
        }
      }
      // Guardas contextuais e desambiguação (não usar ícone literal onde o sentido é idiomático/diferente)
      if (/^(love|amor|like)$/.test(a) && !/^(my|true|pure|real|self|first)$/.test(prev) && words.length > 2) return null;
      if (a === 'cap' && prev === 'no') return null; // coberto pelo bigrama "no cap" no índice anterior
      if ((a === 'bad' && prev === 'my') || (a === 'cold' && next === 'shoulder') || (a === 'bag' && next === 'it')) return null;
      if (a === 'rock' && lineWords.some((w) => /^(roll|band|guitar|stage|metal|concert)$/.test(w))) return { icon: 'guitar', span: 1, brand: false, cat: 'pendulum' };
      if (a === 'bands' && lineWords.some((w) => /^(stage|concert|play|sing|guitar|tour)$/.test(w))) return { icon: 'notes', span: 1, brand: false, cat: 'heavy' };
      if (a === 'bars' && lineWords.some((w) => /^(rap|spit|flow|mic|verse|beat)$/.test(w))) return { icon: 'mic', span: 1, brand: false, cat: 'pendulum' };
      if (a === 'key' && lineWords.some((w) => /^(piano|play|melody|note|chord)$/.test(w))) return { icon: 'piano', span: 1, brand: false, cat: 'heavy' };
      if ((a === 'ice' || a === 'iced') && /^(tea|coffee|cafe|latte)$/.test(next)) return null;
      if ((a === 'ice' || a === 'iced' || a === 'icy') && lineWords.some((w) => /^(wrist|neck|chain|ring|watch|rollie|patek|cartier|vvs|diamond|bling|carat)$/.test(w))) {
        const icon = this.pickVariant('diamond', 'cold_flex', opts?.recent);
        return { icon, span: 1, brand: false, concept: 'cold_flex', cat: OBJECT_CAT[icon] || 'gem' };
      }
      if (/^drip(pin|ping)?$/.test(a) && lineWords.some((w) => /^(water|rain|sink|tap)$/.test(w))) return { icon: 'drop', span: 1, brand: false, cat: 'float' };
      if (a === 'fire' && lineWords.some((w) => /^(gun|glock|shot|shots|shoot)$/.test(w))) return { icon: 'boom', span: 1, brand: false, cat: 'heavy' };
      // Frases de marca e conceito (3 ou 2 palavras)
      const b3 = EDIT_BRANDS[three]; if (Array.isArray(b3)) return { slug: b3[0], icon: b3[1], span: 3, brand: true, cat: b3[0] ? 'chrome' : (OBJECT_CAT[b3[1]] || 'heavy') };
      const b2 = EDIT_BRANDS[two]; if (Array.isArray(b2)) return { slug: b2[0], icon: b2[1], span: 2, brand: true, cat: b2[0] ? 'chrome' : (OBJECT_CAT[b2[1]] || 'heavy') };
      const lp = LEXICON_PHRASES[two];
      if (lp) {
        const icon = this.pickVariant(lp[0], lp[1], opts?.recent);
        return { icon, span: 2, brand: false, concept: lp[1], cat: OBJECT_CAT[icon] || 'heavy' };
      }
      const b1 = EDIT_BRANDS[a]; if (Array.isArray(b1)) return { slug: b1[0], icon: b1[1], span: 1, brand: true, cat: b1[0] ? 'chrome' : (OBJECT_CAT[b1[1]] || 'heavy') };
      const lex = CONCEPT_LEXICON[a];
      if (lex) {
        const icon = this.pickVariant(lex[0], lex[1], opts?.recent);
        return { icon, span: 1, brand: false, concept: lex[1], cat: OBJECT_CAT[icon] || 'heavy' };
      }
      for (const k in EDIT_OBJECTS) if (EDIT_OBJECTS[k].test(a)) {
        const icon = this.pickVariant(k, k, opts?.recent);
        return { slug: null, icon, span: 1, brand: false, cat: OBJECT_CAT[icon] || 'heavy' };
      }
      return null;
    },
  };
  const logoState = new Map();
  const editLogo = (slug) => {
    if (!slug) return null;
    if (BRAND_SVGS[slug]) return 'data:image/svg+xml,' + encodeURIComponent(BRAND_SVGS[slug]);
    if (SI9_SLUGS.has(slug)) return 'https://cdn.jsdelivr.net/npm/simple-icons@9/icons/' + slug + '.svg';
    return 'https://cdn.simpleicons.org/' + slug + '/white';
  };
  // Objetos 3D de verdade (Microsoft Fluent Emoji 3D, licença MIT).
const FLUENT = {
    // Riqueza, luxo & prêmios
    cash: 'Money bag', bill: 'Dollar banknote', wings: 'Money with wings', coin: 'Coin',
    card: 'Credit card', chart: 'Chart increasing', diamond: 'Gem stone', ring: 'Ring',
    crown: 'Crown', trophy: 'Trophy', medal: '1st place medal', shopping: 'Shopping bags',
    handbag: 'Handbag', briefcase: 'Briefcase', lipstick: 'Lipstick',
  
    // Veículos, estrada & velocidade
    car: 'Racing car', auto: 'Automobile', suv: 'Sport utility vehicle', buggy: 'Pickup truck',
    police: 'Police car', siren: 'Police car light', taxi: 'Taxi', motorbike: 'Motorcycle',
    helicopter: 'Helicopter', plane: 'Airplane', jet: 'Small airplane', rocket: 'Rocket',
    ufo: 'Flying saucer', yacht: 'Motor boat', sailboat: 'Sailboat', anchor: 'Anchor',
    fuel: 'Fuel pump', rim: 'Wheel', flag_race: 'Chequered flag', train: 'High-speed train',
    skateboard: 'Skateboard', bicycle: 'Bicycle',
  
    // Moda, estilo & joias
    sneaker: 'Running shoe', boot: 'Hiking boot', heels: 'High-heeled shoe', shirt: 'T-shirt|white',
    tank: 'T-shirt|white', hoodie: 'Coat', jeans: 'Jeans', dress: 'Dress', cap: 'Billed cap',
    tophat: 'Top hat', sunglasses: 'Sunglasses', glasses: 'Glasses', backpack: 'Backpack',
    gloves: 'Gloves', chain: 'Chains', watch: 'Watch', mask: 'Performing arts',
  
    // Música, palco & tecnologia
    mic: 'Studio microphone', mic_hand: 'Microphone', headphones: 'Headphone', notes: 'Musical notes',
    guitar: 'Guitar', piano: 'Musical keyboard', drum: 'Drum', sax: 'Saxophone',
    trumpet: 'Trumpet', violin: 'Violin', string: 'Violin', speaker: 'Loudspeaker',
    radio: 'Radio', disc: 'Optical disk', clapper: 'Clapper board', camera: 'Camera with flash',
    camcorder: 'Video camera', tv: 'Television', phone: 'Mobile phone', laptop: 'Laptop',
    battery: 'Battery', gamepad: 'Video game', joystick: 'Joystick', megaphone: 'Megaphone',
  
    // Noite, festas, bebidas & apostas
    champagne: 'Bottle with popping cork', cheers: 'Clinking glasses', tumbler: 'Tumbler glass',
    cocktail: 'Cocktail glass', wine: 'Wine glass', beer: 'Beer mug', coffee: 'Hot beverage',
    cup: 'Cup with straw', can: 'Cup with straw', doublecup: 'Cup with straw|lean',
    pill: 'Pill', smoke: 'Dashing away', disco: 'Mirror ball', slot: 'Slot machine',
    dice: 'Game die', eightball: 'Pool 8 ball', bullseye: 'Bullseye', party: 'Party popper',
    fireworks: 'Fireworks', confetti: 'Confetti ball', balloon: 'Balloon',
  
    // Emoções, expressões & gestos 3D
    heart: 'Red heart', heart_fire: 'Heart on fire', heart_spark: 'Sparkling heart',
    broken_heart: 'Broken heart', arrow_heart: 'Heart with arrow', kiss: 'Kiss mark',
    flame: 'Fire', ice: 'Ice', cold: 'Cold face', hot: 'Hot face',
    cool: 'Smiling face with sunglasses', money_face: 'Money-mouth face',
    devil: 'Smiling face with horns', angel: 'Smiling face with halo', ghost: 'Ghost',
    skull: 'Skull', alien: 'Alien', robot: 'Robot', mind: 'Brain', eyes: 'Eyes',
    hundred: 'Hundred points', boom: 'Collision',
    biceps: 'Flexed biceps*', pray: 'Folded hands*', fist: 'Oncoming fist*',
    peace: 'Victory hand*', horns: 'Sign of the horns*', call_hand: 'Call me hand*',
    clap: 'Clapping hands*', handshake: 'Handshake', hand: 'Raised hand*',
  
    // Animais & símbolos culturais
    goat: 'Goat', snake: 'Snake', eagle: 'Eagle', dove: 'Dove', butterfly: 'Butterfly',
    lion: 'Lion', tiger: 'Tiger face', wolf: 'Wolf', shark: 'Shark', dragon: 'Dragon',
    phoenix: 'Phoenix bird', spider: 'Spider', web: 'Spider web', scorpion: 'Scorpion',
    bat: 'Bat', dog: 'Dog face', cat: 'Black cat', horse: 'Horse face', gorilla: 'Gorilla',
    bee: 'Honeybee', bear: 'Bear', owl: 'Owl', unicorn: 'Unicorn', fish: 'Fish',
  
    // Natureza, cosmos, lugares & objetos icônicos
    sun: 'Sun', moon: 'Crescent moon', full_moon: 'Full moon', star: 'Glowing star',
    shooting_star: 'Shooting star', planet: 'Ringed planet', sparkles: 'Sparkles',
    lightning: 'High voltage', storm: 'Cloud with lightning and rain', tornado: 'Tornado',
    wave: 'Water wave', drop: 'Droplet', snowflake: 'Snowflake', rainbow: 'Rainbow',
    mountain: 'Snow-capped mountain', palm: 'Palm tree', cactus: 'Cactus',
    rose: 'Wilted flower', red_rose: 'Rose', bouquet: 'Bouquet', clover: 'Four leaf clover',
    cherry: 'Cherries', peach: 'Peach', pepper: 'Hot pepper',
    globe: 'Globe showing americas', city: 'Cityscape', night_city: 'Night with stars',
    porch: 'House', church: 'Church', castle: 'Castle', statue: 'Statue of liberty',
    bridge: 'Bridge at night', island: 'Desert island',
    compass: 'Compass', luggage: 'Luggage', ticket: 'Ticket',
    key: 'Key', lock: 'Locked', unlock: 'Unlocked', shield: 'Shield', sword: 'Dagger',
    bomb: 'Bomb', gun: 'Water pistol|metal', hourglass: 'Hourglass not done', alarm: 'Alarm clock',
    judge: 'Balance scale', nazar: 'Nazar amulet', crystal_ball: 'Crystal ball',
    magic: 'Magic wand', light: 'Light bulb', flashlight: 'Flashlight', magnet: 'Magnet',
    candle: 'Candle', box: 'Wrapped gift', scroll: 'Scroll', newspaper: 'Newspaper',
    letter: 'Love letter', book: 'Open book', door: 'Door', rock: 'Rock',
    cross: 'Latin cross', verified: 'Check mark button', check: 'Dollar banknote',
    vegetable: 'Broccoli', napkin: 'Roll of paper',
  };
  const WORD_FX = {
    hype: 'fogo', hyped: 'fogo', lit: 'fogo', fire: 'fogo', fogo: 'fogo', burn: 'fogo', burning: 'fogo', blaze: 'fogo', inferno: 'fogo', flames: 'fogo', queima: 'fogo',
    smoke: 'fumaca', smokin: 'fumaca', smokey: 'fumaca', fumaca: 'fumaca', fog: 'fumaca', haze: 'fumaca', neblina: 'fumaca',
    face: 'flash', flash: 'flash', flashes: 'flash', paparazzi: 'flash', spotlight: 'flash', holofote: 'flash',
    ice: 'gelo', iced: 'gelo', icy: 'gelo', frozen: 'gelo', froze: 'gelo', freeze: 'gelo', gelo: 'gelo', frost: 'gelo',
    thunder: 'choque', lightning: 'choque', electric: 'choque', shock: 'choque', trovao: 'choque', raio: 'choque', boom: 'choque', bass: 'choque',
    gold: 'ouro', golden: 'ouro', ouro: 'ouro', crown: 'ouro', coroa: 'ouro', luxo: 'ouro', luxury: 'ouro',
  };
  const fluentUrl = (icon) => {
    const n = FLUENT[icon]?.split('|')[0]; if (!n) return null;
    const skin = n.endsWith('*'), name = n.replace('*', '');
    return 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/' + encodeURIComponent(name) + (skin ? '/Default' : '') + '/3D/' +
      name.toLowerCase().replace(/ /g, '_') + '_3d' + (skin ? '_default' : '') + '.png';
  };
  Object.assign(EDIT_OBJECTS, {
    crown: /^(crown|crowns|coroa)$/, ice: /^(ice|iced|icy|gelo|frozen|froze)$/, rocket: /^(rocket|rockets|foguete)$/,
    skull: /^(skull|caveira|dead|death|morte)$/, pill: /^(pill|pills|perc|percs|xan|xans)$/, bomb: /^(bomb|bombs|bomba)$/,
    lightning: /^(lightning|thunder|raio|trovao)$/, star: /^(star|stars|estrela|estrelas)$/, moon: /^(moon|lua)$/, key: /^(key|keys|chave|chaves)$/,
    plane: /^(jet|jets|plane|planes|aviao|jatinho)$/, helicopter: /^(helicopter|helicopters|helicoptero|chopper)$/, chain: /^(chain|chains|corrente|cordao)$/,
    watch: /^(rollie|rollies|patek|relogio)$/, wings: /^(spend|spent|gastar)$/,
    gun: /^(popped|glock|glocks|gun|guns|pistol|strap|draco|blicky|choppa)$/, kiss: /^(hoe|hoes|thot|thots)$/, rose: /^rip$/,
  });

  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const EditDirector = {
    line: undefined, cues: [], cursor: 0, lastT: 0, lastThing: 0, side: 0, pre: new Set(), recent: [], scanned: null, preQueue: [], preTimer: 0,

    clear() { this.line = undefined; this.cues = []; this.cursor = 0; editLayer.replaceChildren(); lyrics.querySelectorAll('.vt-edit-rain').forEach((n) => n.remove()); },
    init() { this.clear(); this.scanned = null; this.recent = []; this.preQueue = []; clearTimeout(this.preTimer); this.preTimer = 0; },
    onPlayPause(playing) { editLayer.classList.toggle('vt-edit-paused', !playing); },
    onSeek() { this.clear(); },
    onTrackChange() { this.init(); },
    onPulse() {},

    cachePre(u) {
      if (!u || this.pre.has(u)) return;
      if (this.pre.size >= 300) this.pre.delete(this.pre.values().next().value);
      this.pre.add(u);
      if (u.startsWith('data:')) { logoState.set(u, 'ok'); return; }
      if (logoState.has(u)) return;
      const im = new Image(); im.crossOrigin = 'anonymous';
      if (logoState.size >= 300) logoState.delete(logoState.keys().next().value);
      im.onload = () => { im.onload = im.onerror = null; logoState.set(u, 'ok'); };
      im.onerror = () => { im.onload = im.onerror = null; logoState.set(u, 'fail'); };
      im.src = u;
    },

    drainPreload() {
      this.preTimer = 0;
      if (!this.preQueue.length || document.hidden || !cfg.editMode) return;
      const batch = this.preQueue.splice(0, 4);
      for (const u of batch) this.cachePre(u);
      if (this.preQueue.length) this.preTimer = setTimeout(() => this.drainPreload(), 140);
    },

    preload() {
      if (this.scanned === L.lines) return; this.scanned = L.lines;
      this.preQueue = []; clearTimeout(this.preTimer); this.preTimer = 0;
      const queued = new Set();
      const enqueue = (u) => { if (u && !this.pre.has(u) && !queued.has(u)) { queued.add(u); this.preQueue.push(u); } };
      for (const ln of L.lines || []) {
        const words = ln.s.split(/\s+/).filter(Boolean);
        const cleaned = words.map((w) => EditNLP.clean(w));
        for (let i = 0; i < words.length; i++) {
          const th = EditNLP.thingAt(words, i, { cleaned });
          const u = th && (th.slug ? editLogo(th.slug) : fluentUrl(th.icon));
          if (u) enqueue(u);
          if (th?.slug && th.icon) enqueue(fluentUrl(th.icon));
          if (th?.concept && CONCEPT_VARIANTS[th.concept]) for (const v of CONCEPT_VARIANTS[th.concept]) enqueue(fluentUrl(v));
          if (th) i += th.span - 1;
        }
      }
      this.drainPreload();
    },

    syncLine(ln, idx, t) {
      if (!S.playing || document.hidden) return;
      this.preload();
      const measured = !!MEDIDOS[S.id]?.song;
      if (this.line !== ln || t < this.lastT - 0.3 || t - this.lastT > 1) {
        this.line = ln; this.cues = []; this.cursor = 0;
        const tm = ln && lineTiming(idx);
        if (tm) {
          let lastCueTime = -99;
          const cleaned = tm.words.map((w) => EditNLP.clean(w));
          const nlpOpts = measured ? { cleaned } : { cleaned, recent: this.recent };
          for (let i = 0; i < tm.words.length; i++) {
            const time = tm.at(i);
            const th = EditNLP.thingAt(tm.words, i, nlpOpts);
            const key = th && (th.fx || th.slug || th.icon);
            if (th && !this.cues.some((q) => q.key === key)) {
              if (measured || (this.cues.length < 3 && (th.fx === 'rain' || time - lastCueTime >= 0.75))) {
                this.cues.push({ time, thing: th, key });
                if (!th.fx) lastCueTime = time;
              }
            }
            if (th) i += th.span - 1;
          }
        }
      }
      this.lastT = t;
      while (this.cursor < this.cues.length && this.cues[this.cursor].time <= t) {
        const cue = this.cues[this.cursor++];
        if (t - cue.time > 0.5) continue;
        this.spawnThing(cue.thing);
      }
    },

    spawnRain() {
      if (reducedMotion()) return;
      const now = performance.now(); if (now - (this.lastRain || 0) < 6000) return; this.lastRain = now;
      const box = el('div', 'vt-edit-rain'), u = fluentUrl('bill');
      for (let i = 0; i < 20; i++) {
        const im = el('img'), far = Math.random() < 0.4; im.alt = ''; im.decoding = 'async'; im.src = u;
        im.style.left = (Math.random() * 100).toFixed(1) + '%';
        im.style.setProperty('--d', ((far ? 2.6 : 1.7) + Math.random() * 1.1).toFixed(2) + 's');
        im.style.setProperty('--dl', (Math.random() * 1.5).toFixed(2) + 's');
        im.style.setProperty('--r0', (Math.random() * 90 - 45).toFixed(0) + 'deg');
        im.style.setProperty('--r1', (Math.random() * 600 - 300).toFixed(0) + 'deg');
        if (far) im.classList.add('far');
        box.append(im);
      }
      lyrics.insertBefore(box, lyrCol);
      setTimeout(() => box.remove(), 5200);
    },

    spawnThing(th) {
      const now = performance.now();
      if (th.fx === 'rain') return this.spawnRain();
      const measured = !!MEDIDOS[S.id]?.song;
      if (!measured && now - this.lastThing < (th.brand ? 550 : 1800)) return;
      if (!th.slug && !th.icon) return;
      this.lastThing = now;
      if (!th.brand && th.icon) {
        this.recent.push(th.icon);
        if (this.recent.length > 5) this.recent.shift();
      }
      const lineBox = [...lyrCol.children].reverse().find((n) => !n.classList.contains('out')); if (!lineBox) return;
      let row = lineBox.querySelector('.vt-edit-row'); if (!row) { row = el('div', 'vt-edit-row'); lineBox.append(row); }
      if (row.children.length >= 4) {
        if (!measured) return;
        row.firstElementChild.remove();
      }
      const box = el('span', 'vt-edit-pop'), obj = el('span', 'vt-edit-obj');
      const cat = th.cat || OBJECT_CAT[th.icon] || (th.slug ? 'chrome' : 'heavy');
      box.dataset.cat = cat;
      box.append(el('i', 'vt-edit-flash'), el('i', 'vt-edit-spark'), el('i', 'vt-edit-ring'), obj);
      if (cat === 'gem') box.append(el('i', 'vt-edit-flare'));
      box.style.setProperty('--spin', (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 120) + 'deg');
      const svg = () => {
        obj.className = 'vt-edit-obj flat';
        box.classList.remove('wide');
        if (th.icon && EDIT_ICONS[th.icon]) H(obj).h = EDIT_ICONS[th.icon];
        else box.remove();
      };
      const object3d = () => {
        box.classList.remove('wide');
        if (cat === 'chrome') box.dataset.cat = OBJECT_CAT[th.icon] || 'heavy';
        const u = th.icon && fluentUrl(th.icon); if (!u) return svg();
        const mod = FLUENT[th.icon]?.split('|')[1] || '';
        obj.className = 'vt-edit-obj img' + (mod ? ' ' + mod : '');
        obj.replaceChildren();
        const im = el('img'); im.alt = ''; im.decoding = 'async'; im.onerror = svg; im.src = u; obj.append(im);
      };
      const logoUrl = th.slug && editLogo(th.slug);
      if (logoUrl && logoState.get(logoUrl) !== 'fail') {
        if (WIDE_LOGOS.has(th.slug)) box.classList.add('wide');
        box.dataset.cat = 'chrome';
        obj.className = 'vt-edit-obj chrome';
        obj.style.setProperty('--logo', 'url("' + logoUrl + '")');
        for (let z = 6; z >= 1; z--) { const l = el('i'); l.style.setProperty('--z', z); obj.append(l); }
        obj.append(el('b'));
        if (!logoUrl.startsWith('data:') && logoState.get(logoUrl) !== 'ok') {
          const probe = new Image(); probe.crossOrigin = 'anonymous';
          probe.onload = () => { probe.onload = probe.onerror = null; logoState.set(logoUrl, 'ok'); };
          probe.onerror = () => { probe.onload = probe.onerror = null; logoState.set(logoUrl, 'fail'); object3d(); };
          probe.src = logoUrl;
        }
      } else object3d();
      if (cat !== 'float' && !reducedMotion()) {
        setTimeout(() => !document.hidden && lineBox.isConnected && lineBox.animate([
          { translate: '0 0', filter: 'brightness(1)' }, { translate: '.035em -.03em', filter: 'brightness(1.45)', offset: 0.2 },
          { translate: '-.04em .025em', offset: 0.45 }, { translate: '.02em .015em', offset: 0.7 }, { translate: '0 0', filter: 'brightness(1)' },
        ], { duration: 260, easing: 'ease-out' }), 210);
      }
      row.append(box);
    },
  };

  function setEditMode(on) {
    if (root.classList.contains('vt-edit-on') === on) return;
    root.classList.toggle('vt-edit-on', !!on);
    if (!on) {
      EditDirector.clear();
    } else {
      EditDirector.onTrackChange(S.id, S.title);
    }
    L.idx = -2; // refaz a linha da letra (a palavra de direção entra ou sai dela)
    if (!S.playing) syncLyrics();
  }

  // ---------------------------------------------------------------- letra
  // Cada linha contém ataques de palavras e fim da voz em centésimos de segundo
  // na gravação do single. O deslocamento do clipe foi medido separadamente.
  const WORD_SCORE = {
    helicopter: [
      [1438, 1460, 1486, 1514, 1522, 1534, 1552, 1574, 1604],
      [1620, 1664, 1690, 1698, 1708, 1738, 1746],
      [1804, 1850, 1862, 1874, 1890, 1928],
      [1930, 1950, 1958, 1974, 2004, 2012, 2042, 2066, 2148],
      [2150, 2176, 2190, 2202, 2230, 2238, 2248, 2274, 2292, 2328],
      [2334, 2360, 2380, 2410, 2424, 2450, 2472, 2480],
      [2508, 2530, 2556, 2600, 2628, 2658, 2664],
      [2688, 2716, 2734, 2760, 2782, 2846, 2856],
      [2872, 2890, 2916, 2942, 2952],
      [2972, 2990, 3006, 3016, 3030, 3050, 3058, 3070, 3100, 3114, 3132],
      [3144, 3152, 3162, 3184, 3210, 3216, 3230, 3290, 3296],
      [3304, 3320, 3348, 3364, 3394, 3402, 3428, 3438, 3452, 3478],
      [3482, 3498, 3526, 3548, 3560, 3576, 3588, 3618, 3636],
      [3662, 3682, 3696, 3708, 3720, 3742, 3750, 3766, 3794, 3806],
      [3842, 3852, 3872, 3882, 3904, 3928, 3944, 3974, 3986],
      [4022, 4034, 4062, 4082, 4094, 4110, 4150, 4204, 4216, 4250, 4266],
      [4278, 4304, 4336, 4380, 4394, 4422, 4456, 4474, 4484, 4500, 4514, 4530],
      [4556, 4572, 4608, 4634, 4648, 4664, 4680, 4696, 4708],
      [4726, 4744, 4754, 4774, 4790, 4818, 4826, 4842, 4862, 4874, 4888],
      [4906, 4918, 4932, 4956, 4976, 5008, 5018, 5036, 5050, 5068],
      [5078, 5092, 5108, 5138, 5154, 5186, 5202, 5220, 5230, 5244],
      [5270, 5282, 5290, 5326, 5334, 5348, 5362, 5378, 5396, 5420, 5426],
      [5450, 5470, 5484, 5502, 5528, 5544, 5558, 5582],
      [5592, 5648, 5664, 5678, 5734, 5804],
      [5826, 5852, 5860, 5892, 5930, 5946, 5970, 5980, 6000, 6012, 6072],
      [6186, 6200, 6218, 6254, 6290, 6306, 6328, 6338, 6356, 6374, 6436],
      [6546, 6578, 6602, 6632, 6664, 6718, 6722, 6754, 6784, 6856, 6880],
      [6900, 6938, 6966, 6992, 7024, 7048, 7066, 7084, 7114, 7142, 7166, 7192],
      [7262, 7276, 7290, 7326, 7362, 7380, 7402, 7412, 7434, 7446, 7500],
      [7618, 7634, 7650, 7690, 7722, 7738, 7762, 7772, 7794, 7806, 7868],
      [7980, 8010, 8038, 8066, 8098, 8150, 8156, 8186, 8216, 8288, 8308],
      [8334, 8370, 8398, 8424, 8454, 8482, 8498, 8518, 8546, 8578, 8602, 8644, 8658],
      [8734, 8744, 8756, 8766, 8790, 8824, 8874, 8898, 8908, 8936, 8958],
      [9010, 9078, 9112, 9146, 9178, 9210, 9260, 9282, 9290, 9320, 9364, 9384],
      [9392, 9412, 9440, 9472, 9490, 9502, 9558, 9590, 9620, 9658, 9666, 9678, 9714],
      [9728, 9746, 9798, 9830, 9848, 9862, 9928, 9942],
      [9948, 9972, 10004, 10022, 10040, 10070, 10074],
      [10134, 10144, 10166, 10198, 10210, 10220, 10308, 10312],
      [10314, 10340, 10368, 10382, 10398, 10486, 10490],
      [10492, 10522, 10552, 10566, 10576, 10614],
      [10648, 10664, 10696, 10730, 10754, 10778],
      [10792, 10814, 10834, 10872, 10876, 10924, 10928],
      [10930, 10966, 10982, 11038, 11066, 11086, 11102, 11134, 11148, 11158, 11180, 11192, 11214],
      [11226, 11240, 11258, 11288, 11310, 11322, 11338, 11358, 11402, 11422, 11446, 11458, 11484],
      [11558, 11574, 11590, 11624, 11660, 11676, 11700, 11710, 11734, 11744, 11792, 11814, 11834],
      [11916, 11932, 11950, 11986, 12020, 12036, 12060, 12070, 12106, 12118, 12162, 12182, 12192, 12254],
      [12260, 12310, 12336, 12364, 12396, 12436, 12454, 12484, 12516, 12544, 12574, 12604, 12618, 12620],
      [12632, 12668, 12688, 12702, 12724, 12798, 12814, 12844, 12876, 12900, 12926],
      [12988, 13012, 13022, 13054, 13088, 13110, 13132, 13144, 13166, 13176, 13238, 13248],
      [13350, 13370, 13380, 13412, 13450, 13472, 13492, 13504, 13524, 13534, 13594, 13604],
      [13710, 13742, 13768, 13798, 13828, 13880, 13888, 13918, 13942, 13948, 13970],
      [14068, 14104, 14130, 14156, 14188, 14224, 14248, 14280, 14308, 14336, 14398],
      [14422, 14444, 14456, 14488, 14524, 14544, 14566, 14576, 14598, 14608, 14672, 14682],
      [14782, 14802, 14814, 14846, 14884, 14902, 14926, 14936, 14956, 14966, 15104, 15140],
      [15144, 15174, 15202, 15230, 15260, 15302, 15322, 15350, 15382, 15400, 15416],
      [15498, 15536, 15572, 15590, 15618, 15660, 15680, 15712, 15742, 15766, 15796],
      [],
    ],
    franchise: [
      [232, 294],
      [516, 578, 610],
      [792, 880, 922],
      [],
      [2166, 2208, 2222, 2244, 2282, 2358, 2378],
      [2398, 2424, 2440, 2476, 2514, 2528, 2538, 2588, 2668, 2674],
      [2706, 2724, 2746, 2782, 2800, 2840, 2862, 2902, 2910],
      [3026, 3076, 3094, 3132, 3152, 3174, 3284, 3308],
      [3402, 3442, 3460, 3492, 3516, 3534, 3544, 3548],
      [3638, 3656, 3676, 3752, 3776, 3784, 3832, 3842, 3946, 3952],
      [3954, 3964, 3984, 4002, 4024, 4062, 4080, 4098, 4136, 4150, 4168, 4184],
      [4262, 4276, 4296, 4320, 4334, 4352, 4372, 4400, 4432, 4534, 4580, 4612],
      [4628, 4728, 4800, 4862],
      [4882, 4894, 4910, 4932, 4952, 4990, 5010, 5026, 5054, 5064, 5082, 5146, 5192, 5196],
      [5198, 5204, 5222, 5244, 5302, 5320, 5338, 5378, 5422, 5452, 5484],
      [5496, 5514, 5542, 5562, 5572, 5588, 5612, 5636, 5650, 5680, 5726, 5762, 5780, 5804, 5880, 5900],
      [5904, 5910, 5940, 5958, 5994, 6020, 6024],
      [6036, 6086, 6096, 6118, 6152, 6170, 6192, 6228, 6250],
      [6344, 6384, 6404, 6416, 6460, 6500, 6518, 6538, 6552, 6568, 6578],
      [6580, 6614, 6638, 6652, 6700, 6728, 6782, 6808, 6848, 6870, 6882],
      [6888, 6912, 6936, 6944, 6964, 7006, 7018, 7038, 7070, 7078, 7096, 7100],
      [7194, 7272, 7336, 7348, 7376, 7388, 7418, 7444, 7484, 7488],
      [7514, 7524, 7556, 7566, 7578, 7626, 7646, 7660, 7690, 7698, 7720, 7738, 7788, 7798],
      [7816, 7838, 7852, 7894, 7932, 7954, 7972, 8008, 8028, 8050, 8090, 8110],
      [8126, 8146, 8164, 8182, 8206, 8232, 8262],
      [8264, 8284, 8320, 8338, 8354, 8398, 8466, 8490],
      [8512, 8548, 8570, 8592, 8624, 8642, 8648, 8672, 8720],
      [8744, 8770, 8792, 8802, 8818, 8864, 8884, 8902, 8930, 8938, 8960, 8980, 9014, 9022],
      [9048, 9092, 9110, 9126, 9174, 9188, 9212, 9228, 9234, 9250, 9264, 9290, 9312, 9326, 9348],
      [9350, 9366, 9408, 9426, 9440, 9472, 9484, 9500, 9512, 9548, 9558, 9578, 9714, 9728, 9736],
      [9754, 9798, 9808, 9820, 9866, 9890, 9906, 10042, 10054],
      [10060, 10108, 10118, 10134, 10172, 10202, 10216, 10274, 10340, 10350, 10360],
      [10372, 10426, 10446, 10482, 10514, 10530, 10582, 10652, 10664, 10672],
      [10682, 10704, 10724, 10738, 10760, 10796, 10822, 10830],
      [10840, 10880, 10892, 10914, 10950, 10988, 11032, 11048],
      [11068, 11096, 11108, 11144, 11184, 11200, 11224, 11260, 11322, 11340, 11350, 11354],
      [11378, 11394, 11418, 11454, 11474, 11512, 11534, 11572, 11690, 11700],
      [11702, 11748, 11764, 11802, 11822, 11844, 11880, 11906],
      [11986, 12038, 12078, 12232, 12252, 12270, 12310, 12330],
      [12346, 12424, 12450, 12462, 12502, 12526, 12542, 12578, 12600, 12616, 12644],
      [12656, 12678, 12692, 12712, 12730, 12768, 12792, 12806],
      [12810, 12846, 12852, 12872, 12882, 12900, 12922],
      [12930, 12950, 12964, 12990, 13004, 13022, 13044, 13060, 13086, 13098, 13120, 13140, 13178, 13198, 13212, 13228],
      [13232, 13276, 13298, 13308, 13352, 13388, 13472, 13510, 13532],
      [13544, 13578, 13620, 13696, 13726, 13738, 13776, 13816, 13852, 13894, 13910],
      [13930, 13970, 14012, 14032, 14052, 14110, 14134],
      [14244, 14270, 14282, 14322, 14342, 14364, 14390],
      [14398, 14436, 14456, 14474, 14494, 14510, 14532],
      [14538, 14552, 14570, 14588, 14608, 14614, 14626, 14646, 14666, 14690, 14706, 14768, 14782, 14820, 14856],
      [14862, 14882, 14900, 14940, 14964, 15000, 15018, 15074, 15092, 15128],
      [15136, 15150, 15172, 15196, 15206, 15230, 15244, 15274, 15282, 15314, 15354, 15398],
      [15410, 15424, 15450, 15458, 15476, 15510, 15518, 15548, 15556, 15568, 15580, 15598, 15612],
      [15618, 15626, 15656, 15668, 15716, 15732, 15738],
      [15740, 15750, 15758, 15790, 15818, 15834, 15854, 15916, 15944, 15970, 15986, 16006, 16068],
      [16080, 16098, 16118, 16136, 16186, 16206, 16214, 16252, 16296, 16312, 16332, 16356, 16378, 16382],
      [16394, 16408, 16436, 16458, 16488, 16524, 16586, 16604, 16624, 16640, 16682, 16696],
      [16702, 16716, 16768, 16796, 16850, 16892, 16912, 16932, 16952, 16978, 16990, 17010],
      [17028, 17074, 17088, 17108, 17142, 17156, 17224, 17242],
      [17264, 17290, 17300, 17342, 17380, 17398, 17420, 17454, 17532, 17550],
      [17572, 17592, 17614, 17648, 17666, 17704, 17726, 17766, 17844, 17864],
      [17890, 17940, 17956, 17998, 18014, 18022],
      [18112, 18154, 18170, 18178],
      [18204, 18252, 18270, 18288, 18308, 18328, 18348, 18386, 18402],
      [18580, 18628, 18642, 18658, 18702, 18716],
      [18734, 18782, 18796, 18812, 18856, 18866],
      [18894, 18938, 19028],
      [19204, 19250, 19268, 19282, 19322, 19338, 19352],
      [19364, 19410, 19428, 19442, 19482, 19498, 19512],
      [19926, 19984],
      [],
    ],
  };
  const MEDIDOS = {
    '1tkUP3W4kWg': { record: 15660798, offset: 2.1 },
    'g1-46Nu3HxQ': { song: 'helicopter', record: 29836994, offset: 19.541 },
    'QVG6VY-PFGk': { song: 'helicopter', record: 29836994, offset: 0 },
    '_VRyoaNF9sk': { song: 'franchise', record: 950164, offset: 32.189 },
    'e9LjL3XYoms': { song: 'franchise', record: 950164, offset: 0 },
  };
  async function measuredLyrics(score) {
    const response = await fetch('https://lrclib.net/api/get/' + score.record);
    if (!response.ok) return [];
    const record = await response.json();
    const lines = [];
    const timings = WORD_SCORE[score.song];
    for (const raw of (record.syncedLyrics || '').split('\n')) {
      const match = raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
      if (!match) continue;
      const s = match[3].trim(), row = timings[lines.length];
      const count = s ? s.split(/\s+/).length : 0;
      if (!row || row.length !== (count ? count + 1 : 0)) return [];
      lines.push(row.length ? { s, t: row[0] / 100, starts: row.slice(0,-1).map(v => v / 100), end: row.at(-1) / 100 + .13 }
        : { s, t: Math.max(+match[1] * 60 + +match[2], lines.at(-1)?.end || 0) });
    }
    return lines.length === timings.length ? lines : [];
  }
  const L = { lines: null, idx: -1, forKey: '', offset: 0, intro: 0, source: '' };
  function cleanMeta() {
    let title = S.title, artist = S.artist.replace(/\s*[-–—]\s*Topic$/i, '');
    const credit = !S.atv && title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (credit) { artist = credit[1]; title = credit[2]; }
    title = title.replace(/\s*[(\[](?:official\s+)?(?:music video|video(?:clip)?|audio|lyric(?:s| video)?|clipe oficial|vídeo oficial)(?:\s+(?:HD|4K))?[)\]]/gi, '')
      .replace(/\s*[(\[](?:feat|ft|part)\.?\s+[^)\]]+[)\]]/gi, '').replace(/\s+(?:feat|ft|part)\.?\s+.*$/i, '');
    artist = artist.replace(/\s+(?:feat|ft|part)\.?\s+.*$/i, '');
    return { title: title.trim(), artist: artist.trim() };
  }
  let lyrAbort = null;
  async function fetchTimeout(url, signal, ms = 8000) {
    const ac = new AbortController();
    const onAbort = () => ac.abort();
    if (signal) { if (signal.aborted) { ac.abort(); } else signal.addEventListener('abort', onAbort, { once: true }); }
    const timer = setTimeout(() => ac.abort(), ms);
    try { return await fetch(url, { signal: ac.signal }); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
  }
  async function loadLyrics() {
    if (lyrAbort) { lyrAbort.abort(); lyrAbort = null; }
    const { id, key } = S;
    L.forKey = key; L.lines = null; L.idx = -1; L.intro = 0; L.source = '';
    const saved = store.get('letra-offset:' + id, 0);
    L.offset = Number.isFinite(saved) ? saved : 0;
    lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr');
    if (!id || mp()?.classList.contains('ad-showing')) return;
    const ac = (lyrAbort = new AbortController());
    const { title, artist } = cleanMeta();
    // Deslocamentos já medidos à mão (clipe em relação à letra do álbum), em segundos.
    const score = MEDIDOS[id];
    let lines = [], source = 'YouTube Music', intro = 0, approx = false;
    const present = () => S.key === key && L.forKey === key && !ac.signal.aborted;
    const player = mp()?.getPlayerResponse?.();
    const album = player?.videoDetails?.videoId === id && player.videoDetails.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';
    if (score?.song) {
      try { lines = await measuredLyrics(score); } catch { /* As fontes normais continuam disponíveis. */ }
      if (!present()) return;
      if (lines.length) { intro = score.offset; source = 'LRCLIB · voz medida'; }
    }
    if (!lines.length && !album && player?.videoDetails?.videoId === id) {
      const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const track = tracks.find((c) => !c.kind && c.baseUrl && !c.vssId?.startsWith('a.'));
      if (track) {
        try {
          const url = new URL(track.baseUrl);
          url.searchParams.set('fmt', 'json3');
          const response = await fetchTimeout(url, ac.signal);
          if (response.ok) {
            const cc = await response.json();
            for (const event of cc.events || []) {
              const s = event.segs?.map((seg) => seg.utf8).join('').trim();
              if (!s || !Number.isFinite(event.tStartMs)) continue;
              const words = (event.segs || []).map((seg) => {
                const w = (seg.utf8 || '').trim();
                const off = Number.isFinite(seg.tOffsetMs) ? seg.tOffsetMs : 0;
                return w ? { w, t: (event.tStartMs + off) / 1000 } : null;
              }).filter(Boolean);
              lines.push({
                t: event.tStartMs / 1000,
                end: (event.tStartMs + event.dDurationMs) / 1000,
                s,
                words: words.length > 1 ? words : null,
              });
            }
            if (lines.length) source = 'Legendas do clipe';
          }
        } catch { /* A legenda anunciada pelo player pode estar indisponível. */ }
      }
    }
    if (!present()) return;
    if (!lines.length) try {
      const next = await api('/next', { videoId: id });
      const tabs = findDeep(next.contents, (n) => Array.isArray(n.tabs))?.tabs || [];
      const browseId = tabs.map((t) => t.tabRenderer?.endpoint?.browseEndpoint?.browseId).find((v) => v?.startsWith('MPLY'));
      if (present() && browseId) {
        const page = await api('/browse', { browseId });
        const cues = findDeep(page.contents, (n) => n.timedLyricsModel)?.timedLyricsModel?.lyricsData?.timedLyricsData || [];
        for (const cue of cues) {
          const ms = cue.cueRange?.startTimeMilliseconds;
          if (ms != null && ms !== '' && Number.isFinite(+ms) && +ms >= 0 && typeof cue.lyricLine === 'string') {
            lines.push({ t: +ms / 1000, s: cue.lyricLine });
          }
        }
      }
    } catch { /* A resposta web pode não oferecer letra com tempo. */ }
    if (!present()) return;
    if (!lines.some((l) => l.s.trim())) {
      if (!title || !(S.dur > 0)) return;
      source = 'LRCLIB';
      try {
        // Regra tolerante: entre as letras sincronizadas da música, usa a de duração mais próxima.
        // Se nenhuma bate com a duração (clipe com intro ou final diferente), mostra assim mesmo,
        // marca como aproximada e deixa o ajuste fino para as teclas [ e ].
        const primary = artist.split(/\s+(?:e|and|&|x)\s+|,\s+/i)[0] || '';
        const norm = (s) => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        const urls = [...new Set([artist, primary].filter(Boolean))].map((name) => 'search?' + new URLSearchParams({ track_name: title, artist_name: name }));
        urls.push('search?' + new URLSearchParams({ q: (primary + ' ' + title).trim() }));
        const batches = await Promise.all(urls.map(async (u) => {
          try { const r = await fetchTimeout('https://lrclib.net/api/' + u, ac.signal); return r.ok ? await r.json() : []; } catch { return []; }
        }));
        if (!present()) return;
        const seen = new Set();
        const recs = batches.flat().filter((x) => x?.syncedLyrics && x.duration > 0 && !seen.has(x.id) && seen.add(x.id));
        const nt = norm(title), na = norm(primary);
        const titleOk = (x) => { const n = norm(x.trackName); return !!n && (n === nt || n.includes(nt) || nt.includes(n)); };
        const artistOk = (x) => { const n = norm(x.artistName); return !na || (!!n && (n.includes(na) || na.includes(n))); };
        const diff = (x) => Math.abs(x.duration - S.dur);
        const both = recs.filter((x) => titleOk(x) && artistOk(x));
        const medido = MEDIDOS[id] && recs.find((x) => x.id === MEDIDOS[id].record);
        const rec = medido || (both.length ? both : recs.filter(titleOk)).sort((a, b) => diff(a) - diff(b))[0];
        if (!rec) return;
        if (medido) intro = MEDIDOS[id].offset;
        else if (diff(rec) > 3) {
          approx = true; source = 'LRCLIB · tempo aproximado';
          // capítulos na descrição ("0:00 Intro" / "0:25 Nome da música") dizem onde a música começa
          const desc = player?.videoDetails?.shortDescription || '';
          const ch = [...desc.matchAll(/^\s*(\d+):([0-5]\d)\s+(.+)$/gm)];
          if (ch.length > 1 && !+ch[0][1] && !+ch[0][2] && /^intro/i.test(ch[0][3].trim())) {
            const start = +ch[1][1] * 60 + +ch[1][2];
            if (start > 0 && Math.abs(S.dur - start - rec.duration) <= 3) { intro = start; approx = false; }
          }
        }
        lines = rec.syncedLyrics.split('\n').flatMap((line) => {
          const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
          return m ? [{ t: +m[1] * 60 + +m[2], s: m[3].trim() }] : [];
        });
      } catch { return; }
    }
    if (!present() || !lines.some((l) => l.s.trim())) return;
    L.lines = lines.sort((a, b) => a.t - b.t); L.source = source; L.intro = intro; L.approx = approx;
    if (approx && S.lyrOn && !L.offset) toast('Letra de outra versão da música: ajuste o tempo com [ e ]');
    root.classList.add('vt-has-lyr'); syncLyrics(); wakePulse();
  }
  // Letra em estilo "edit": só a linha atual, grande, com as palavras entrando uma a uma
  // (zoom com desfoque, deslize, batida), e uma palavra de destaque em itálico na cor da capa.
  // tempo de cada palavra da linha: usado pela letra na tela e pelo modo edit, para os dois baterem
  function lineTiming(idx) {
    const ln = L.lines?.[idx]; if (!ln) return null;
    const words = ln.s.split(/\s+/).filter(Boolean); if (!words.length) return null;
    const nextT = L.lines[idx + 1]?.t ?? ln.t + 4;
    const dur = Math.max(0.6, Math.min(6, nextT - ln.t));
    const step = Math.min(0.3, (dur * 0.7) / words.length);
    return { ln, words, step, at: i => ln.starts?.[i] ?? (ln.t + i * step) };
  }
  function showLine(idx, time) {
    for (const old of [...lyrCol.children]) { if (old.classList.contains('out')) continue; old.classList.add('out'); setTimeout(() => old.remove(), 420); }
    const tm = lineTiming(idx); if (!tm) return;
    const { ln, words } = tm;
    const elapsed = Math.max(0, time - ln.t);
    // destaque: a palavra mais longa (5+ letras); empate fica com a última
    let emph = -1, best = 4;
    words.forEach((w, i) => { const n = w.replace(/[^\p{L}]/gu, '').length; if (n >= best && words.length > 1) { best = n; emph = i; } });
    const len = ln.s.length;
    const box = el('div', 'vt-lyr-line v' + (idx % 4));
    // Helicopter e Franchise: mesma letra das outras (palavra a palavra, fonte Edit, inclinação), só que com o tempo
    // medido de cada palavra; do roteiro dessas músicas aproveita apenas a palavra de destaque escolhida pelo sentido.
    const art = TRACK_ART[MEDIDOS[S.id]?.song];
    const accent = art?.accents ? words.findIndex((w) => EditNLP.clean(w) === art.accents[idx]) : -1;
    if (accent >= 0) emph = accent;
    box.style.fontSize = 'calc(' + (len < 12 ? '6em' : len < 22 ? '4.8em' : len < 40 ? '3.8em' : len < 64 ? '3em' : '2.4em') + ' * var(--lyr-k, 1))';
    box.style.setProperty('--rot', (((idx * 37) % 5) - 2) * 0.7 + 'deg');
    let fxCount = 0;
    words.forEach((w, i) => {
      const s = el('span', 'vt-w' + (i === emph ? ' em' : ''), w);
      s.style.animationDelay = Math.max(0, tm.at(i) - ln.t - elapsed).toFixed(2) + 's';
      const fx = cfg.editMode && fxCount < 2 && WORD_FX[EditNLP.clean(w)];
      if (fx) {
        fxCount++;
        const inner = el('span', 'vt-fx', w); s.textContent = ''; s.append(inner); s.classList.add('fx-' + fx);
        inner.style.animationDelay = (parseFloat(s.style.animationDelay) + (fx === 'fumaca' ? 0.6 : 0)).toFixed(2) + 's';
      }
      box.append(s, ' ');
    });
    lyrCol.append(box);
  }
  function syncLyrics() {
    if (document.hidden || S.orig || !S.lyrOn || !L.lines || L.forKey !== S.key) return;
    const time = SP ? spTime() : mp()?.getCurrentTime();
    if (!Number.isFinite(time)) return;
    const t = time - L.intro - L.offset;
    let idx = -1;
    for (let i = 0; i < L.lines.length; i++) { if (L.lines[i].t <= t) idx = i; else break; }
    if (idx >= 0 && t >= L.lines[idx].end) idx = -1;
    if (idx !== L.idx) {
      L.idx = idx;
      showLine(idx, t);
    }
    if (cfg.editMode) EditDirector.syncLine(L.lines[idx], idx, t);
  }

  // ---------------------------------------------------------------- fila
  let qSig = '';
  function readQueue() {
    if (SP) return spQueue();
    const q = $('ytmusic-player-queue'); if (!q) return [];
    const els = $$('ytmusic-player-queue-item', q).filter((e) => !e.closest('#counterpart-renderer'));
    let sel = els.findIndex((e) => e.hasAttribute('selected')); if (sel < 0) sel = 0;
    return els.slice(sel, sel + 14).map((e, i) => {
      const d = e.data || {};
      return { el: e, cur: i === 0 && e.hasAttribute('selected'), id: d.videoId || '', title: txt(d.title) || $('.song-title', e)?.textContent || '',
        by: (d.shortBylineText?.runs?.[0]?.text) || txt(d.longBylineText).split(' • ')[0] || '', thumb: thumbOf(d.thumbnail, 120) || $('img', e)?.src || '' };
    });
  }
  function renderQueue() {
    const items = readQueue();
    const sig = items.map((i) => i.id + (i.cur ? '*' : '')).join(',');
    if (sig === qSig) return; qSig = sig;
    queue.style.opacity = items.length ? 1 : 0;
    qSub.textContent = items.length > 1 ? (items.length - 1) + ' na fila' : '';
    qList.replaceChildren(...items.map((it) => {
      const row = el('div', 'vt-qitem' + (it.cur ? ' cur' : ''));
      const im = el('img'); im.loading = 'lazy'; if (it.thumb) im.src = it.thumb;
      const tx = el('div'); tx.append(el('b', '', it.title), el('span', '', it.by));
      row.append(im, tx);
      if (it.cur) { const bars = el('span', 'vt-qbars'); bars.append(el('i'), el('i'), el('i')); row.append(bars); }
      row.onclick = () => {
        if (it.cur) return;
        if (it.play) return it.play();
        const pb = $('ytmusic-play-button-renderer', it.el);
        if (pb) pb.click(); else if (it.el.data?.navigationEndpoint) go(it.el.data.navigationEndpoint);
      };
      return row;
    }));
    qList.scrollTop = 0;
  }

  // ---------------------------------------------------------------- laço principal
  let tickN = 0, lastLogged = null, lastSeekW = '', lastTimeTxt = '', lastVolV = '', lastArtMeta = '', lastArtCands = [];
  function tick() {
    tickN++;
    if (SP) return spTick();
    // "Ainda está ouvindo?" — confirma sozinho mesmo com a janela oculta, senão a música para escondida atrás da pele
    if (tickN % 10 === 0) { const yt = $('ytmusic-you-there-renderer'); if (yt && yt.offsetParent) $('button', yt)?.click(); }
    if (document.hidden || S.orig) return;
    const p = mp();
    const isLogged = loggedIn();
    if (isLogged !== lastLogged) {
      lastLogged = isLogged;
      loginPill.style.display = isLogged ? 'none' : '';
      bLike.style.display = isLogged ? '' : 'none';
    }
    if (!p) return;
    const vd = p.getVideoData() || {}; const st = p.getPlayerState(); const md = navigator.mediaSession?.metadata;
    const id = vd.video_id || '';
    const ad = p.classList.contains('ad-showing');
    const title = ad ? 'Anúncio' : md?.title || vd.title || ''; const artist = ad ? 'YouTube' : md?.artist || vd.author || '';
    const mdArt = md?.artwork?.length ? md.artwork[md.artwork.length - 1]?.src || '' : '';
    const artMeta = id + '|' + title + '|' + mdArt;
    if (artMeta !== lastArtMeta) { lastArtMeta = artMeta; lastArtCands = artCandidates(md, id); }
    const cands = lastArtCands; const key = id + '|' + title + '|' + (cands[0] || '');
    const v = ytVideo();
    S.dur = (ad ? v?.duration : p.getDuration()) || 0; S.time = (ad ? v?.currentTime : p.getCurrentTime()) || 0;
    const playing = ad ? !!v && !v.paused : st === 1 || st === 3;
    // anúncio: o botão de pular do próprio site fica escondido atrás da pele; este aqui aciona ele
    const skip = ad && $$('.ytp-ad-skip-button-modern, .ytp-skip-ad-button, .ytp-ad-skip-button').find((b) => b.offsetParent);
    // O YouTube ignora clique gerado por código, então a pele abre um recorte exatamente sobre o
    // botão "Pular" verdadeiro: ele aparece através da interface e recebe o clique real.
    V.skipBtn = skip || null;
    let hole = '';
    if (skip) {
      const r = skip.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) {
        const x0 = Math.round(r.left - 6), y0 = Math.round(r.top - 6), x1 = Math.round(r.right + 6), y1 = Math.round(r.bottom + 6);
        hole = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${x0} ${y0}H${x1}V${y1}H${x0}Z")`;
      }
    }
    if (hole !== V.hole) { V.hole = hole; root.style.clipPath = hole; }
    const pr = p.getPlayerResponse?.(); S.atv = pr?.videoDetails?.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';

    if (key !== S.key && id) {
      const idChanged = id !== S.id;
      if (idChanged || ad) setFlipped(false);
      S.key = key; S.id = id; S.title = title; S.artist = artist;
      titleEl.textContent = nowT.textContent = title || '—'; artistEl.textContent = nowA.textContent = artist || '';
      setArt(cands);
      if (idChanged) { L.lines = null; lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr'); }
      clearTimeout(V.lyrT); V.lyrT = setTimeout(loadLyrics, 900);
      qSig = '';
      if (cfg.editMode) EditDirector.onTrackChange(id, title);
    }
    if (playing !== S.playing) {
      S.playing = playing;
      root.classList.toggle('vt-playing', playing);
      H(bPlay).h = icon(playing ? 'pause' : 'play');
      if (cfg.editMode) EditDirector.onPlayPause(playing);
      if (playing) wakePulse();
    }

    // vídeo de fundo: só quando a faixa tem imagem de verdade
    const hasVideo = !!(cfg.bgVideo && id && v && v.videoWidth > 0 && (ad || !S.atv));
    if (hasVideo !== S.hasVideo) { S.hasVideo = hasVideo; root.classList.toggle('vt-hasvideo', hasVideo); }
    if (id) ensureCapture();
    // qualidade do vídeo: o site escolhe pelo tamanho do player dele (pequeno, escondido atrás da pele),
    // então a pele pede a maior que a tela aproveita e confere de novo de tempos em tempos.
    if (hasVideo && !ad && tickN % 5 === 0) {
      const lv = p.getAvailableQualityLevels?.() || [];
      const telaH = Math.max(1080, screen.height * devicePixelRatio);
      const want = [['hd2160', 2160], ['hd1440', 1440], ['hd1080', 1080], ['hd720', 720], ['large', 480]].find(([q, h]) => h <= telaH && lv.includes(q))?.[0];
      if (S.qualityFor !== id) { S.qualityFor = id; S.qTries = 0; }
      if (want && p.getPlaybackQuality?.() !== want && S.qTries < 8) { S.qTries++; try { p.setPlaybackQualityRange(want, want); } catch {} }
    }

    // progresso
    if (!seeking) {
      const sw = (S.dur ? (S.time / S.dur) * 100 : 0).toFixed(2) + '%';
      if (sw !== lastSeekW) { lastSeekW = sw; seekFill.style.width = sw; }
    }
    const tl = S.dur ? fmt(S.time) + ' / ' + fmt(S.dur) : '';
    if (tl !== lastTimeTxt) { lastTimeTxt = tl; timeLbl.textContent = tl; }

    // volume, repetir, gostei
    const vv = String(p.isMuted() ? 0 : p.getVolume());
    if (document.activeElement !== volIn && vv !== lastVolV) { lastVolV = vv; volIn.value = vv; }
    const muted = p.isMuted() || p.getVolume() === 0;
    if (muted !== V.muted) { V.muted = muted; H(bVol).h = icon(muted ? 'mute' : 'vol'); }
    const rm = bar()?.getAttribute('repeat-mode') || 'NONE';
    if (rm !== V.rm) { V.rm = rm; H(bRep).h = icon(rm === 'ONE' ? 'repeat1' : 'repeat'); bRep.classList.toggle('on', rm !== 'NONE'); }
    const ls = $('ytmusic-player-bar ytmusic-like-button-renderer')?.getAttribute('like-status') || '';
    if (ls !== V.ls) { V.ls = ls; H(bLike).h = icon(ls === 'LIKE' ? 'heartOn' : 'heart'); bLike.classList.toggle('on', ls === 'LIKE'); }

    if (tickN % 3 === 0) renderQueue();
  }
  setInterval(() => { try { tick(); } catch (e) { if (V.err !== String(e)) console.error('[vitral] tick', e); V.err = String(e.stack || e); } }, 400);

  let lastDateKey = '';
  function tickClock(force = false) {
    if (!force && (document.hidden || S.orig || !cfg.clock)) return;
    const d = new Date();
    const hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    const changed = timeTxt.textContent !== hm;
    if (changed) timeTxt.textContent = hm;
    if (changed || force || !clkKey) clockClip();
    const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    if (dk !== lastDateKey) {
      lastDateKey = dk;
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace('.', '');
      dateEl.textContent = cap(d.toLocaleDateString('pt-BR', { weekday: 'short' })) + ' ' + d.getDate() + ' ' + cap(d.toLocaleDateString('pt-BR', { month: 'short' }));
    }
  }
  tickClock(true); setInterval(tickClock, 5000);

  // ---------------------------------------------------------------- controles
  const clickBar = (sel, fallback) => { const b = $(sel, bar() || document); if (b) b.click(); else fallback?.(); };
  const togglePlay = () => { const p = mp(); if (!p) return; (S.playing ? p.pauseVideo() : p.playVideo()); };
  bPlay.onclick = togglePlay;
  bNext.onclick = () => clickBar('.next-button', () => mp()?.nextVideo());
  bPrev.onclick = () => clickBar('.previous-button', () => mp()?.previousVideo());
  bShuf.onclick = () => { clickBar('.shuffle'); toast('Fila embaralhada'); qSig = ''; };
  bRep.onclick = () => clickBar('.repeat');
  bLike.onclick = () => { const r = $('ytmusic-player-bar ytmusic-like-button-renderer'); const b = r && ($('#button-shape-like button', r) || $('.like', r)); if (b) b.click(); };
  bFull.onclick = () => host.toggleFullscreen?.();
  bVol.onclick = () => { const p = mp(); if (!p) return; p.isMuted() ? p.unMute() : p.mute(); };
  volIn.oninput = () => { const p = mp(); if (!p) return; p.unMute(); p.setVolume(+volIn.value); };
  const lyrSyncers = [];
  const setLyr = (on) => {
    S.lyrOn = on; store.set('letra', on); root.classList.toggle('vt-lyr-on', on);
    bLyr.classList.toggle('on', on); lyrPill.classList.toggle('on', on);
    lyrSyncers.forEach((fn) => fn());
    L.idx = -2;
    if (on) { if (!L.lines) toast(S.id ? 'Sem letra sincronizada para esta faixa' : 'Letra ligada'); else syncLyrics(); }
    wakePulse();
  };
  bLyr.onclick = lyrPill.onclick = () => setLyr(!S.lyrOn);
  bLyr.classList.toggle('on', S.lyrOn);

  let seeking = false;
  const seekFrac = (e) => { const r = seekBar.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
  const updateSeekTip = (f) => {
    if (!S.dur) { seekTip.textContent = ''; return; }
    seekTip.textContent = fmt(f * S.dur);
    seekTip.style.left = (f * 100).toFixed(2) + '%';
  };
  const seekTo = (e) => {
    const f = seekFrac(e);
    const sw = (f * 100).toFixed(2) + '%';
    lastSeekW = sw; seekFill.style.width = sw;
    updateSeekTip(f);
    if (S.dur) (SP ? spSeek(f * S.dur) : mp()?.seekTo(f * S.dur, true));
    if (cfg.editMode) EditDirector.onSeek();
    if (!S.playing) syncLyrics();
  };
  const endSeek = () => { if (!seeking) return; seeking = false; seek.classList.remove('drag'); };
  seek.addEventListener('pointerdown', (e) => { seeking = true; seek.classList.add('drag'); seek.setPointerCapture(e.pointerId); seekTo(e); });
  seek.addEventListener('pointermove', (e) => { if (seeking) seekTo(e); else updateSeekTip(seekFrac(e)); });
  seek.addEventListener('pointerup', endSeek);
  seek.addEventListener('pointercancel', endSeek);
  seek.addEventListener('lostpointercapture', endSeek);

  // inclinação 3D do cartão (agrupada em 1 atualização por quadro via rAF)
  let tiltRaf = 0, tiltX = 0, tiltY = 0;
  const applyTilt = () => {
    tiltRaf = 0;
    if (flip.classList.contains('vt-turned')) return;
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = (tiltX - r.left) / r.width - 0.5, y = (tiltY - r.top) / r.height - 0.5;
    const gx = ((x + 0.5) * 100).toFixed(1) + '%', gy = ((y + 0.5) * 100).toFixed(1) + '%';
    card.classList.add('vt-tilting');
    card.style.transform = `rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 14).toFixed(2)}deg) translateZ(10px)`;
    card.style.setProperty('--gx', gx); card.style.setProperty('--gy', gy);
    art.style.setProperty('--gx', gx); art.style.setProperty('--gy', gy);
  };
  const resetTilt = () => {
    if (tiltRaf) { cancelAnimationFrame(tiltRaf); tiltRaf = 0; }
    card.classList.remove('vt-tilting'); card.style.transform = '';
    card.style.removeProperty('--gx'); card.style.removeProperty('--gy');
    art.style.removeProperty('--gx'); art.style.removeProperty('--gy');
  };
  stage.addEventListener('pointermove', (e) => {
    if (flip.classList.contains('vt-turned')) return;
    tiltX = e.clientX; tiltY = e.clientY;
    if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
  });
  stage.addEventListener('pointerleave', resetTilt);
  stage.addEventListener('pointercancel', resetTilt);

  // modo original (para conta, configurações e o que a pele não cobre)
  const setOrig = (on) => {
    if (S.orig === on) return;
    S.orig = on; root.classList.toggle('vt-orig', on);
    if (on) {
      if (pulseId) { cancelAnimationFrame(pulseId); pulseId = 0; }
    } else {
      try { tick(); } catch {}
      tickClock(true); syncLyrics(); wakePulse();
    }
  };
  srcBtn.onclick = () => setOrig(true);
  backPill.onclick = () => setOrig(false);

  host.onFullscreen?.((fs) => { root.classList.toggle('vt-fs', fs); H(bFull).h = icon(fs ? 'unfull' : 'full'); });
  host.isFullscreen?.().then((fs) => { root.classList.toggle('vt-fs', fs); H(bFull).h = icon(fs ? 'unfull' : 'full'); });

  let idleT = 0, lastMoveAt = 0, isIdle = false, isTopNear = false;
  const resetIdle = () => {
    if (isIdle) { isIdle = false; root.classList.remove('vt-idle'); }
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (!root.classList.contains('vt-searching')) { isIdle = true; root.classList.add('vt-idle'); }
    }, 3500);
  };
  root.addEventListener('mousemove', (e) => {
    const topNear = e.clientY < 90 && e.clientX < 260;
    if (topNear !== isTopNear) { isTopNear = topNear; root.classList.toggle('vt-topnear', topNear); }
    const now = performance.now();
    if (isIdle || now - lastMoveAt > 250) { lastMoveAt = now; resetIdle(); }
  }, { passive: true });

  // ---------------------------------------------------------------- painel: busca, biblioteca, páginas
  const nav = []; let reqN = 0;
  const openSearch = (focus = true) => { root.classList.add('vt-searching'); if (focus) setTimeout(() => input.focus(), 30); if (!nav.length && !input.value) showLibrary(); };
  const closeSearch = () => { root.classList.remove('vt-searching'); input.blur(); };
  const isOpen = () => root.classList.contains('vt-searching');
  bSearch.onclick = () => (isOpen() ? closeSearch() : openSearch());
  bLib.onclick = () => { if (isOpen() && !input.value && nav.length === 1) return closeSearch(); input.value = ''; openSearch(false); showLibrary(); };
  root.addEventListener('pointerdown', (e) => { if (isOpen() && !e.target.closest('.vt-panel, .vt-search, .vt-dock')) closeSearch(); });

  const playRef = (x) => (typeof x === 'function' ? x() : go(x)); // Spotify: função; YouTube Music: endpoint
  function playItem(it) { if (it.play) { playRef(it.play); closeSearch(); } else if (it.open) openPage(it); }
  function activate(it) { return it.open ? openPage(it) : playItem(it); }

  function tile(it) {
    const t = el('div', 'vt-tile' + (it.round ? ' round' : ''));
    const im = el('div', 'im'); if (it.thumb) { const i = el('img'); i.loading = 'lazy'; i.src = it.thumb; im.append(i); }
    if (it.play && it.open) { const pb = el('button', 'vt-playbadge'); H(pb).h = icon('play'); pb.title = 'Tocar'; pb.onclick = (e) => { e.stopPropagation(); playItem({ play: it.play }); }; im.append(pb); }
    t.append(im, el('b', '', it.title), el('span', '', it.sub)); t.title = it.title;
    t.onclick = () => activate(it);
    return t;
  }
  function row(it) {
    const r = el('div', 'vt-row');
    const im = el('div', 'im'); if (it.thumb) { const i = el('img'); i.loading = 'lazy'; i.src = it.thumb; im.append(i); }
    const tx = el('div', 'tx'); tx.append(el('b', '', it.title), el('span', '', it.sub));
    r.append(im, tx); if (it.dur) r.append(el('em', '', it.dur));
    r.onclick = () => activate(it);
    return r;
  }
  function renderPanel() {
    const cur = nav[nav.length - 1]; panel.classList.toggle('has', !!cur); if (!cur) return;
    const frag = document.createDocumentFragment();
    const head = el('div', 'vt-phead');
    if (nav.length > 1) { const b = btn('', 'back', 'Voltar'); b.onclick = () => { nav.pop(); renderPanel(); }; head.append(b); }
    head.append(el('b', '', cur.title || ''));
    if (cur.playAll) { const pa = el('button', 'vt-pill'); pa.style.background = 'rgba(var(--ac),.75)'; pa.style.borderRadius = '1.1em'; H(pa).h = icon('play') + '<span>Tocar tudo</span>'; pa.onclick = () => { playRef(cur.playAll); closeSearch(); }; head.append(pa); }
    if (cur.title || nav.length > 1) frag.append(head);
    if (cur.loading) frag.append(el('div', 'vt-spin'));
    else if (!cur.sections?.length) frag.append(el('div', 'vt-empty', cur.empty || 'Nada encontrado.'));
    else for (const s of cur.sections) {
      const sec = el('div', 'vt-sec'); if (s.title) sec.append(el('h4', '', s.title));
      const asRows = cur.rows && s.items.every((i) => !i.round) && s.items.some((i) => i.dur || !i.open);
      const box = el('div', asRows ? 'vt-rows' : 'vt-tiles');
      box.append(...s.items.slice(0, asRows ? 200 : 24).map(asRows ? row : tile));
      if (!asRows) box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && box.scrollWidth > box.clientWidth) { box.scrollLeft += e.deltaY * 1.4; e.preventDefault(); } }, { passive: false });
      sec.append(box); frag.append(sec);
    }
    pScroll.replaceChildren(frag); pScroll.scrollTop = 0;
  }

  async function showLibrary() {
    if (SP) return spLibrary();
    const n = ++reqN; nav.length = 0; nav.push({ title: loggedIn() ? 'Sua biblioteca' : 'Início', loading: true }); renderPanel();
    try {
      const jobs = [api('/browse', { browseId: 'FEmusic_home' })];
      if (loggedIn()) jobs.unshift(api('/browse', { browseId: 'FEmusic_liked_playlists' }));
      const res = await Promise.allSettled(jobs); if (n !== reqN) return;
      let secs = [];
      res.forEach((r, i) => { if (r.status !== 'fulfilled') return; const ps = parseSections(r.value); if (loggedIn() && i === 0 && ps[0] && !ps[0].title) ps[0].title = 'Playlists'; secs = secs.concat(ps); });
      nav[0] = { title: loggedIn() ? 'Sua biblioteca' : 'Início', sections: secs.slice(0, 7), empty: 'Não consegui carregar. Tente buscar.' };
    } catch { if (n !== reqN) return; nav[0] = { title: 'Início', sections: [], empty: 'Não consegui carregar. Tente buscar.' }; }
    renderPanel();
  }

  async function doSearch(q) {
    if (SP) return spSearch(q);
    const n = ++reqN; nav.length = 0; nav.push({ title: '', loading: true }); renderPanel();
    try {
      const r = await api('/search', { query: q }); if (n !== reqN) return;
      // quando o site devolve tudo num bloco só, separa os artistas (redondos) numa fileira própria
      const secs = [];
      for (const s of parseSections(r)) {
        const rd = s.items.filter((i) => i.round), sq = s.items.filter((i) => !i.round);
        if (rd.length && sq.length) { secs.push({ title: s.title, items: sq }, { title: 'Artistas', items: rd }); } else secs.push(s);
      }
      nav[0] = { title: '', sections: secs, empty: 'Nada encontrado para “' + q + '”.' };
    } catch { if (n !== reqN) return; nav[0] = { sections: [], empty: 'A busca falhou. Tente de novo.' }; }
    renderPanel();
  }

  async function openPage(it) {
    if (SP) return spPage(it);
    const n = ++reqN; const page = { title: it.title, loading: true, rows: true }; nav.push(page); renderPanel();
    try {
      const be = it.open.browseEndpoint;
      const r = await api('/browse', { browseId: be.browseId, params: be.params }); if (n !== reqN) return;
      page.sections = parseSections(r); page.loading = false;
      const header = r.header || findDeep(r.contents, (x) => x.musicResponsiveHeaderRenderer || x.musicDetailHeaderRenderer || x.musicImmersiveHeaderRenderer);
      const pa = header && findDeep(header, (x) => (x.watchPlaylistEndpoint || x.watchEndpoint) && !x.browseEndpoint);
      page.playAll = pa ? (pa.watchPlaylistEndpoint ? { watchPlaylistEndpoint: pa.watchPlaylistEndpoint } : { watchEndpoint: pa.watchEndpoint }) : it.play || page.sections[0]?.items.find((i) => i.play)?.play || null;
    } catch { if (n !== reqN) return; page.loading = false; page.sections = []; page.empty = 'Não consegui abrir.'; }
    renderPanel();
  }

  let typeT = 0;
  input.addEventListener('input', () => { clearTimeout(typeT); const q = input.value.trim(); if (!q) return showLibrary(); typeT = setTimeout(() => doSearch(q), 280); });

  // ---------------------------------------------------------------- teclado
  window.addEventListener('keydown', (e) => {
    if (S.orig) return;
    const inInput = e.target === input;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (!inInput && e.key === '/')) { stop(); return openSearch(); }
    if (e.key === 'Escape' && root.classList.contains('vt-cfg-open')) { stop(); root.classList.remove('vt-cfg-open'); bCfg.classList.remove('on'); return; }
    if (e.target?.closest?.('.vt-cfg') && /^Arrow/.test(e.key)) { e.stopImmediatePropagation(); return; } // setas ajustam o controle em foco
    if (e.key === 'Escape') { stop(); if (isOpen()) { if (nav.length > 1) { nav.pop(); renderPanel(); } else closeSearch(); } return; }
    if (inInput) {
      if (e.key === 'Enter') { clearTimeout(typeT); const q = input.value.trim(); if (q) doSearch(q); }
      e.stopImmediatePropagation(); return; // o YouTube Music não deve ver o que é digitado aqui
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (SP && spKey(e, stop)) return;
    const p = mp();
    switch (e.key) {
      case ' ': stop(); togglePlay(); break;
      case 'ArrowRight': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bNext.click() : (p?.seekTo(Math.min(S.dur, S.time + 5), true), !S.playing && setTimeout(syncLyrics, 120)); break;
      case 'ArrowLeft': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bPrev.click() : (p?.seekTo(Math.max(0, S.time - 5), true), !S.playing && setTimeout(syncLyrics, 120)); break;
      case 'ArrowUp': stop(); if (p) { p.unMute(); p.setVolume(Math.min(100, p.getVolume() + 5)); } break;
      case 'ArrowDown': stop(); if (p) p.setVolume(Math.max(0, p.getVolume() - 5)); break;
      case '[': case ']': {
        if (!S.id || e.target?.isContentEditable || e.target?.matches?.('input, textarea, select')) return;
        stop();
        const k = 'letra-offset:' + S.id, saved = store.get(k, 0);
        L.offset = (Number.isFinite(saved) ? saved : 0) + (e.key === ']' ? 0.25 : -0.25);
        store.set(k, L.offset); syncLyrics();
        toast('Ajuste da letra: ' + (L.offset > 0 ? '+' : '') + L.offset.toFixed(2).replace('.', ',') + ' s');
        break;
      }
      case 'l': case 'L': stop(); setLyr(!S.lyrOn); break;
      case 'm': case 'M': stop(); bVol.click(); break;
      case 'n': case 'N': stop(); bNext.click(); break;
      case 'p': case 'P': stop(); bPrev.click(); break;
      case 'f': case 'F': stop(); host.toggleFullscreen?.(); break;
      default: if (e.key.length === 1) e.stopImmediatePropagation();
    }
  }, true);
  for (const t of ['keyup', 'keypress']) window.addEventListener(t, (e) => { if (!S.orig) e.stopImmediatePropagation(); }, true);

  // primeira abertura sem nada tocando: já mostra a biblioteca
  setTimeout(() => { if (!S.id && location.pathname !== '/watch' && !new URLSearchParams(location.search).has('v') && (SP || ytApp()?.networkManager)) { openSearch(false); } }, 2500);
  // ================================================================ configurações
  const saveCfg = () => store.set('cfg', cfg);
  const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [255, 96, 170]; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  let lastAcStr = '', lastAclStr = '';
  function applyAccent() {
    // automática: segue o vídeo quando há vídeo (ambilight); senão, a capa
    let col = V.ambiOn && V.vidAc ? { ac: V.vidAc.ac.map(Math.round), acl: V.vidAc.acl.map(Math.round) } : V.autoAc;
    if (cfg.colorMode === 'fixa') { const ac = hexRgb(cfg.color); col = { ac, acl: ac.map((v) => Math.round(v + (255 - v) * 0.45)) }; }
    if (!col) return;
    const acStr = col.ac.join(','), aclStr = col.acl.join(',');
    if (acStr !== lastAcStr) { lastAcStr = acStr; root.style.setProperty('--ac', acStr); }
    if (aclStr !== lastAclStr) { lastAclStr = aclStr; root.style.setProperty('--acl', aclStr); }
  }

  // anel giratório e espectro (efeitos extras da luz da borda)
  const ring = el('div', 'vt-ring'); ring.append(el('i'));
  const spec = el('canvas', 'vt-spec'); const sctx = spec.getContext('2d');
  glow.after(ring, spec);

  // ambilight: com vídeo ao fundo e cor automática, a luz da borda copia as cores de cada canto do vídeo
  // (miniatura do quadro atual, esticada, desfocada e recortada só nas bordas) e a cor de destaque acompanha.
  const ambi = el('canvas', 'vt-ambi'); ambi.width = 48; ambi.height = 27; const ambiCtx = ambi.getContext('2d', { willReadFrequently: true }); glow.before(ambi);
  let ambiN = 0;
  function ambiSample() {
    const on = cfg.colorMode === 'auto' && S.hasVideo && video.videoWidth > 0;
    if (on !== V.ambiOn) { V.ambiOn = on; root.classList.toggle('vt-ambi-on', on); if (!on) { V.vidAc = null; applyAccent(); } }
    if (!on || !S.playing) return;
    try {
      ambiCtx.globalAlpha = 0.35; ambiCtx.drawImage(video, 0, 0, 48, 27); // mistura com o quadro anterior: troca suave
      const col = accentFrom(ambi); if (!col) return;
      const p = V.vidAc || col, k = 0.16, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      V.vidAc = { ac: mix(p.ac, col.ac), acl: mix(p.acl, col.acl) };
      applyAccent();
    } catch { /* quadro ainda não disponível */ }
  }
  let specW = 0, specH = 0, specGrad = null, specGradAc = '', specGradH = 0, specDirty = false;
  const syncSpecSize = () => {
    const w = spec.clientWidth, h = spec.clientHeight;
    if (w && h && (w !== specW || h !== specH)) { specW = spec.width = w; specH = spec.height = h; specGrad = null; }
  };
  glassBuilds.set(spec, syncSpecSize);
  glassRO.observe(spec);
  function drawSpec() {
    if (!specW || !specH) syncSpecSize();
    const w = specW, h = specH; if (!w || !h) return;
    if (!analyser || !freq || !S.playing) {
      if (specDirty) { sctx.clearRect(0, 0, w, h); specDirty = false; }
      return;
    }
    sctx.clearRect(0, 0, w, h);
    specDirty = true;
    const n = 64, bw = w / (n * 2), k = Math.min(2.2, cfg.glowAmount);
    const ac = lastAcStr || '255,96,170';
    if (!specGrad || ac !== specGradAc || h !== specGradH) {
      specGradAc = ac; specGradH = h;
      specGrad = sctx.createLinearGradient(0, h, 0, 0);
      specGrad.addColorStop(0, `rgba(${ac},.95)`); specGrad.addColorStop(1, `rgba(${ac},0)`);
    }
    sctx.fillStyle = specGrad;
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, Math.pow(freq[i + 1] / 255, 1.6) * h * 0.8 * k);
      sctx.fillRect(w / 2 + i * bw + 1, h - bh, bw - 2, bh); sctx.fillRect(w / 2 - (i + 1) * bw + 1, h - bh, bw - 2, bh);
    }
  }

  // equalizador de verdade: o som do player passa por 10 filtros antes de sair
  const EQ_F = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const EQ_PRE = {
    plano: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], graves: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0], subgrave: [9, 8, 5, 2, 0, 0, 0, 0, 1, 2],
    agudos: [0, 0, 0, 0, 0, 1, 2, 4, 5, 6], voz: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1], rock: [5, 4, 2, 0, -1, 0, 2, 3, 4, 4],
    hiphop: [6, 5, 3, 1, -1, -1, 1, 1, 2, 3], eletronica: [5, 4, 1, 0, -2, 1, 1, 2, 4, 5], acustico: [3, 3, 2, 1, 1, 1, 2, 3, 3, 2], loudness: [6, 4, 1, 0, -1, -1, 0, 1, 4, 5],
  };
  const EQ = { ctx: null, el: null, filters: [], pre: null };
  function eqHook() { // só depois de um gesto do usuário, senão o navegador deixaria o áudio mudo
    const v = ytVideo(); if (!v) return false; if (EQ.el === v) return true;
    try {
      EQ.ctx = EQ.ctx || new AudioContext();
      const src = EQ.ctx.createMediaElementSource(v);
      EQ.pre = EQ.ctx.createGain();
      EQ.filters = EQ_F.map((f, i) => { const b = EQ.ctx.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking'; b.frequency.value = f; b.Q.value = 1.1; return b; });
      [src, EQ.pre, ...EQ.filters, EQ.ctx.destination].reduce((a, b) => (a.connect(b), b));
      EQ.el = v; EQ.ctx.resume();
      return true;
    } catch (e) { console.warn('[vitral] equalizador', e); toast('Não consegui ligar o equalizador nesta faixa.'); return false; }
  }
  function applyEq() {
    if (!EQ.el) return;
    const g = cfg.eqOn ? cfg.eq : EQ_PRE.plano; const t = EQ.ctx.currentTime;
    EQ.filters.forEach((b, i) => b.gain.setTargetAtTime(g[i] || 0, t, 0.05));
    EQ.pre.gain.setTargetAtTime(Math.pow(10, (-Math.max(0, ...g) * 0.6) / 20), t, 0.05); // folga para não distorcer
  }
  const eqGesture = () => { if (cfg.eqOn && !S.orig) { if (eqHook()) applyEq(); EQ.ctx?.resume(); } };
  window.addEventListener('pointerdown', eqGesture, true); window.addEventListener('keydown', eqGesture, true);

  // fontes de música: a interface conversa com a fonte por este contrato. Hoje só o YouTube Music
  // está implementado; o Spotify entra aqui (open.spotify.com) com as mesmas funções.
  const SOURCES = {
    ytmusic: { name: 'YouTube Music', host: 'music.youtube.com', ready: true,
      play: () => mp()?.playVideo(), pause: () => mp()?.pauseVideo(), next: () => bNext.click(), prev: () => bPrev.click(),
      seek: (t) => mp()?.seekTo(t, true), setVolume: (v) => mp()?.setVolume(v), state: () => S, queue: readQueue,
      search: (q) => api('/search', { query: q }), open: go },
    spotify: { name: 'Spotify', host: 'open.spotify.com', ready: true },
  };

  const THEMES = { claro: { blur: 1, sat: 1, bright: 1 }, cristal: { blur: 0.35, sat: 1.1, bright: 1.08 }, fume: { blur: 1.5, sat: 0.9, bright: 0.92 }, noite: { blur: 2.2, sat: 0.8, bright: 0.8 }, aurora: { blur: 1.2, sat: 1.3, bright: 1.02 } };
  function applyCfg() {
    root.dataset.tema = cfg.theme;
    Object.assign(GT, THEMES[cfg.theme] || THEMES.claro); glassList.forEach((f) => f());
    root.dataset.luz = cfg.glow ? cfg.glowFx : 'off';
    root.style.setProperty('--glow-k', cfg.glowAmount);
    root.style.setProperty('--lyr-k', cfg.lyricSize);
    root.style.setProperty('--bg-dim', cfg.bgDim);
    root.style.setProperty('--bg-blur', cfg.bgBlur + 'px');
    root.classList.toggle('vt-bgblur', cfg.bgBlur > 0);
    root.classList.toggle('vt-noclock', !cfg.clock);
    if (cfg.clock) tickClock(true);
    if (lyrics.dataset.estilo !== cfg.lyricStyle) { lyrics.dataset.estilo = cfg.lyricStyle; L.idx = -2; if (!S.playing) syncLyrics(); }
    setEditMode(!!cfg.editMode);
    root.classList.toggle('vt-autohide', !!cfg.autoHide);
    applyAccent(); applyEq();
    if (!cfg.glow || cfg.glowFx === 'fixa' || cfg.glowFx === 'espectro') {
      const fx = cfg.glow ? cfg.glowFx : 'off';
      const bs = fx === 'fixa' || fx === 'espectro' ? '0.300' : '0.000';
      if (bs !== lastGlowB) { lastGlowB = bs; glow.style.setProperty('--beat', bs); }
    }
    wakePulse();
  }

  // ---- painel (vidro) ----
  P.cfg = '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 7h8M18 7h2M4 12h2M12 12h8M4 17h10M20 17h0"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="12" r="2.200"/><circle cx="17" cy="17" r="2.200"/>';
  const cfgSheet = glass(el('div', 'vt-cfg vt-smoke'), { blur: 20, scale: 70, bezel: 26, bright: 0.98 });
  const cfgScroll = el('div', 'vt-cfg-scroll'); cfgSheet.append(cfgScroll); root.append(cfgSheet);
  const bCfg = btn('', 'cfg', 'Configurações'); bFull.before(bCfg);
  bCfg.onclick = () => { root.classList.toggle('vt-cfg-open'); bCfg.classList.toggle('on', root.classList.contains('vt-cfg-open')); };

  const changed = (after) => { saveCfg(); applyCfg(); after?.(); };
  const section = (title) => { const s = el('div', 'vt-cs'); s.append(el('h4', '', title)); cfgScroll.append(s); return s; };
  const line = (parent, label, control, hint, col) => { const r = el('div', 'vt-cr' + (col ? ' col' : '')); const l = el('div', 'vt-cl'); l.append(el('b', '', label)); if (hint) l.append(el('span', '', hint)); r.append(l, control); parent.append(r); return r; };
  const syncers = [];
  const toggle = (key, after) => { const b = el('button', 'vt-tg'); const sync = () => b.classList.toggle('on', !!cfg[key]); b.onclick = () => { cfg[key] = !cfg[key]; sync(); changed(after); }; sync(); syncers.push(sync); return b; };
  const slider = (key, min, max, step, fmt) => {
    const w = el('div', 'vt-sl'); const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; const o = el('em');
    const sync = () => { i.value = cfg[key]; o.textContent = fmt(cfg[key]); };
    i.oninput = () => { cfg[key] = +i.value; o.textContent = fmt(cfg[key]); changed(); }; sync(); syncers.push(sync); w.append(i, o); return w;
  };
  const chips = (key, opts, after) => {
    const w = el('div', 'vt-chips'); const sync = () => [...w.children].forEach((c) => c.classList.toggle('on', c.dataset.v === String(cfg[key])));
    for (const [v, label] of opts) { const c = el('button', 'vt-chip', label); c.dataset.v = v; c.onclick = () => { cfg[key] = v; sync(); changed(after); }; w.append(c); }
    sync(); syncers.push(sync); return w;
  };
  const pct = (v) => Math.round(v * 100) + '%';

  const head = el('div', 'vt-cfg-head'); head.append(el('b', '', 'Configurações'));
  const bX = btn('', 'back', 'Fechar (Esc)'); bX.onclick = () => bCfg.click(); head.prepend(bX); cfgScroll.append(head);

  let s = section('Modo Edit');
  line(s, 'Modo Edit', toggle('editMode'), 'Mostra a logo da marca ou o desenho do objeto embaixo da letra, na hora da palavra');
  line(s, 'Esconder controles sozinho', toggle('autoHide'), 'Sem mexer o mouse, somem a fila e a barra: ficam só o clipe, o relógio e os efeitos');

  s = section('Tema');
  line(s, 'Vidro', chips('theme', [['claro', 'Claro'], ['cristal', 'Cristal'], ['fume', 'Fumê'], ['noite', 'Noite'], ['aurora', 'Aurora']]), null, true);
  line(s, 'Relógio', toggle('clock'));

  s = section('Cor');
  line(s, 'Cor de destaque', chips('colorMode', [['auto', 'Automática (capa ou vídeo)'], ['fixa', 'Fixa']]), 'Com vídeo, a luz copia as cores da cena (ambilight); sem vídeo, usa a capa', true);
  const sw = el('div', 'vt-sw');
  const pick = el('input'); pick.type = 'color'; pick.value = cfg.color; pick.title = 'Escolher outra cor';
  const setColor = (hex) => { cfg.color = hex; cfg.colorMode = 'fixa'; pick.value = hex; syncers.forEach((f) => f()); changed(); };
  for (const hex of ['#ff4fa3', '#ff5a3c', '#ffb02e', '#b8ff3c', '#2bffb0', '#35c8ff', '#7a6bff', '#d65bff', '#ffffff']) { const b = el('button'); b.style.background = hex; b.title = hex; b.onclick = () => setColor(hex); sw.append(b); }
  pick.oninput = () => setColor(pick.value); sw.append(pick);
  line(s, 'Cor fixa', sw, null, true);

  s = section('Luz da borda');
  line(s, 'Luz em volta da tela', toggle('glow'));
  line(s, 'Efeito', chips('glowFx', [['pulso', 'Pulso na batida'], ['respirar', 'Respirar'], ['fixa', 'Fixa'], ['orbita', 'Órbita'], ['arco', 'Arco-íris'], ['espectro', 'Espectro']]), null, true);
  line(s, 'Intensidade', slider('glowAmount', 0.2, 2.5, 0.05, pct));

  s = section('Fundo');
  line(s, 'Vídeo ao fundo', toggle('bgVideo'), 'Desligado: capa desfocada em movimento');
  line(s, 'Escurecer', slider('bgDim', 0, 0.85, 0.01, pct));
  line(s, 'Desfocar', slider('bgBlur', 0, 40, 1, (v) => v + ' px'));

  s = section('Letra');
  const tgLyr = el('button', 'vt-tg'); const syncLyr = () => tgLyr.classList.toggle('on', S.lyrOn); tgLyr.onclick = () => setLyr(!S.lyrOn); syncLyr();
  lyrSyncers.push(syncLyr);
  line(s, 'Mostrar a letra', tgLyr, 'Ajuste fino do tempo: teclas [ e ]');
  line(s, 'Estilo', chips('lyricStyle', [['edit', 'Edit'], ['impacto', 'Impacto'], ['cinema', 'Cinema'], ['cartaz', 'Cartaz'], ['editorial', 'Editorial'], ['neon', 'Neon'], ['karaoke', 'Karaokê'], ['limpo', 'Limpo'], ['maquina', 'Máquina']]), null, true);
  line(s, 'Tamanho', slider('lyricSize', 0.6, 1.6, 0.05, pct));

  s = section('Equalizador');
  const eqBox = el('div', 'vt-eq'); const eqIn = [];
  const eqSync = () => { eqIn.forEach((i, k) => { i.value = cfg.eq[k]; }); eqBox.classList.toggle('off', !cfg.eqOn); };
  line(s, 'Equalizador', toggle('eqOn', () => { if (cfg.eqOn && eqHook()) applyEq(); eqSync(); }));
  line(s, 'Predefinição', chips('eqPreset', [['plano', 'Plano'], ['graves', 'Graves'], ['subgrave', 'Subgrave'], ['voz', 'Voz'], ['agudos', 'Agudos'], ['rock', 'Rock'], ['hiphop', 'Hip-hop'], ['eletronica', 'Eletrônica'], ['acustico', 'Acústico'], ['loudness', 'Loudness']],
    () => { cfg.eq = [...(EQ_PRE[cfg.eqPreset] || EQ_PRE.plano)]; saveCfg(); eqSync(); applyEq(); }), null, true);
  EQ_F.forEach((f, k) => {
    const lab = el('label'); const i = el('input'); i.type = 'range'; i.min = -12; i.max = 12; i.step = 0.5; i.title = (f < 1000 ? f + ' Hz' : f / 1000 + ' kHz');
    i.oninput = () => { cfg.eq[k] = +i.value; cfg.eqPreset = 'manual'; syncers.forEach((fn) => fn()); saveCfg(); applyEq(); };
    eqIn.push(i); lab.append(i, el('span', '', f < 1000 ? String(f) : f / 1000 + 'k')); eqBox.append(lab);
  });
  s.append(eqBox); eqSync(); syncers.push(eqSync);

  s = section('Fonte de música');
  const srcChips = el('div', 'vt-chips');
  for (const [id, src] of Object.entries(SOURCES)) { const on = id === (SP ? 'spotify' : 'ytmusic'); const ok = src.ready && (on || id !== 'spotify' || host.browser);
    const c = el('button', 'vt-chip' + (on ? ' on' : ''), ok ? src.name : src.name + ' · só na extensão'); if (!ok) c.setAttribute('disabled', '');
    c.onclick = () => { if (!on) location.href = 'https://' + src.host + '/'; }; srcChips.append(c); }
  line(s, 'Tocando de', srcChips, null, true);

  const foot = el('div', 'vt-cfg-foot');
  const reset = el('button', 'vt-chip', 'Restaurar padrão');
  reset.onclick = () => { Object.assign(cfg, JSON.parse(JSON.stringify(CFG_DEF))); pick.value = cfg.color; syncers.forEach((f) => f()); changed(); toast('Configurações restauradas'); };
  foot.append(reset, el('span', '', 'Vitral 1.1')); cfgScroll.append(foot);

  // ================================================================ fonte: Spotify (open.spotify.com)
  // O player web do Spotify não oferece API para a página: a pele lê e aciona os controles dele pelos
  // data-testid, e busca navegando por dentro do site e lendo o resultado. Não há vídeo nem captura de
  // áudio (conteúdo protegido): o fundo é a capa, e o equalizador e o pulso da batida ficam sem efeito.
  const spQ = (id, r = document) => r.querySelector('[data-testid="' + id + '"]');
  const spNav = (path) => { V.spNavAt = Date.now(); history.pushState(null, '', path); window.dispatchEvent(new PopStateEvent('popstate', { state: null })); };
  // logado: aparece o avatar da conta; enquanto a página carrega, conta como não logado
  const spLogged = () => !!spQ('user-widget-link') || (!spQ('login-button') && !!spQ('now-playing-widget') && !spQ('signup-bar'));
  const spSetInput = (inp, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, String(v)); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const spClock = (t) => { const m = /(\d+):(\d\d)(?::(\d\d))?/.exec(t || ''); return m ? (m[3] ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2]) : 0; };
  const spBar = () => spQ('playback-progressbar')?.querySelector('input[type=range]');
  const spUnit = (inp) => (+inp.max > 20000 ? 1000 : 1); // a barra pode estar em milissegundos
  const spT = { val: 0, at: 0 };
  function spTime() {
    const inp = spBar();
    const v = inp && +inp.max > 0 ? +inp.value / spUnit(inp) : spClock(spQ('playback-position')?.textContent);
    if (v !== spT.val) { spT.val = v; spT.at = performance.now(); }
    return S.playing ? v + Math.min(1.2, (performance.now() - spT.at) / 1000) : v; // o site só atualiza de segundo em segundo
  }
  const spDur = () => { const inp = spBar(); return inp && +inp.max > 0 ? +inp.max / spUnit(inp) : spClock(spQ('playback-duration')?.textContent); };
  function spSeek(t) { const inp = spBar(); if (inp && +inp.max > 0) spSetInput(inp, Math.round(t * spUnit(inp))); }
  const spToQueue = () => setTimeout(() => { if (spLogged()) spNav('/queue'); }, 1200);
  async function spWait(test, ms = 6000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { await new Promise((r) => setTimeout(r, 250)); if (!spQ('loading-page') && test()) return true; } return false; }
  // toca um item cuja linha já saiu da tela: abre a página dele e aciona o botão de tocar de lá
  async function spPlayHref(href) {
    if (!href) return; spNav(href);
    await new Promise((r) => setTimeout(r, 700));
    await spWait(() => document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]'));
    document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]')?.click(); spToQueue();
  }

  function spRow(row) {
    const a = row.querySelector('a[href*="/track/"]'); const href = a?.getAttribute('href') || '';
    const title = a?.textContent || row.querySelector('[dir="auto"]')?.textContent || '';
    const sub = [...row.querySelectorAll('a[href*="/artist/"]')].map((x) => x.textContent).join(', ');
    const dur = [...row.querySelectorAll('[data-encore-id="text"]')].map((e) => e.textContent.trim()).find((t) => /^\d+:\d\d$/.test(t)) || '';
    return { title: title.trim(), sub, thumb: row.querySelector('img')?.src || '', dur,
      play: () => { if (row.isConnected) { (row.querySelector('button') || row).click(); spToQueue(); } else spPlayHref(href); } };
  }
  const SP_LINK = 'a[href*="/artist/"], a[href*="/album/"], a[href*="/playlist/"]';
  function spSections(noRows) {
    const main = document.querySelector('main'); if (!main) return [];
    const out = [];
    for (const sec of [...main.querySelectorAll('section')].filter((x) => !x.parentElement.closest('section'))) {
      const title = sec.getAttribute('aria-label') || sec.querySelector('h2')?.textContent || '';
      if (/podcast|epis|audiol|audiobook|gêneros|genres/i.test(title)) continue;
      const items = []; const seen = new Set();
      for (const row of noRows ? [] : sec.querySelectorAll('[data-testid="tracklist-row"]')) { const it = spRow(row); const k = it.title + '|' + it.sub; if (it.title && !seen.has(k)) { seen.add(k); items.push(it); } }
      for (const a of sec.querySelectorAll(SP_LINK)) {
        if (a.closest('[data-testid="tracklist-row"]')) continue;
        const href = a.getAttribute('href'); if (seen.has(href)) continue;
        const name = (a.title || a.textContent || '').trim(); if (!name) continue;
        let card = a; for (let i = 0; i < 6 && card.parentElement && card !== sec && !card.querySelector('img'); i++) card = card.parentElement;
        const alone = new Set([...card.querySelectorAll(SP_LINK)].map((x) => x.getAttribute('href'))).size <= 2; // subiu demais = pegou a fileira inteira
        const img = alone ? card.querySelector('img') : null; if (!img && !alone) continue;
        seen.add(href);
        const texts = alone ? [...card.querySelectorAll('[data-encore-id="text"]')].map((e) => e.textContent.trim()).filter((t) => t && t !== name) : [];
        const pb = alone ? card.querySelector('[data-testid="play-button"]') : null;
        items.push({ title: name, sub: texts[texts.length - 1] || '', thumb: img?.src || '', round: /\/artist\//.test(href), open: href,
          play: pb ? () => { if (pb.isConnected) { pb.click(); spToQueue(); } else spPlayHref(href); } : null });
      }
      if (items.length) out.push({ title, items });
    }
    return out;
  }
  async function spSearch(q) {
    const n = ++reqN; nav.length = 0; nav.push({ title: '', loading: true }); renderPanel();
    spNav('/search/' + encodeURIComponent(q)); await new Promise((r) => setTimeout(r, 900));
    await spWait(() => location.pathname.includes('/search/') && document.querySelector('main [data-testid="tracklist-row"], main [data-testid="top-result-card"]'));
    await new Promise((r) => setTimeout(r, 400)); if (n !== reqN) return;
    nav[0] = { title: '', sections: spSections(), empty: 'Nada encontrado para “' + q + '”.' }; renderPanel();
  }
  async function spLibrary() {
    const n = ++reqN; nav.length = 0; nav.push({ title: 'Início', loading: true }); renderPanel();
    spNav('/'); await new Promise((r) => setTimeout(r, 900));
    await spWait(() => document.querySelector('main section a[href*="/album/"], main section a[href*="/playlist/"], main section a[href*="/artist/"]'));
    if (n !== reqN) return;
    const secs = spSections().slice(0, 7);
    if (spLogged()) secs.unshift({ title: 'Sua biblioteca', items: [{ title: 'Músicas Curtidas', sub: 'Playlist', thumb: '', open: '/collection/tracks' }] });
    nav[0] = { title: spLogged() ? 'Sua biblioteca' : 'Início', sections: secs, empty: 'Não consegui carregar. Tente buscar.' }; renderPanel();
  }
  async function spPage(it) {
    const n = ++reqN; const page = { title: it.title, loading: true, rows: true }; nav.push(page); renderPanel();
    spNav(it.open); await new Promise((r) => setTimeout(r, 900));
    await spWait(() => document.querySelector('main [data-testid="tracklist-row"]'));
    if (n !== reqN) return;
    // primeiro as faixas da página, em lista; depois as fileiras de cartões ("Mais de…")
    const secs = spSections(true);
    const rows = [...document.querySelectorAll('main [data-testid="tracklist-row"]')].map(spRow).filter((i) => i.title);
    const capa = document.querySelector('main [data-testid="entity-image"] img, main [data-testid="cover-art-image"], main img')?.src || '';
    rows.forEach((r) => { if (!r.thumb) r.thumb = capa; }); // faixas de álbum não têm miniatura própria
    if (rows.length) secs.unshift({ title: '', items: rows });
    page.sections = secs; page.loading = false;
    const pa = document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]');
    page.playAll = pa ? () => { if (pa.isConnected) { pa.click(); spToQueue(); } else spPlayHref(it.open); } : null;
    renderPanel();
  }
  function spQueue() {
    if (!/\/queue$/.test(location.pathname)) return V.spQueueCache || [];
    const rows = [...document.querySelectorAll('main [data-testid="tracklist-row"]')].slice(0, 14);
    return (V.spQueueCache = rows.map((row, i) => { const it = spRow(row); return { el: row, cur: i === 0, id: it.title + '|' + it.sub, title: it.title, by: it.sub, thumb: it.thumb, play: it.play }; }));
  }
  function spTick() {
    if (document.hidden || S.orig) return;
    const logged = spLogged();
    if (logged !== lastLogged) { lastLogged = logged; loginPill.style.display = logged ? 'none' : ''; bLike.style.display = logged ? '' : 'none'; }
    const md = navigator.mediaSession?.metadata; const w = spQ('now-playing-widget') || document;
    const title = (md?.title || spQ('context-item-info-title', w)?.textContent || '').trim();
    const artist = (md?.artist || spQ('context-item-info-subtitles', w)?.textContent || '').trim();
    const big = (u) => u.replace(/ab67616d0000(1e02|4851)/, 'ab67616d0000b273'); // mesma capa em 640 px
    const arts = [...(md?.artwork || []).map((a) => a.src), spQ('cover-art-image', w)?.src].filter(Boolean);
    const cands = [...arts.map(big), ...arts];
    const id = title ? title + ' — ' + artist : '';
    const key = id + '|' + (cands[0] || '');
    const state = navigator.mediaSession?.playbackState;
    const playing = !!id && (state === 'playing' || (state !== 'paused' && /paus/i.test(spQ('control-button-playpause')?.getAttribute('aria-label') || '')));
    if (playing !== S.playing) { S.playing = playing; root.classList.toggle('vt-playing', playing); H(bPlay).h = icon(playing ? 'pause' : 'play'); if (cfg.editMode) EditDirector.onPlayPause(playing); if (playing) wakePulse(); }
    S.atv = true; S.dur = spDur(); S.time = spTime();
    if (key !== S.key && id) {
      const idChanged = id !== S.id;
      S.key = key; S.id = id; S.title = title; S.artist = artist;
      titleEl.textContent = nowT.textContent = title; artistEl.textContent = nowA.textContent = artist;
      setArt(cands);
      if (idChanged) { L.lines = null; lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr'); }
      clearTimeout(V.lyrT); V.lyrT = setTimeout(loadLyrics, 900);
      qSig = '';
      if (cfg.editMode) EditDirector.onTrackChange(id, title);
    }
    if (S.hasVideo) { S.hasVideo = false; root.classList.remove('vt-hasvideo'); }
    if (!seeking) {
      const sw = (S.dur ? (S.time / S.dur) * 100 : 0).toFixed(2) + '%';
      if (sw !== lastSeekW) { lastSeekW = sw; seekFill.style.width = sw; }
    }
    const tl = S.dur ? fmt(S.time) + ' / ' + fmt(S.dur) : '';
    if (tl !== lastTimeTxt) { lastTimeTxt = tl; timeLbl.textContent = tl; }
    const vin = spQ('volume-bar')?.querySelector('input[type=range]');
    if (vin && document.activeElement !== volIn) {
      const vv = String(+vin.value * 100);
      if (vv !== lastVolV) { lastVolV = vv; volIn.value = vv; }
    }
    const muted = !!vin && +vin.value === 0;
    if (muted !== V.muted) { V.muted = muted; H(bVol).h = icon(muted ? 'mute' : 'vol'); }
    const rc = spQ('control-button-repeat')?.getAttribute('aria-checked'); const rm = rc === 'mixed' ? 'ONE' : rc === 'true' ? 'ALL' : 'NONE';
    if (rm !== V.rm) { V.rm = rm; H(bRep).h = icon(rm === 'ONE' ? 'repeat1' : 'repeat'); bRep.classList.toggle('on', rm !== 'NONE'); }
    const ls = spQ('now-playing-widget')?.querySelector('button[aria-checked]')?.getAttribute('aria-checked') === 'true' ? 'LIKE' : '';
    if (ls !== V.ls) { V.ls = ls; H(bLike).h = icon(ls === 'LIKE' ? 'heartOn' : 'heart'); bLike.classList.toggle('on', ls === 'LIKE'); }
    if (tickN % 3 === 0) renderQueue();
    // repouso na página da fila, para a lista "A seguir" ter de onde ler
    if (logged && id && !isOpen() && !S.orig && !/\/queue$/.test(location.pathname) && Date.now() - (V.spNavAt || 0) > 4000) spNav('/queue');
  }
  function spKey(e, stop) {
    switch (e.key) {
      case ' ': stop(); bPlay.click(); return true;
      case 'ArrowRight': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bNext.click() : (spSeek(Math.min(S.dur, S.time + 5)), !S.playing && setTimeout(syncLyrics, 120)); return true;
      case 'ArrowLeft': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bPrev.click() : (spSeek(Math.max(0, S.time - 5)), !S.playing && setTimeout(syncLyrics, 120)); return true;
      case 'ArrowUp': stop(); volIn.value = Math.min(100, +volIn.value + 5); volIn.oninput(); return true;
      case 'ArrowDown': stop(); volIn.value = Math.max(0, +volIn.value - 5); volIn.oninput(); return true;
    }
    return false;
  }
  if (SP) {
    const click = (id) => spQ(id)?.click();
    bPlay.onclick = () => click('control-button-playpause');
    bNext.onclick = () => click('control-button-skip-forward'); bPrev.onclick = () => click('control-button-skip-back');
    bShuf.onclick = () => { click('control-button-shuffle'); qSig = ''; };
    bRep.onclick = () => click('control-button-repeat');
    bLike.onclick = () => spQ('now-playing-widget')?.querySelector('button[aria-checked]')?.click();
    bVol.onclick = () => click('volume-bar-toggle-mute-button');
    volIn.oninput = () => { const i = spQ('volume-bar')?.querySelector('input[type=range]'); if (i) spSetInput(i, +volIn.value / 100); };
    loginPill.lastChild.textContent = 'Entrar no Spotify';
    loginPill.onclick = () => { const b = spQ('login-button'); if (b) b.click(); else location.href = 'https://accounts.spotify.com/login'; };
    srcBtn.style.background = 'radial-gradient(circle at 30% 25%, #6dffa6, #1ed760 60%, #12a347)'; srcBtn.style.boxShadow = '0 .15em .5em rgba(30,215,96,.45), inset 0 0 0 .5px rgba(255,255,255,.4)';
    srcBtn.title = 'Abrir o Spotify original';
  }

  if (!qList.children.length) queue.style.opacity = 0; // fila vazia não mostra o painel
  applyCfg();
  V.state = S; V.nav = nav; V.L = L; V.cfg = cfg; V.sources = SOURCES; V.EQ = EQ; V.edit = EditDirector; V.nlp = EditNLP;
})();
