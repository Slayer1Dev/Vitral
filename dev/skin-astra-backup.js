// Vitral — interface injetada em music.youtube.com (roda no contexto da página).
(() => {
  if (window.__vitral) return;
  const V = (window.__vitral = { v: 1 });
  const host = window.vitralHost || {};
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
      node.style.backdropFilter = `url(#${id}) blur(${blur}px) saturate(${sat}) brightness(${bright})`;
    };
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

  root.append(defs, bg, glow, drag, lights, topRight, clock, queue, lyrics, stage, panel, search, dock, toastEl, origBar);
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
    if (col) { root.style.setProperty('--ac', col.ac.join(',')); root.style.setProperty('--acl', col.acl.join(',')); }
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
    if (capSrc === v && video.srcObject === capStream) {
      if (!S.playing || !S.hasVideo || document.hidden) { capStall = 0; return; }
      const f = video.getVideoPlaybackQuality?.().totalVideoFrames ?? video.currentTime;
      if (f !== capFrames) { capFrames = f; capStall = 0; return; }
      if (++capStall < 10) return; // ~4 s tocando sem nenhum quadro novo
    }
    if (v.readyState < 2 || !v.videoWidth) return;
    try {
      const s = v.captureStream(); if (!s.getVideoTracks().length) return;
      video.srcObject = s; video.play().catch(() => {});
      capSrc = v; capStream = s; capStall = 0; capFrames = -1;
      s.onaddtrack = (e) => { if (e.track?.kind === 'audio') { clearTimeout(capAudioT); capAudioT = setTimeout(() => hookAudio(s), 300); } };
      hookAudio(s);
    } catch (e) { console.warn('[vitral] captura do vídeo falhou', e); }
  }
  function hookAudio(s) {
    try {
      const at = s.getAudioTracks(); if (!at.length) return;
      if (!actx) { actx = new AudioContext(); analyser = actx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.6; freq = new Uint8Array(analyser.frequencyBinCount); }
      if (aSrc) { try { aSrc.disconnect(); } catch {} }
      aSrc = actx.createMediaStreamSource(new MediaStream(at)); aSrc.connect(analyser); // não liga na saída: só mede
    } catch (e) { console.warn('[vitral] análise de áudio falhou', e); }
  }
  let beat = 0, avg = 0.3;
  function pulse() {
    requestAnimationFrame(pulse);
    if (!analyser || S.orig || document.hidden) return;
    let target = 0;
    if (S.playing) {
      analyser.getByteFrequencyData(freq);
      let b = 0; for (let i = 1; i < 7; i++) b += freq[i]; b /= 6 * 255;
      avg += (b - avg) * 0.02; target = Math.max(0, Math.min(1, (b - avg * 0.85) * 3.2));
    }
    beat += (target - beat) * (target > beat ? 0.5 : 0.12);
    glow.style.setProperty('--beat', beat.toFixed(3));
    if (S.lyrOn && L.lines) lyrics.style.setProperty('--beat', beat.toFixed(3));
  }
  requestAnimationFrame(pulse);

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
    // Selling Caine: o mesmo áudio começa 2,1 s depois neste clipe (medido em dois trechos).
    const measured = id === '1tkUP3W4kWg' ? { record: 15660798, offset: 2.1 } : null;
    let lines = [], source = 'YouTube Music', intro = 0;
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
              lines.push({ t: event.tStartMs / 1000, end: (event.tStartMs + event.dDurationMs) / 1000, s });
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
      if (!title || !artist || !(S.dur > 0)) return;
      source = 'LRCLIB';
      try {
        // O crédito localizado pode reunir vários artistas; consulte também pelo primeiro.
        const primary = artist.split(/\s+(?:e|and|&|x)\s+|,\s+/i)[0];
        const queries = [...new Set([artist, primary])];
        const batches = await Promise.all(queries.map(async (name) => {
          const query = new URLSearchParams({ track_name: title, artist_name: name });
          try {
            const r = await fetch('https://lrclib.net/api/search?' + query);
            return r.ok ? await r.json() : [];
          } catch { return []; }
        }));
        if (!present()) return;
        const norm = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        const sameCredit = (s) => norm(s.replace(/\s+(?:e|and|&)\s+/gi, ' '));
        const videoTag = /[\[(]\s*(?:(?:official\s+)?music video|official video|clipe oficial|vídeo oficial)\s*[\])]/i;
        const matches = (x) => {
          const parts = x.trackName.replace(videoTag, '').trim().split(/\s+[-–—]\s+/);
          if (parts.length > 1 && sameCredit(parts[0]) === sameCredit(artist)) parts.shift();
          const name = parts.join(' - ').replace(/\s*[(\[](?:feat|ft|part)\.?\s+[^)\]]+[)\]]/gi, '');
          return norm(name) === norm(title) && (sameCredit(x.artistName) === sameCredit(artist) || norm(x.artistName) === norm(primary)
            || norm(x.artistName.split(/\s+(?:e|and|&|feat\.?)\s+|,\s+/i)[0]) === norm(primary));
        };
        const diff = (x) => Math.abs(x.duration - S.dur);
        const records = batches.flat().filter((x) => x.syncedLyrics && Number.isFinite(x.duration) && x.duration > 0)
          .sort((a, b) => diff(a) - diff(b));
        const verified = measured && records.find((x) => x.id === measured.record);
        const candidates = records.filter(matches);
        const video = !album && candidates.find((x) => videoTag.test(x.trackName) && diff(x) <= 2);
        const rec = verified || video || candidates.find((x) => !videoTag.test(x.trackName));
        if (!rec) return;
        if (video && !verified) source = 'LRCLIB · clipe';
        if (verified) intro = measured.offset;
        else if (!video && (!album || diff(rec) > 2)) {
          // A duração sozinha não distingue uma intro de um final mais longo.
          const desc = mp()?.getPlayerResponse?.()?.videoDetails?.shortDescription || '';
          const chapters = [...desc.matchAll(/^\s*(\d+):([0-5]\d)\s+(.+)$/gm)];
          const [first, song] = chapters;
          if (album || !first || !song || +first[1] || +first[2] || !/^intro(?:duction)?$/i.test(first[3].trim())
            || song[3].trim().toLowerCase() !== title.toLowerCase()) return;
          intro = +song[1] * 60 + +song[2];
          if (!intro || Math.abs(S.dur - intro - rec.duration) > 2) return;
        }
        lines = rec.syncedLyrics.split('\n').flatMap((line) => {
          const m = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
          return m ? [{ t: +m[1] * 60 + +m[2], s: m[3].trim() }] : [];
        });
      } catch { return; }
    }
    if (!present() || !lines.some((l) => l.s.trim())) return;
    L.lines = lines.sort((a, b) => a.t - b.t); L.source = source; L.intro = intro;
    root.classList.add('vt-has-lyr'); syncLyrics();
  }
  // Letra em estilo "edit": só a linha atual, grande, com as palavras entrando uma a uma
  // (zoom com desfoque, deslize, batida), e uma palavra de destaque em itálico na cor da capa.
  function showLine(idx, time) {
    for (const old of [...lyrCol.children]) { if (old.classList.contains('out')) continue; old.classList.add('out'); setTimeout(() => old.remove(), 420); }
    const ln = L.lines?.[idx]; if (!ln) return;
    const words = ln.s.split(/\s+/).filter(Boolean); if (!words.length) return;
    const nextT = L.lines[idx + 1]?.t ?? ln.t + 4;
    const dur = Math.max(0.6, Math.min(6, nextT - ln.t));
    const step = Math.min(0.3, (dur * 0.7) / words.length);
    const elapsed = Math.max(0, time - ln.t);
    // destaque: a palavra mais longa (5+ letras); empate fica com a última
    let emph = -1, best = 4;
    words.forEach((w, i) => { const n = w.replace(/[^\p{L}]/gu, '').length; if (n >= best && words.length > 1) { best = n; emph = i; } });
    const len = ln.s.length;
    const box = el('div', 'vt-lyr-line v' + (idx % 4));
    box.style.fontSize = len < 12 ? '6em' : len < 22 ? '4.8em' : len < 40 ? '3.8em' : len < 64 ? '3em' : '2.4em';
    box.style.setProperty('--rot', (((idx * 37) % 5) - 2) * 0.7 + 'deg');
    words.forEach((w, i) => {
      const s = el('span', 'vt-w' + (i === emph ? ' em' : ''), w);
      s.style.animationDelay = Math.max(0, i * step - elapsed).toFixed(2) + 's';
      box.append(s, ' ');
    });
    lyrCol.append(box);
  }
  function syncLyrics() {
    if (!L.lines || !S.lyrOn || L.forKey !== S.key) return;
    const time = mp()?.getCurrentTime();
    if (!Number.isFinite(time)) return;
    const t = time - L.intro - L.offset;
    let idx = -1;
    for (let i = 0; i < L.lines.length; i++) { if (L.lines[i].t <= t) idx = i; else break; }
    if (idx >= 0 && t >= L.lines[idx].end) idx = -1;
    if (idx === L.idx) return; L.idx = idx;
    showLine(idx, t);
  }
  setInterval(syncLyrics, 80);

  // ---------------------------------------------------------------- fila
  let qSig = '';
  function readQueue() {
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
    adPill.style.display = skip ? '' : 'none'; V.skipBtn = skip || null;
    const pr = p.getPlayerResponse?.(); S.atv = pr?.videoDetails?.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';

    if (key !== S.key && id) {
      const idChanged = id !== S.id;
      S.key = key; S.id = id; S.title = title; S.artist = artist;
      titleEl.textContent = nowT.textContent = title || '—'; artistEl.textContent = nowA.textContent = artist || '';
      setArt(cands);
      if (idChanged) { L.lines = null; lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr'); }
      clearTimeout(V.lyrT); V.lyrT = setTimeout(loadLyrics, 900);
      qSig = '';
    }
    if (playing !== S.playing) { S.playing = playing; H(bPlay).h = icon(playing ? 'pause' : 'play'); }

    // vídeo de fundo: só quando a faixa tem imagem de verdade
    const hasVideo = !!(id && v && v.videoWidth > 0 && (ad || !S.atv));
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
    timeEl.textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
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
  const seekTo = (e) => { const r = seekBar.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); seekFill.style.width = f * 100 + '%'; if (S.dur) mp()?.seekTo(f * S.dur, true); };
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

  function playItem(it) { if (it.play) { go(it.play); closeSearch(); } else if (it.open) openPage(it); }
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
    if (cur.playAll) { const pa = el('button', 'vt-pill'); pa.style.background = 'rgba(var(--ac),.75)'; pa.style.borderRadius = '1.1em'; H(pa).h = icon('play') + '<span>Tocar tudo</span>'; pa.onclick = () => { go(cur.playAll); closeSearch(); }; head.append(pa); }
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
    if (e.key === 'Escape') { stop(); if (isOpen()) { if (nav.length > 1) { nav.pop(); renderPanel(); } else closeSearch(); } return; }
    if (inInput) {
      if (e.key === 'Enter') { clearTimeout(typeT); const q = input.value.trim(); if (q) doSearch(q); }
      e.stopImmediatePropagation(); return; // o YouTube Music não deve ver o que é digitado aqui
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const p = mp();
    switch (e.key) {
      case ' ': stop(); togglePlay(); break;
      case 'ArrowRight': stop(); e.shiftKey ? bNext.click() : p?.seekTo(Math.min(S.dur, S.time + 5), true); break;
      case 'ArrowLeft': stop(); e.shiftKey ? bPrev.click() : p?.seekTo(Math.max(0, S.time - 5), true); break;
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
  setTimeout(() => { if (!S.id && location.pathname !== '/watch' && !new URLSearchParams(location.search).has('v') && ytApp()?.networkManager) { openSearch(false); } }, 2500);
  V.state = S; V.nav = nav; V.L = L;
})();
