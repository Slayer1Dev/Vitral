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

  function lensMap(w, h, r, bezel) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); const img = ctx.createImageData(w, h); const d = img.data;
    const hw = w / 2, hh = h / 2; r = Math.min(r, hw, hh); const b = Math.max(2, Math.min(bezel, hw, hh, r > 6 ? r : bezel));
    for (let y = 0, i = 0; y < h; y++) {
      const py = y + 0.5 - hh, ay = Math.abs(py) - (hh - r), sy = py < 0 ? -1 : 1;
      for (let x = 0; x < w; x++, i += 4) {
        const px = x + 0.5 - hw, ax = Math.abs(px) - (hw - r), sx = px < 0 ? -1 : 1;
        let dist, nx = 0, ny = 0;
        if (ax > 0 && ay > 0) { const l = Math.hypot(ax, ay) || 1; dist = l - r; nx = (ax / l) * sx; ny = (ay / l) * sy; }
        else if (ax > ay) { dist = ax - r; nx = sx; }
        else { dist = ay - r; ny = sy; }
        let m = 0; const depth = -dist;
        if (depth < b) { const t = 1 - Math.max(depth, 0) / b; m = t * t; }
        d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  const glassList = [], GT = { blur: 1, sat: 1, bright: 1 };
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
    let lw = 0, lh = 0, timer = 0;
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
    const paint = () => { node.style.backdropFilter = `url(#${id}) blur(${(blur * GT.blur).toFixed(1)}px) saturate(${(sat * GT.sat).toFixed(2)}) brightness(${(bright * GT.bright).toFixed(2)})`; };
    glassList.push(() => { if (lw) paint(); });
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(build, 60); }).observe(node);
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
  window.addEventListener('resize', () => setTimeout(clockClip, 60));
  document.fonts?.ready?.then(() => setTimeout(clockClip, 60));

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
  const seek = el('div', 'vt-seek'); const seekBar = el('i'); const seekFill = el('u'); seekBar.append(seekFill); seek.append(seekBar);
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
  const api = (path, body) => ytApp().networkManager.fetch(path, body);
  const go = (endpoint) => { try { ytApp().handleNavigateAction({ navigateAction: { endpoint } }); } catch (e) { toast('Não consegui tocar isso.'); console.error('[vitral]', e); } };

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
      const list = urls.filter(Boolean); let i = 0;
      const tryNext = () => {
        if (i >= list.length) return res(null);
        const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
        im.onload = () => (im.naturalWidth > 130 ? res(im) : (i++, tryNext()));
        im.onerror = () => { i++; tryNext(); };
        im.src = list[i];
      };
      tryNext();
    });
  }

  function accentFrom(im) {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 28;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 28, 28);
      const d = x.getImageData(0, 0, 28, 28).data; const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
      let total = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2, dl = mx - mn;
        if (dl < 0.08) continue;
        const s = dl / (1 - Math.abs(2 * l - 1) || 1); let hue = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; hue = (hue * 60 + 360) % 360;
        const w = s * s * Math.max(0, 1 - Math.abs(l - 0.52) * 1.6); const bin = bins[Math.floor(hue / 30) % 12];
        bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w; total += w;
      }
      const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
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
    artA.style.backgroundImage = artB.style.backgroundImage = `url("${im.src}")`;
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
  let beat = 0, avg = 0.3;
  function pulse() {
    requestAnimationFrame(pulse);
    if (S.orig || document.hidden) return;
    let target = 0;
    if (analyser && S.playing) {
      analyser.getByteFrequencyData(freq);
      let b = 0; for (let i = 1; i < 7; i++) b += freq[i]; b /= 6 * 255;
      avg += (b - avg) * 0.02; target = Math.max(0, Math.min(1, (b - avg * 0.85) * 3.2));
    }
    beat += (target - beat) * (target > beat ? 0.5 : 0.12);
    // efeito da luz da borda: pulso (grave), fixa, respirar; órbita e arco-íris somam um anel giratório; espectro desenha barras
    const fx = cfg.glow ? cfg.glowFx : 'off';
    const b = fx === 'fixa' || fx === 'espectro' ? 0.3 : fx === 'respirar' ? 0.5 + 0.5 * Math.sin(performance.now() / 900) : beat;
    glow.style.setProperty('--beat', b.toFixed(3));
    if (S.lyrOn && L.lines) lyrics.style.setProperty('--beat', beat.toFixed(3));
    if (fx === 'espectro') drawSpec();
    if (++ambiN % 6 === 0) ambiSample(); // ~10 vezes por segundo
  }
  requestAnimationFrame(pulse);

  // ================================================================ MODO EDIT
  // Só reage à LETRA, na hora em que a palavra é cantada (mesmo relógio da letra na tela):
  //  1. palavra de direção (left, right, up, top, down...) sai da linha e aparece sozinha, grande, do lado que ela diz;
  //  2. marca (Nike, Ferrari, Gucci...) mostra a logo; se não houver logo, um desenho do tipo (tênis, carro, joia);
  //  3. alguns objetos concretos (tênis, carro, dinheiro, diamante, fogo, coração) mostram o desenho.
  // Nada aparece "sozinho" pelo som: sem palavra, sem efeito.
  const EDIT_ICONS = {
    sneaker: '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 30V14c0-2 1.4-3.4 3.2-3 1.6 3.6 4.6 5.6 8.4 5.6 2.4 0 4.2-1 5.4-3.4L24 9c1-1.800 3.200-2.200 4.800-1L42 18.400l12.600 3.400C58.400 22.900 61 25.600 61 29v1"/><path d="M3 30h59v2.500c0 1.900-1.500 3.500-3.500 3.500h-52C4.600 36 3 34.400 3 32.500V30z" fill="currentColor" fill-opacity=".9"/><path d="M27 13.500l-3.600 3.600M31.500 16.600L28 20.200M36 19.800l-3.600 3.600"/><path d="M10 25c7 1.600 17 .800 25-3.400"/></svg>',
    car: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 24c0-3.400 2-5.600 5.400-6.200L16 16.500l7.600-7.300c1.300-1.300 3-2 4.800-2h10.200c2.200 0 4.300 1 5.700 2.700L49 16l7.300 1.300C59.600 18 61 20.200 61 23v3.500c0 .800-.700 1.500-1.500 1.500H54M3 24v2.500c0 .800.700 1.500 1.500 1.500H10M24 28h16"/><path d="M22 16h22M33 8v8"/><circle cx="17" cy="28" r="5.200" fill="currentColor" fill-opacity=".25"/><circle cx="47" cy="28" r="5.200" fill="currentColor" fill-opacity=".25"/></svg>',
    diamond: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7h24l9 12-21 23L3 19l9-12z" fill="currentColor" fill-opacity=".14"/><path d="M3 19h42M12 7l5 12 7 23 7-23 5-12M17 19l7-12 7 12"/></svg>',
    cash: '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="58" height="30" rx="4" fill="currentColor" fill-opacity=".14"/><circle cx="32" cy="20" r="8"/><path d="M32 15.500v9M34.600 17.300c-.600-.900-1.500-1.300-2.600-1.300-1.500 0-2.600.800-2.600 2s1 1.700 2.600 2c1.600.300 2.600.800 2.600 2s-1.100 2-2.600 2c-1.100 0-2-.400-2.600-1.300M11 12v16M53 12v16"/></svg>',
    flame: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M25 4c1 7-9 11-9 22a12 12 0 0 0 24 2c0-7-4-10-5-15-2 2-3 4-3 6-3-4-3-10-7-15z" fill="currentColor" fill-opacity=".18"/><path d="M24 44c-4 0-6.500-2.800-6.500-6.200 0-4 4-5.300 5-9.800 3.500 2.500 7 5.500 7 10 0 3.400-2.300 6-5.500 6z" fill="currentColor" fill-opacity=".5"/></svg>',
    heart: '<svg viewBox="0 0 48 48" fill="currentColor" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M24 41S6 29.500 6 17.500a10 10 0 0 1 18-6 10 10 0 0 1 18 6C42 29.500 24 41 24 41z"/></svg>',
  };

  // marca → [nome do arquivo da logo em cdn.simpleicons.org (ou null), desenho reserva]
  const EDIT_BRANDS = {
    nike: ['nike', 'sneaker'], nikes: ['nike', 'sneaker'], 'air force': ['nike', 'sneaker'], 'air max': ['nike', 'sneaker'], dunk: ['nike', 'sneaker'], dunks: ['nike', 'sneaker'],
    jordan: ['jordan', 'sneaker'], jordans: ['jordan', 'sneaker'], adidas: ['adidas', 'sneaker'], yeezy: ['adidas', 'sneaker'], yeezys: ['adidas', 'sneaker'],
    puma: ['puma', 'sneaker'], reebok: ['reebok', 'sneaker'], 'new balance': ['newbalance', 'sneaker'], vans: [null, 'sneaker'], converse: [null, 'sneaker'], fila: ['fila', 'sneaker'], mizuno: [null, 'sneaker'],
    ferrari: ['ferrari', 'car'], lamborghini: ['lamborghini', 'car'], lambo: ['lamborghini', 'car'], porsche: ['porsche', 'car'], bmw: ['bmw', 'car'], beamer: ['bmw', 'car'], bimmer: ['bmw', 'car'],
    mercedes: ['mercedes', 'car'], benz: ['mercedes', 'car'], audi: ['audi', 'car'], tesla: ['tesla', 'car'], bentley: ['bentley', 'car'], 'rolls royce': ['rollsroyce', 'car'], rolls: ['rollsroyce', 'car'],
    maserati: ['maserati', 'car'], bugatti: ['bugatti', 'car'], mclaren: ['mclaren', 'car'], maybach: [null, 'car'], toyota: ['toyota', 'car'], honda: ['honda', 'car'], ford: ['ford', 'car'],
    chevrolet: ['chevrolet', 'car'], chevy: ['chevrolet', 'car'], jeep: ['jeep', 'car'], cadillac: ['cadillac', 'car'], porsches: ['porsche', 'car'],
    gucci: [null, 'diamond'], prada: [null, 'diamond'], chanel: ['chanel', 'diamond'], dior: [null, 'diamond'], versace: [null, 'diamond'], fendi: [null, 'diamond'], balenciaga: [null, 'diamond'],
    'louis vuitton': [null, 'diamond'], louis: [null, 'diamond'], rolex: [null, 'diamond'], rollie: [null, 'diamond'], cartier: [null, 'diamond'], hermes: [null, 'diamond'], burberry: [null, 'diamond'],
    iphone: ['apple', null], instagram: ['instagram', null], insta: ['instagram', null], tiktok: ['tiktok', null], youtube: ['youtube', null], spotify: ['spotify', null], netflix: ['netflix', null],
    snapchat: ['snapchat', null], twitter: ['x', null], facebook: ['facebook', null], whatsapp: ['whatsapp', null], zap: ['whatsapp', null], playstation: ['playstation', null], uber: ['uber', null],
    google: ['google', null], bitcoin: ['bitcoin', 'cash'], 'coca cola': ['cocacola', null], pepsi: ['pepsi', null], mcdonalds: ['mcdonalds', null], starbucks: ['starbucks', null], 'red bull': ['redbull', null],
    visa: ['visa', 'cash'], mastercard: ['mastercard', 'cash'],
  };
  const EDIT_OBJECTS = {
    sneaker: /^(tenis|sneaker|sneakers|kicks|shoes|shoe|pisante)$/, car: /^(carro|carros|car|cars|whip|nave|coupe)$/,
    diamond: /^(diamond|diamonds|diamante|diamantes|joia|joias|jewels|jewelry)$/, cash: /^(money|cash|dinheiro|grana|racks|bands|dollar|dollars|dolar|dolares|bag|bread|guap)$/,
    flame: /^(fire|fogo|flames|chamas|flame)$/, heart: /^(heart|coracao|love|amor)$/,
  };
  const EditNLP = {
    clean(w) { return (w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]/gu, ''); },
    // marca ou objeto da palavra i: { slug, icon, span } (span = quantas palavras a marca ocupa)
    thingAt(words, i) {
      const a = this.clean(words[i]), two = a + ' ' + this.clean(words[i + 1]);
      if (EDIT_BRANDS[two]) return { slug: EDIT_BRANDS[two][0], icon: EDIT_BRANDS[two][1], span: 2, brand: true };
      if (EDIT_BRANDS[a]) return { slug: EDIT_BRANDS[a][0], icon: EDIT_BRANDS[a][1], span: 1, brand: true };
      for (const k in EDIT_OBJECTS) if (EDIT_OBJECTS[k].test(a)) return { slug: null, icon: k, span: 1, brand: false };
      return null;
    },
  };
  const editLogo = (slug) => 'https://cdn.simpleicons.org/' + slug + '/white';

  const EditDirector = {
    line: undefined, cues: [], cursor: 0, lastT: 0, lastThing: 0, side: 0, pre: new Set(), scanned: null,

    clear() { this.line = undefined; this.cues = []; this.cursor = 0; editLayer.replaceChildren(); },
    init() { this.clear(); this.scanned = null; },
    onPlayPause(playing) { editLayer.classList.toggle('vt-edit-paused', !playing); },
    onSeek() { this.clear(); },
    onTrackChange() { this.init(); },
    onPulse() {},

    // baixa antes as logos que a música vai usar, para aparecerem na hora da palavra
    preload() {
      if (this.scanned === L.lines) return; this.scanned = L.lines;
      for (const ln of L.lines || []) {
        const words = ln.s.split(/\s+/).filter(Boolean);
        for (let i = 0; i < words.length; i++) { const th = EditNLP.thingAt(words, i); if (th?.slug && !this.pre.has(th.slug)) { this.pre.add(th.slug); const im = new Image(); im.crossOrigin = 'anonymous'; im.src = editLogo(th.slug); } }
      }
    },

    syncLine(ln, idx, t) {
      if (!S.playing || document.hidden) return;
      this.preload();
      if (this.line !== ln || t < this.lastT - 0.3 || t - this.lastT > 1) {
        this.line = ln; this.cues = []; this.cursor = 0;
        const tm = ln && lineTiming(idx);
        if (tm) {
          for (let i = 0; i < tm.words.length; i++) {
            const time = ln.t + i * tm.step;
            const th = EditNLP.thingAt(tm.words, i);
            if (th) { this.cues.push({ time, thing: th }); i += th.span - 1; }
          }
        }
      }
      this.lastT = t;
      while (this.cursor < this.cues.length && this.cues[this.cursor].time <= t) {
        const cue = this.cues[this.cursor++];
        if (t - cue.time > 0.5) continue; // já passou (entrou no meio da linha)
        this.spawnThing(cue.thing);
      }
    },

    spawnThing(th) {
      const now = performance.now();
      if (now - this.lastThing < (th.brand ? 600 : 2500)) return;
      if (!th.slug && !th.icon) return;
      this.lastThing = now;
      // vai para uma fileira embaixo da linha da letra que está na tela e sai junto com ela
      const lineBox = [...lyrCol.children].reverse().find((n) => !n.classList.contains('out')); if (!lineBox) return;
      let row = lineBox.querySelector('.vt-edit-row'); if (!row) { row = el('div', 'vt-edit-row'); lineBox.append(row); }
      if (row.children.length >= 4) return;
      const box = el('span', 'vt-edit-pop');
      box.style.setProperty('--tilt', (Math.random() * 14 - 7).toFixed(1) + 'deg');
      const fallback = () => { box.classList.remove('logo'); box.style.removeProperty('--logo'); if (th.icon) H(box).h = EDIT_ICONS[th.icon]; else box.remove(); };
      if (th.slug) {
        // a logo vira máscara: a cor é a dos efeitos (cor da capa)
        box.classList.add('logo'); box.style.setProperty('--logo', 'url("' + editLogo(th.slug) + '")');
        const probe = new Image(); probe.crossOrigin = 'anonymous'; probe.onerror = fallback; probe.src = editLogo(th.slug);
      } else fallback();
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
  }

  // ---------------------------------------------------------------- letra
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
  async function loadLyrics() {
    const { id, key } = S;
    L.forKey = key; L.lines = null; L.idx = -1; L.intro = 0; L.source = '';
    const saved = store.get('letra-offset:' + id, 0);
    L.offset = Number.isFinite(saved) ? saved : 0;
    lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr');
    if (!id || mp()?.classList.contains('ad-showing')) return;
    const { title, artist } = cleanMeta();
    // Deslocamentos já medidos à mão (clipe em relação à letra do álbum), em segundos.
    const MEDIDOS = { '1tkUP3W4kWg': { record: 15660798, offset: 2.1 } }; // Selling Caine (letra do lrclib nº 15660798)
    let lines = [], source = 'YouTube Music', intro = 0, approx = false;
    const present = () => S.key === key && L.forKey === key;
    const player = mp()?.getPlayerResponse?.();
    const album = player?.videoDetails?.videoId === id && player.videoDetails.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';
    if (!album && player?.videoDetails?.videoId === id) {
      const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const track = tracks.find((c) => !c.kind && c.baseUrl && !c.vssId?.startsWith('a.'));
      if (track) {
        try {
          const url = new URL(track.baseUrl);
          url.searchParams.set('fmt', 'json3');
          const response = await fetch(url);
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
          try { const r = await fetch('https://lrclib.net/api/' + u); return r.ok ? await r.json() : []; } catch { return []; }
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
    root.classList.add('vt-has-lyr'); syncLyrics();
  }
  // Letra em estilo "edit": só a linha atual, grande, com as palavras entrando uma a uma
  // (zoom com desfoque, deslize, batida), e uma palavra de destaque em itálico na cor da capa.
  // tempo de cada palavra da linha: usado pela letra na tela e pelo modo edit, para os dois baterem
  function lineTiming(idx) {
    const ln = L.lines?.[idx]; if (!ln) return null;
    const words = ln.s.split(/\s+/).filter(Boolean); if (!words.length) return null;
    const nextT = L.lines[idx + 1]?.t ?? ln.t + 4;
    const dur = Math.max(0.6, Math.min(6, nextT - ln.t));
    return { ln, words, step: Math.min(0.3, (dur * 0.7) / words.length) };
  }
  function showLine(idx, time) {
    for (const old of [...lyrCol.children]) { if (old.classList.contains('out')) continue; old.classList.add('out'); setTimeout(() => old.remove(), 420); }
    const tm = lineTiming(idx); if (!tm) return;
    const { ln, words, step } = tm;
    const elapsed = Math.max(0, time - ln.t);
    // destaque: a palavra mais longa (5+ letras); empate fica com a última
    let emph = -1, best = 4;
    words.forEach((w, i) => { const n = w.replace(/[^\p{L}]/gu, '').length; if (n >= best && words.length > 1) { best = n; emph = i; } });
    const len = ln.s.length;
    const box = el('div', 'vt-lyr-line v' + (idx % 4));
    box.style.fontSize = 'calc(' + (len < 12 ? '6em' : len < 22 ? '4.8em' : len < 40 ? '3.8em' : len < 64 ? '3em' : '2.4em') + ' * var(--lyr-k, 1))';
    box.style.setProperty('--rot', (((idx * 37) % 5) - 2) * 0.7 + 'deg');
    words.forEach((w, i) => {
      const s = el('span', 'vt-w' + (i === emph ? ' em' : ''), w);
      s.style.animationDelay = Math.max(0, i * step - elapsed).toFixed(2) + 's';
      box.append(s, ' ');
    });
    lyrCol.append(box);
  }
  function syncLyrics() {
    if (L.forKey !== S.key) return;
    const time = SP ? spTime() : mp()?.getCurrentTime();
    if (!Number.isFinite(time)) return;
    const t = time - L.intro - L.offset;
    if (L.lines) {
      let idx = -1;
      for (let i = 0; i < L.lines.length; i++) { if (L.lines[i].t <= t) idx = i; else break; }
      if (idx >= 0 && t >= L.lines[idx].end) idx = -1;
      if (idx !== L.idx) {
        L.idx = idx;
        if (S.lyrOn) showLine(idx, t);
      }
      if (cfg.editMode) EditDirector.syncLine(L.lines[idx], idx, t);
    }
  }
  setInterval(syncLyrics, 80);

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
    qList.replaceChildren(...items.map((it) => {
      const row = el('div', 'vt-qitem' + (it.cur ? ' cur' : ''));
      const im = el('img'); im.loading = 'lazy'; if (it.thumb) im.src = it.thumb;
      const tx = el('div'); tx.append(el('b', '', it.title), el('span', '', it.by));
      row.append(im, tx);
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
  let tickN = 0;
  function tick() {
    tickN++;
    if (SP) return spTick();
    const p = mp();
    loginPill.style.display = loggedIn() ? 'none' : '';
    bLike.style.display = loggedIn() ? '' : 'none';
    if (!p) return;
    const vd = p.getVideoData() || {}; const st = p.getPlayerState(); const md = navigator.mediaSession?.metadata;
    const id = vd.video_id || '';
    const ad = p.classList.contains('ad-showing');
    const title = ad ? 'Anúncio' : md?.title || vd.title || ''; const artist = ad ? 'YouTube' : md?.artist || vd.author || '';
    const cands = artCandidates(md, id); const key = id + '|' + title + '|' + (cands[0] || '');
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
      H(bPlay).h = icon(playing ? 'pause' : 'play');
      if (cfg.editMode) EditDirector.onPlayPause(playing);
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
    seekFill.style.width = (S.dur ? (S.time / S.dur) * 100 : 0) + '%';
    timeLbl.textContent = S.dur ? fmt(S.time) + ' / ' + fmt(S.dur) : '';

    // volume, repetir, gostei
    if (document.activeElement !== volIn) volIn.value = p.isMuted() ? 0 : p.getVolume();
    const muted = p.isMuted() || p.getVolume() === 0;
    if (muted !== V.muted) { V.muted = muted; H(bVol).h = icon(muted ? 'mute' : 'vol'); }
    const rm = bar()?.getAttribute('repeat-mode') || 'NONE';
    if (rm !== V.rm) { V.rm = rm; H(bRep).h = icon(rm === 'ONE' ? 'repeat1' : 'repeat'); bRep.classList.toggle('on', rm !== 'NONE'); }
    const ls = $('ytmusic-player-bar ytmusic-like-button-renderer')?.getAttribute('like-status') || '';
    if (ls !== V.ls) { V.ls = ls; H(bLike).h = icon(ls === 'LIKE' ? 'heartOn' : 'heart'); bLike.classList.toggle('on', ls === 'LIKE'); }

    if (tickN % 3 === 0) renderQueue();
    // "Ainda está ouvindo?" — confirma sozinho, senão a música para escondida atrás da pele
    if (tickN % 10 === 0) { const yt = $('ytmusic-you-there-renderer'); if (yt && yt.offsetParent) $('button', yt)?.click(); }
  }
  setInterval(() => { try { tick(); } catch (e) { if (V.err !== String(e)) console.error('[vitral] tick', e); V.err = String(e.stack || e); } }, 400);

  function tickClock() {
    const d = new Date();
    const hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    if (timeTxt.textContent !== hm) timeTxt.textContent = hm;
    clockClip();
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace('.', '');
    dateEl.textContent = cap(d.toLocaleDateString('pt-BR', { weekday: 'short' })) + ' ' + d.getDate() + ' ' + cap(d.toLocaleDateString('pt-BR', { month: 'short' }));
  }
  tickClock(); setInterval(tickClock, 5000);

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
  const setLyr = (on) => { S.lyrOn = on; store.set('letra', on); root.classList.toggle('vt-lyr-on', on); bLyr.classList.toggle('on', on); lyrPill.classList.toggle('on', on); L.idx = -2; if (on && !L.lines) toast(S.id ? 'Sem letra sincronizada para esta faixa' : 'Letra ligada'); };
  bLyr.onclick = lyrPill.onclick = () => setLyr(!S.lyrOn);
  bLyr.classList.toggle('on', S.lyrOn);

  let seeking = false;
  const seekTo = (e) => { const r = seekBar.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); seekFill.style.width = f * 100 + '%'; if (S.dur) (SP ? spSeek(f * S.dur) : mp()?.seekTo(f * S.dur, true)); if (cfg.editMode) EditDirector.onSeek(); };
  seek.addEventListener('pointerdown', (e) => { seeking = true; seek.setPointerCapture(e.pointerId); seekTo(e); });
  seek.addEventListener('pointermove', (e) => { if (seeking) seekTo(e); });
  seek.addEventListener('pointerup', () => { seeking = false; });

  // inclinação 3D do cartão
  stage.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.classList.add('vt-tilting');
    card.style.transform = `rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 14).toFixed(2)}deg) translateZ(10px)`;
    art.style.setProperty('--gx', (x + 0.5) * 100 + '%'); art.style.setProperty('--gy', (y + 0.5) * 100 + '%');
  });
  stage.addEventListener('pointerleave', () => { card.classList.remove('vt-tilting'); card.style.transform = ''; });

  // modo original (para conta, configurações e o que a pele não cobre)
  const setOrig = (on) => { S.orig = on; root.classList.toggle('vt-orig', on); };
  srcBtn.onclick = () => setOrig(true);
  backPill.onclick = () => setOrig(false);

  host.onFullscreen?.((fs) => { root.classList.toggle('vt-fs', fs); H(bFull).h = icon(fs ? 'unfull' : 'full'); });
  host.isFullscreen?.().then((fs) => { root.classList.toggle('vt-fs', fs); H(bFull).h = icon(fs ? 'unfull' : 'full'); });

  let idleT = 0;
  root.addEventListener('mousemove', (e) => {
    root.classList.remove('vt-idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (!root.classList.contains('vt-searching')) root.classList.add('vt-idle'); }, 3500);
    root.classList.toggle('vt-topnear', e.clientY < 90 && e.clientX < 260);
  });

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
    if (e.key === 'Escape' && root.classList.contains('vt-cfg-open')) { stop(); root.classList.remove('vt-cfg-open'); return; }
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
      case 'ArrowRight': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bNext.click() : p?.seekTo(Math.min(S.dur, S.time + 5), true); break;
      case 'ArrowLeft': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bPrev.click() : p?.seekTo(Math.max(0, S.time - 5), true); break;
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
  function applyAccent() {
    // automática: segue o vídeo quando há vídeo (ambilight); senão, a capa
    let col = V.ambiOn && V.vidAc ? { ac: V.vidAc.ac.map(Math.round), acl: V.vidAc.acl.map(Math.round) } : V.autoAc;
    if (cfg.colorMode === 'fixa') { const ac = hexRgb(cfg.color); col = { ac, acl: ac.map((v) => Math.round(v + (255 - v) * 0.45)) }; }
    if (!col) return;
    root.style.setProperty('--ac', col.ac.join(',')); root.style.setProperty('--acl', col.acl.join(','));
  }

  // anel giratório e espectro (efeitos extras da luz da borda)
  const ring = el('div', 'vt-ring'); ring.append(el('i'));
  const spec = el('canvas', 'vt-spec'); const sctx = spec.getContext('2d');
  glow.after(ring, spec);

  // ambilight: com vídeo ao fundo e cor automática, a luz da borda copia as cores de cada canto do vídeo
  // (miniatura do quadro atual, esticada, desfocada e recortada só nas bordas) e a cor de destaque acompanha.
  const ambi = el('canvas', 'vt-ambi'); ambi.width = 48; ambi.height = 27; const ambiCtx = ambi.getContext('2d'); glow.before(ambi);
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
  function drawSpec() {
    const w = spec.clientWidth, h = spec.clientHeight; if (!w || !h) return;
    if (spec.width !== w || spec.height !== h) { spec.width = w; spec.height = h; }
    sctx.clearRect(0, 0, w, h); if (!analyser || !freq) return;
    const n = 64, bw = w / (n * 2), k = Math.min(2.2, cfg.glowAmount);
    const ac = root.style.getPropertyValue('--ac') || '255,96,170';
    const g = sctx.createLinearGradient(0, h, 0, 0); g.addColorStop(0, `rgba(${ac},.95)`); g.addColorStop(1, `rgba(${ac},0)`); sctx.fillStyle = g;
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
    if (lyrics.dataset.estilo !== cfg.lyricStyle) { lyrics.dataset.estilo = cfg.lyricStyle; L.idx = -2; }
    setEditMode(!!cfg.editMode);
    root.classList.toggle('vt-autohide', !!cfg.autoHide);
    applyAccent(); applyEq();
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
  const tgLyr = el('button', 'vt-tg'); const syncLyr = () => tgLyr.classList.toggle('on', S.lyrOn); tgLyr.onclick = () => { setLyr(!S.lyrOn); syncLyr(); }; syncLyr();
  bLyr.addEventListener('click', () => setTimeout(syncLyr)); lyrPill.addEventListener('click', () => setTimeout(syncLyr));
  line(s, 'Mostrar a letra', tgLyr, 'Ajuste fino do tempo: teclas [ e ]');
  line(s, 'Estilo', chips('lyricStyle', [['edit', 'Edit'], ['impacto', 'Impacto'], ['cinema', 'Cinema'], ['neon', 'Neon'], ['karaoke', 'Karaokê'], ['limpo', 'Limpo'], ['maquina', 'Máquina']]), null, true);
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
    const logged = spLogged();
    loginPill.style.display = logged ? 'none' : ''; bLike.style.display = logged ? '' : 'none';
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
    if (playing !== S.playing) { S.playing = playing; H(bPlay).h = icon(playing ? 'pause' : 'play'); if (cfg.editMode) EditDirector.onPlayPause(playing); }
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
    seekFill.style.width = (S.dur ? (S.time / S.dur) * 100 : 0) + '%';
    timeLbl.textContent = S.dur ? fmt(S.time) + ' / ' + fmt(S.dur) : '';
    const vin = spQ('volume-bar')?.querySelector('input[type=range]');
    if (vin && document.activeElement !== volIn) volIn.value = +vin.value * 100;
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
      case 'ArrowRight': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bNext.click() : spSeek(Math.min(S.dur, S.time + 5)); return true;
      case 'ArrowLeft': stop(); if (cfg.editMode) EditDirector.onSeek(); e.shiftKey ? bPrev.click() : spSeek(Math.max(0, S.time - 5)); return true;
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
