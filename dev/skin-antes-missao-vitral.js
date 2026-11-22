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

  // Os clipes podem não oferecer o menu de créditos. A contraparte é a faixa oficial.
  const albumTracks = { 'g1-46Nu3HxQ': 'QVG6VY-PFGk', '_VRyoaNF9sk': 'e9LjL3XYoms' };
  const creditCache = new Map();
  const back = glass(el('section', 'vt-card vt-credits'), { blur: 4, scale: 120, bezel: 26, sat: 1.9, bright: 1.1 }); // mesmo vidro da frente
  const flip = el('div', 'vt-flip');
  let leaveTimer;
  if (!SP) {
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
    const list = el('dl');
    for (const [label, value] of fields) if (value && label !== 'Título') list.append(el('dt', '', label), el('dd', '', value));
    back.replaceChildren(el('h2', '', fields.get('Título')), list);
  }
  async function setFlipped(open) {
    clearTimeout(leaveTimer);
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
      const result = readCredits(id, fields).catch(() => { creditCache.delete(id); return fields; });
      creditCache.set(id, result);
    }
    const info = await creditCache.get(id);
    if (id === S.id && flip.classList.contains('vt-turned')) renderCredits(info);
  }
  async function readCredits(id, fields) {
    const player = mp()?.getPlayerResponse?.();
    const micro = player?.microformat?.playerMicroformatRenderer || player?.microformat?.microformatDataRenderer;
    const description = player?.videoDetails?.shortDescription || (typeof micro?.description === 'string' ? micro.description : txt(micro?.description));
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
    await Promise.all(requests);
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
    if (MEDIDOS[S.id]?.song && !SP) {
      if (cfg.editMode && analyser && S.playing) {
        let energy = 0;
        for (const band of freq) energy += band;
        lyrics.style.setProperty('--signal', Math.min(1, beat * .6 + energy / (255 * freq.length) * .9).toFixed(3));
      }
      syncLyrics();
    }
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
      if (/^(million|millions|milli|milly|milhao|milhoes)$/.test(a)) return { fx: 'rain', span: 1 }; // chuva de dinheiro
      if (MEDIDOS[S.id]?.song) {
        if (songBrands[a] === null || songBrands[two] === null) return null;
        if (/^tees?$/.test(a) && this.clean(words[i - 1]) === 'iced') return { icon: 'cup', span: 1, brand: false }; // "iced tee" é chá, não camisa
        const phrase = songBrands[two];
        if (Array.isArray(phrase)) return { slug: phrase[0], icon: phrase[1], span: 2, brand: true };
        const brand = songBrands[a];
        if (Array.isArray(brand)) return { slug: brand[0], icon: brand[1], span: 1, brand: true };
        if (a === 'checks' && words.some(w => /^(sneakers|nikes)$/.test(this.clean(w)))) {
          return { slug: 'nike', icon: 'sneaker', span: 1, brand: true };
        }
        if (a === 'love' || a === 'amor' || a === 'bag' && this.clean(words[i+1]) === 'it') return null;
        for (const [icon, pattern] of Object.entries(songObjects))
          if (pattern.test(a)) return { icon, span: 1, brand: false };
      }
      if (EDIT_BRANDS[two]) return { slug: EDIT_BRANDS[two][0], icon: EDIT_BRANDS[two][1], span: 2, brand: true };
      if (Array.isArray(EDIT_BRANDS[a])) return { slug: EDIT_BRANDS[a][0], icon: EDIT_BRANDS[a][1], span: 1, brand: true };
      for (const k in EDIT_OBJECTS) if (EDIT_OBJECTS[k].test(a)) return { slug: null, icon: k, span: 1, brand: false };
      return null;
    },
  };
  const editLogo = (slug) => 'https://cdn.simpleicons.org/' + slug + '/white';
  // Objetos 3D de verdade (renderizados, com luz e volume): Microsoft Fluent Emoji 3D, licença MIT.
  // Nome terminado em * = emoji com tom de pele (fica na pasta Default).
  const FLUENT = {
    cash: 'Money bag', diamond: 'Gem stone', flame: 'Fire', heart: 'Red heart', sneaker: 'Running shoe', car: 'Racing car',
    helicopter: 'Helicopter', plane: 'Airplane', chain: 'Chains', watch: 'Watch', shirt: 'T-shirt|white', tank: 'T-shirt|white', gun: 'Water pistol|metal', kiss: 'Kiss mark', rose: 'Wilted flower', hoodie: 'Coat',
    ticket: 'Ticket', box: 'Wrapped gift', vegetable: 'Broccoli', door: 'Door', cup: 'Cup with straw', can: 'Cup with straw',
    camera: 'Camera with flash', fish: 'Fish', cross: 'Latin cross', motorbike: 'Motorcycle', church: 'Church', drop: 'Droplet',
    check: 'Dollar banknote', bill: 'Dollar banknote', light: 'Light bulb', fuel: 'Fuel pump', devil: 'Smiling face with horns', web: 'Spider web',
    globe: 'Globe showing americas', phone: 'Mobile phone', city: 'Cityscape', rock: 'Rock', judge: 'Balance scale', smoke: 'Dashing away',
    porch: 'House', buggy: 'Pickup truck', rim: 'Wheel', napkin: 'Roll of paper', verified: 'Check mark button', string: 'Violin',
    hand: 'Raised hand*', crown: 'Crown', ice: 'Ice', rocket: 'Rocket', skull: 'Skull', pill: 'Pill', moon: 'Crescent moon',
    star: 'Glowing star', bomb: 'Bomb', lightning: 'High voltage', key: 'Key', wings: 'Money with wings',
  };
  const WORD_FX = { hype: 'fogo', hyped: 'fogo', lit: 'fogo', smoke: 'fumaca', smokin: 'fumaca', smokey: 'fumaca', face: 'flash' };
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
  for (const k of ['rolex', 'rollie', 'cartier']) EDIT_BRANDS[k] = [null, 'watch'];

  const EditDirector = {
    line: undefined, cues: [], cursor: 0, lastT: 0, lastThing: 0, side: 0, pre: new Set(), scanned: null,

    clear() { this.line = undefined; this.cues = []; this.cursor = 0; editLayer.replaceChildren(); lyrics.querySelectorAll('.vt-edit-rain').forEach((n) => n.remove()); },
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
        for (let i = 0; i < words.length; i++) { const th = EditNLP.thingAt(words, i); const u = th && (th.slug ? editLogo(th.slug) : fluentUrl(th.icon)); if (u && !this.pre.has(u)) { this.pre.add(u); const im = new Image(); im.crossOrigin = 'anonymous'; im.src = u; } }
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
            const time = tm.at(i);
            const th = EditNLP.thingAt(tm.words, i);
            const key = th && (th.fx || th.slug || th.icon);
            if (th && !this.cues.some((q) => q.key === key)) this.cues.push({ time, thing: th, key });
            if (th) i += th.span - 1;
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

    spawnRain() {
      const now = performance.now(); if (now - (this.lastRain || 0) < 6000) return; this.lastRain = now;
      const box = el('div', 'vt-edit-rain'), u = fluentUrl('bill');
      for (let i = 0; i < 28; i++) {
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
      if (!MEDIDOS[S.id]?.song && now - this.lastThing < (th.brand ? 600 : 2500)) return;
      if (!th.slug && !th.icon) return;
      this.lastThing = now;
      // vai para uma fileira embaixo da linha da letra que está na tela e sai junto com ela
      const lineBox = [...lyrCol.children].reverse().find((n) => !n.classList.contains('out')); if (!lineBox) return;
      let row = lineBox.querySelector('.vt-edit-row'); if (!row) { row = el('div', 'vt-edit-row'); lineBox.append(row); }
      if (row.children.length >= 4) {
        if (!MEDIDOS[S.id]?.song) return;
        row.firstElementChild.remove();
      }
      // ícone de edit de trap: cai girando em 3D, amassa no impacto (onda de choque, faíscas, a linha treme)
      // e fica flutuando e pulsando com o grave. Marca = logo em cromo com profundidade; objeto = emoji 3D.
      const box = el('span', 'vt-edit-pop'), obj = el('span', 'vt-edit-obj');
      box.append(el('i', 'vt-edit-flash'), el('i', 'vt-edit-spark'), el('i', 'vt-edit-ring'), obj);
      box.style.setProperty('--spin', (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 120) + 'deg');
      const svg = () => { obj.className = 'vt-edit-obj flat'; if (th.icon && EDIT_ICONS[th.icon]) H(obj).h = EDIT_ICONS[th.icon]; else box.remove(); };
      const object3d = () => {
        const u = th.icon && fluentUrl(th.icon); if (!u) return svg();
        obj.className = 'vt-edit-obj img ' + (FLUENT[th.icon].split('|')[1] || ''); obj.replaceChildren();
        const im = el('img'); im.alt = ''; im.decoding = 'async'; im.onerror = svg; im.src = u; obj.append(im);
      };
      if (th.slug) {
        obj.className = 'vt-edit-obj chrome'; obj.style.setProperty('--logo', 'url("' + editLogo(th.slug) + '")');
        for (let z = 8; z >= 1; z--) { const l = el('i'); l.style.setProperty('--z', z); obj.append(l); }
        obj.append(el('b'));
        const probe = new Image(); probe.crossOrigin = 'anonymous'; probe.onerror = object3d; probe.src = editLogo(th.slug);
      } else object3d();
      setTimeout(() => lineBox.isConnected && lineBox.animate([
        { translate: '0 0', filter: 'brightness(1)' }, { translate: '.035em -.03em', filter: 'brightness(1.45)', offset: 0.2 },
        { translate: '-.04em .025em', offset: 0.45 }, { translate: '.02em .015em', offset: 0.7 }, { translate: '0 0', filter: 'brightness(1)' },
      ], { duration: 260, easing: 'ease-out' }), 210);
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
  async function loadLyrics() {
    const { id, key } = S;
    L.forKey = key; L.lines = null; L.idx = -1; L.intro = 0; L.source = '';
    const saved = store.get('letra-offset:' + id, 0);
    L.offset = Number.isFinite(saved) ? saved : 0;
    lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr');
    if (!id || mp()?.classList.contains('ad-showing')) return;
    const { title, artist } = cleanMeta();
    // Deslocamentos já medidos à mão (clipe em relação à letra do álbum), em segundos.
    const score = MEDIDOS[id];
    let lines = [], source = 'YouTube Music', intro = 0, approx = false;
    const present = () => S.key === key && L.forKey === key;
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
    words.forEach((w, i) => {
      const s = el('span', 'vt-w' + (i === emph ? ' em' : ''), w);
      s.style.animationDelay =Math.max(0, tm.at(i) - ln.t - elapsed).toFixed(2) + 's';
      const fx = cfg.editMode && WORD_FX[EditNLP.clean(w)];
      if (fx) {
        const inner = el('span', 'vt-fx', w); s.textContent = ''; s.append(inner); s.classList.add('fx-' + fx);
        inner.style.animationDelay = (parseFloat(s.style.animationDelay) + (fx === 'fumaca' ? 0.6 : 0)).toFixed(2) + 's';
      }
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
    if (flip.classList.contains('vt-turned')) return;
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
