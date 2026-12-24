import { P, icon } from './icons.mjs';
import { createAccentExtractor } from './glass-core.mjs';

export function createDomHelpers() {
  let ttp = null;
  try { ttp = window.trustedTypes?.createPolicy('vitral', { createHTML: (s) => s }) || null; } catch {}
  const H = (node) => ({ set h(s) { node.innerHTML = ttp ? ttp.createHTML(s) : s; } });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const btn = (cls, name, title) => {
    const b = el('button', 'vt-btn ' + (cls || ''));
    H(b).h = icon(name);
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    return b;
  };
  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
  return { H, $, $$, el, btn, fmt };
}

export function createUiShell({ V, S, cfg, SP, host, glass, defs, clock, dom, onAccentApplyRef }) {
  const { H, $, $$, el, btn, fmt } = dom;
  const accentFrom = createAccentExtractor(document);

  const root = el('div');
  root.id = 'vt-root';
  if (host.browser) root.classList.add('vt-browser');
  root.classList.toggle('vt-lyr-on', S.lyrOn);

  const bg = el('div', 'vt-bg');
  const artA = el('div', 'vt-artbg');
  const artB = el('div', 'vt-artbg b');
  const video = el('video');
  video.id = 'vt-video';
  video.muted = true;
  video.autoplay = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  bg.append(artA, artB, video, el('div', 'vt-shade'));
  const glow = el('div', 'vt-glow');

  const drag = el('div', 'vt-drag');
  drag.ondblclick = () => host.toggleMaximize?.();
  const lights = el('div', 'vt-lights');
  const lightBtn = (c, ic, fn, t) => {
    const b = el('button', 'vt-light ' + c);
    H(b).h = `<svg viewBox="0 0 10 10" aria-hidden="true">${P[ic]}</svg>`;
    b.title = t;
    b.setAttribute('aria-label', t);
    b.onclick = fn;
    return b;
  };
  lights.append(
    lightBtn('c', 'x', () => host.close?.(), 'Fechar'),
    lightBtn('m', 'minus', () => host.minimize?.(), 'Minimizar'),
    lightBtn('f', 'plus', () => host.toggleFullscreen?.(), 'Tela cheia (F11)')
  );

  const topRight = el('div', 'vt-topright');
  const loginPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(loginPill).h = icon('user') + '<span>Entrar no YouTube Music</span>';
  loginPill.style.display = 'none';
  loginPill.onclick = () => host.login?.();
  topRight.append(loginPill);

  const queue = glass(el('div', 'vt-queue vt-shadowed'), { blur: 4, scale: 90, bezel: 22, sat: 1.9, bright: 1.1 });
  const qHead = el('div', 'vt-qhead');
  const qTitle = el('b', '', 'A seguir');
  const qSub = el('span');
  qHead.append(qTitle, qSub);
  const qList = el('div', 'vt-qlist');
  queue.append(qHead, qList);

  const stage = el('div', 'vt-stage');
  const card = glass(el('div', 'vt-card'), { blur: 4, scale: 120, bezel: 26, sat: 1.9, bright: 1.1 });
  const art = el('div', 'vt-art');
  const note = el('div', 'vt-note');
  H(note).h = icon('note');
  const artImgA = el('img'), artImgB = el('img');
  art.append(note, artImgA, artImgB);
  const titleEl = el('div', 'vt-title', 'Nada tocando');
  const artistEl = el('div', 'vt-artist', 'Escolha uma música');
  card.append(art, titleEl, artistEl);

  const lyrPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(lyrPill).h = icon('lyrics') + '<span>Letra</span>';
  lyrPill.setAttribute('aria-label', 'Alternar letra');

  const adPill = glass(el('button', 'vt-pill vt-smoke'), { bezel: 14, scale: 40 });
  H(adPill).h = icon('next') + '<span>Pular anúncio</span>';
  adPill.style.display = 'none';
  adPill.setAttribute('aria-label', 'Pular anúncio');
  adPill.onclick = () => V.skipBtn?.click();

  stage.append(card, lyrPill, adPill);

  const flip = el('div', 'vt-flip');
  let back = null;
  if (!SP) {
    back = glass(el('section', 'vt-card vt-credits'), { blur: 4, scale: 120, bezel: 26, sat: 1.9, bright: 1.1 });
    flip.tabIndex = 0;
    flip.setAttribute('role', 'button');
    flip.setAttribute('aria-label', 'Ver créditos da faixa');
    flip.setAttribute('aria-expanded', 'false');
    flip.append(card, back);
    stage.insertBefore(flip, lyrPill);
    back.setAttribute('aria-hidden', 'true');
  }

  const lyrics = el('div', 'vt-lyrics');
  const lyrCol = el('div', 'vt-lyr-col');
  lyrics.append(lyrCol);

  const dock = glass(el('div', 'vt-dock vt-smoke'), { blur: 6, scale: 110, bezel: 30 });
  const srcBtn = el('button', 'vt-src');
  H(srcBtn).h = icon('play');
  srcBtn.title = 'Abrir o YouTube Music original';
  srcBtn.setAttribute('aria-label', srcBtn.title);
  const bPrev = btn('', 'prev', 'Anterior');
  const bPlay = btn('big', 'play', 'Tocar / pausar (espaço)');
  bPlay.setAttribute('aria-label', 'Tocar');
  const bNext = btn('', 'next', 'Próxima');
  const bShuf = btn('', 'shuffle', 'Embaralhar a fila');
  bShuf.setAttribute('aria-pressed', 'false');
  const bRep = btn('', 'repeat', 'Repetir');
  bRep.setAttribute('aria-pressed', 'false');
  const now = el('div', 'vt-now');
  const nowImg = el('img');
  const nowTx = el('div');
  const nowT = el('b', '', 'Nada tocando');
  const nowA = el('span', '', 'Busque algo para ouvir');
  nowTx.append(nowT, nowA);
  const dockBars = el('span', 'vt-qbars vt-dock-bars');
  dockBars.append(el('i'), el('i'), el('i'));
  const timeLbl = el('span', 'vt-timeLbl');
  now.append(nowImg, nowTx, dockBars, timeLbl);
  const bLike = btn('', 'heart', 'Gostei');
  bLike.setAttribute('aria-pressed', 'false');
  const bLib = btn('', 'lib', 'Biblioteca');
  const bSearch = btn('', 'search', 'Buscar (Ctrl+K)');
  const bLyr = btn('', 'lyrics', 'Letra (L)');
  bLyr.setAttribute('aria-pressed', 'false');
  const fxGroup = el('div', 'vt-fx-group' + (cfg.editMode ? ' open' : ''));
  const bEdit = btn('vt-bedit', 'spark', 'Cena Viva & Edit FX (E)');
  bEdit.setAttribute('aria-pressed', String(!!cfg.editMode));
  const vibeSlot = el('div', 'vt-vibe-slot');
  const vibeClip = el('div', 'vt-vibe-clip');
  const vibePill = el('button', 'vt-dock-vibe');
  H(vibePill).h = icon('vibe') + '<span class="vt-vibe-lbl">AUTO</span>';
  vibePill.title = 'Trocar Vibe da Cena (V)';
  vibePill.setAttribute('aria-label', 'Trocar Vibe da Cena');
  vibePill.tabIndex = cfg.editMode ? 0 : -1;
  vibePill.setAttribute('aria-hidden', String(!cfg.editMode));
  vibeClip.append(vibePill);
  vibeSlot.append(vibeClip);
  fxGroup.append(bEdit, vibeSlot);
  const vol = el('div', 'vt-vol');
  const bVol = btn('', 'vol', 'Volume (M silencia)');
  bVol.setAttribute('aria-label', 'Silenciar');
  const volIn = el('input');
  volIn.type = 'range';
  volIn.min = 0;
  volIn.max = 100;
  volIn.setAttribute('aria-label', 'Volume');
  vol.append(volIn, bVol);
  const bFull = btn('', 'full', 'Tela cheia (F11)');
  bFull.setAttribute('aria-pressed', 'false');
  const seek = el('div', 'vt-seek');
  seek.setAttribute('role', 'slider');
  seek.tabIndex = 0;
  seek.setAttribute('aria-label', 'Posição da faixa');
  seek.setAttribute('aria-valuemin', '0');
  seek.setAttribute('aria-valuemax', '0');
  seek.setAttribute('aria-valuenow', '0');
  const seekBar = el('i');
  const seekFill = el('u');
  seekBar.append(seekFill);
  const seekTip = el('span', 'vt-seek-tip');
  seek.append(seekBar, seekTip);
  dock.append(srcBtn, bPrev, bPlay, bNext, bShuf, bRep, now, bLike, bLib, bSearch, bLyr, fxGroup, vol, bFull, seek);

  const search = glass(el('div', 'vt-search vt-smoke'), { blur: 8, scale: 70, bezel: 20 });
  H(search).h = icon('search');
  const input = el('input');
  input.type = 'text';
  input.placeholder = 'Buscar músicas, artistas, álbuns…';
  input.spellcheck = false;
  input.setAttribute('aria-label', 'Buscar músicas, artistas, álbuns');
  search.append(input);

  const panel = glass(el('div', 'vt-panel vt-smoke'), { blur: 22, scale: 70, bezel: 26, bright: .98 });
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Busca e biblioteca');
  const pScroll = el('div', 'vt-pscroll');
  panel.append(pScroll);

  const toastEl = glass(el('div', 'vt-toast vt-smoke'), { bezel: 14, scale: 40 });
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  toastEl.setAttribute('aria-atomic', 'true');

  const origBar = glass(el('div', 'vt-origbar vt-smoke'), { bezel: 14, scale: 40, blur: 14 });
  const grip = el('div', 'grip', '⠿');
  grip.title = 'Arraste para mover a janela';
  const backPill = el('button', 'vt-pill');
  H(backPill).h = icon('back') + '<span>Voltar ao Vitral</span>';
  backPill.setAttribute('aria-label', 'Voltar ao Vitral');
  const oMin = btn('', 'minus', 'Minimizar');
  const oClose = btn('', 'x', 'Fechar');
  H(oMin).h = `<svg viewBox="0 0 10 10" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.300;stroke-linecap:round">${P.minus}</svg>`;
  H(oClose).h = `<svg viewBox="0 0 10 10" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.300;stroke-linecap:round">${P.x}</svg>`;
  oMin.onclick = () => host.minimize?.();
  oClose.onclick = () => host.close?.();
  origBar.append(grip, backPill, oMin, oClose);

  const editLayer = el('div', 'vt-edit-layer');

  const helpModal = glass(el('div', 'vt-help vt-smoke'), { blur: 20, scale: 70, bezel: 24, bright: 0.98 });
  helpModal.setAttribute('role', 'dialog');
  helpModal.setAttribute('aria-label', 'Atalhos de teclado');
  helpModal.setAttribute('aria-hidden', 'true');
  const helpHead = el('div', 'vt-help-head');
  const helpClose = btn('', 'back', 'Fechar atalhos (Esc)');
  helpHead.append(helpClose, el('b', '', 'Atalhos de teclado'));
  const helpGrid = el('div', 'vt-help-grid');
  const SHORTCUTS = [
    ['Espaço', 'Tocar / pausar'],
    ['← / →', 'Voltar / avançar 5 s'],
    ['Shift + ← / →', 'Faixa anterior / próxima'],
    ['N / P', 'Próxima / anterior'],
    ['↑ / ↓', 'Aumentar / diminuir volume'],
    ['M', 'Silenciar / ativar som'],
    ['L', 'Mostrar / ocultar letra'],
    ['E', 'Ligar / desligar Cena Viva & Edit FX'],
    ['V', 'Alternar Vibe da Cena'],
    ['B', 'Câmera Edit (punch & RGB)'],
    ['[ / ]', 'Sincronia da letra (±0,25 s)'],
    ['C', 'Modo limpo'],
    ['Ctrl+K ou /', 'Buscar música'],
    ['F ou F11', 'Tela cheia'],
    ['?', 'Este guia de atalhos'],
    ['Esc', 'Fechar painel / sair'],
  ];
  for (const [k, desc] of SHORTCUTS) {
    const item = el('div', 'vt-help-item');
    item.append(el('span', '', desc), el('kbd', '', k));
    helpGrid.append(item);
  }
  helpModal.append(helpHead, helpGrid);

  root.append(defs, bg, glow, editLayer, drag, lights, topRight, clock.clock, queue, lyrics, stage, panel, search, dock, toastEl, origBar, helpModal);
  (document.body || document.documentElement).append(root);

  const pulseAnim = (node, cls) => {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  };

  let toastT = 0;
  const toast = (msg) => {
    const alreadyOn = toastEl.classList.contains('on');
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    if (alreadyOn) pulseAnim(toastEl, 'vt-toast-bump');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
  };

  function setHelpOpen(on) {
    const open = !!on;
    root.classList.toggle('vt-help-open', open);
    helpModal.setAttribute('aria-hidden', String(!open));
    if (open) helpClose.focus();
  }
  helpClose.onclick = () => setHelpOpen(false);

  function loadImage(urls) {
    return new Promise((res) => {
      const list = urls.filter(Boolean);
      const run = (cors) => {
        let i = 0;
        const tryNext = () => {
          if (i >= list.length) return cors ? run(false) : res(null);
          const im = new Image();
          if (cors) im.crossOrigin = 'anonymous';
          im.decoding = 'async';
          im.onload = () => { im.onload = im.onerror = null; im.naturalWidth > 130 ? res(im) : (i++, tryNext()); };
          im.onerror = () => { im.onload = im.onerror = null; i++; tryNext(); };
          im.src = list[i];
        };
        tryNext();
      };
      run(true);
    });
  }

  let artFlip = false, artToken = 0;
  async function setArt(urls) {
    const token = ++artToken;
    const im = await loadImage(urls);
    if (token !== artToken) return;
    if (!im) {
      artImgA.classList.remove('on');
      artImgB.classList.remove('on');
      artA.classList.remove('on');
      artB.classList.remove('on');
      nowImg.removeAttribute('src');
      return;
    }
    const front = artFlip ? artImgA : artImgB, backI = artFlip ? artImgB : artImgA;
    artFlip = !artFlip;
    front.src = im.src;
    front.classList.add('on');
    backI.classList.remove('on');
    nowImg.src = im.src;
    artA.style.backgroundImage = artB.style.backgroundImage = `url("${im.src.replace(/"/g, '\\"')}")`;
    artA.classList.add('on');
    artB.classList.add('on');
    const col = accentFrom(im);
    if (col) { V.autoAc = col; onAccentApplyRef.applyAccent?.(); }
    stage.classList.remove('vt-pop');
    void stage.offsetWidth;
    stage.classList.add('vt-pop');
  }

  const creditCache = new Map();
  let leaveTimer = 0;
  let creditsReader = null;
  let isAdShowing = () => false;

  function renderCredits(fields) {
    if (!back) return;
    const list = el('dl');
    let idx = 0;
    for (const [label, value] of fields) {
      if (value && label !== 'Título') {
        const dt = el('dt', '', label);
        const dd = el('dd', '', value);
        dt.style.setProperty('--ci', String(idx));
        dd.style.setProperty('--ci', String(idx));
        list.append(dt, dd);
        idx++;
      }
    }
    back.replaceChildren(el('h2', '', fields.get('Título')), list);
  }

  async function setFlipped(open) {
    clearTimeout(leaveTimer);
    if (SP || !back) return;
    if (open && (!S.id || isAdShowing())) return;
    if (open) resetTilt();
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
      const result = creditsReader(id, fields).catch(() => { creditCache.delete(id); return fields; });
      creditCache.set(id, result);
    }
    const info = await creditCache.get(id);
    if (id === S.id && flip.classList.contains('vt-turned')) renderCredits(info);
  }

  if (!SP) {
    flip.onclick = () => setFlipped(!flip.classList.contains('vt-turned'));
    flip.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); flip.click(); }
    };
    flip.onpointerleave = () => { clearTimeout(leaveTimer); leaveTimer = setTimeout(() => setFlipped(false), 1200); };
    flip.onpointerenter = () => clearTimeout(leaveTimer);
  }

  let qSig = '';
  let readQueueFn = () => [];
  let goFn = () => {};

  function renderQueue() {
    const items = readQueueFn();
    const sig = items.map((i) => i.id + (i.cur ? '*' : '')).join(',');
    if (sig === qSig) return;
    qSig = sig;
    queue.style.opacity = items.length ? 1 : 0;
    qSub.textContent = items.length > 1 ? (items.length - 1) + ' na fila' : '';
    qList.replaceChildren(...items.map((it) => {
      const row = el('div', 'vt-qitem' + (it.cur ? ' cur' : ''));
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      row.setAttribute('aria-label', (it.title || 'Faixa') + (it.by ? ' — ' + it.by : ''));
      if (it.cur) row.setAttribute('aria-current', 'true');
      const im = el('img');
      im.loading = 'lazy';
      im.alt = '';
      if (it.thumb) im.src = it.thumb;
      const tx = el('div');
      tx.append(el('b', '', it.title), el('span', '', it.by));
      row.append(im, tx);
      if (it.cur) { const bars = el('span', 'vt-qbars'); bars.append(el('i'), el('i'), el('i')); row.append(bars); }
      row.onclick = () => {
        if (it.cur) return;
        if (it.play) return it.play();
        const pb = $('ytmusic-play-button-renderer', it.el);
        if (pb) pb.click(); else if (it.el.data?.navigationEndpoint) goFn(it.el.data.navigationEndpoint);
      };
      row.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); } };
      return row;
    }));
    qList.scrollTop = 0;
  }

  let seeking = false, lastSeekSec = -1, lastSeekMax = -1;
  const updateSeekAria = (time, dur) => {
    const d = Math.max(0, Math.round(dur || 0));
    const t = Math.max(0, Math.min(d || 0, Math.round(time || 0)));
    if (d !== lastSeekMax) { lastSeekMax = d; seek.setAttribute('aria-valuemax', String(d)); }
    if (t !== lastSeekSec) {
      lastSeekSec = t;
      seek.setAttribute('aria-valuenow', String(t));
      seek.setAttribute('aria-valuetext', d ? fmt(t) + ' de ' + fmt(d) : '0:00');
    }
  };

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

  const cleanSyncers = [];
  const setClean = (on, quiet = false) => {
    const next = !!on;
    if (S.clean === next) return;
    S.clean = next;
    root.classList.toggle('vt-clean', next);
    cleanSyncers.forEach((fn) => fn());
    if (!quiet) toast(next ? 'Modo limpo ativado (C ou Esc para sair)' : 'Modo limpo desativado');
  };

  let idleT = 0, lastMoveAt = 0, isIdle = false, isTopNear = false;
  const resetIdle = () => {
    if (isIdle) { isIdle = false; root.classList.remove('vt-idle'); }
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (!root.classList.contains('vt-searching') && !root.classList.contains('vt-cfg-open') && !root.classList.contains('vt-help-open')) {
        isIdle = true;
        root.classList.add('vt-idle');
      }
    }, 3500);
  };
  root.addEventListener('mousemove', (e) => {
    const topNear = e.clientY < 90 && e.clientX < 260;
    if (topNear !== isTopNear) { isTopNear = topNear; root.classList.toggle('vt-topnear', topNear); }
    const nowMs = performance.now();
    if (isIdle || nowMs - lastMoveAt > 250) { lastMoveAt = nowMs; resetIdle(); }
  }, { passive: true });
  const markAct = (e) => {
    V.lastUserActAt = Date.now();
    if (e?.type === 'keydown' && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'c' || e.key === 'C')) return;
    resetIdle();
  };
  window.addEventListener('pointerdown', markAct, { passive: true, capture: true });
  window.addEventListener('keydown', markAct, true);

  const nav = [];
  let reqN = 0;
  const bumpReq = () => ++reqN;
  bumpReq.isCurrent = (n) => n === reqN;

  const isOpen = () => root.classList.contains('vt-searching');
  const closeSearch = () => { root.classList.remove('vt-searching'); input.blur(); };

  function tile(it, handlers) {
    const t = el('div', 'vt-tile' + (it.round ? ' round' : ''));
    t.setAttribute('role', 'button');
    t.tabIndex = 0;
    t.setAttribute('aria-label', it.title + (it.sub ? ' — ' + it.sub : ''));
    const im = el('div', 'im');
    if (it.thumb) { const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = it.thumb; im.append(i); }
    if (it.play && it.open) {
      const pb = el('button', 'vt-playbadge');
      H(pb).h = icon('play');
      pb.title = 'Tocar';
      pb.setAttribute('aria-label', 'Tocar ' + it.title);
      pb.onclick = (e) => { e.stopPropagation(); handlers.playItem({ play: it.play }); };
      im.append(pb);
    }
    t.append(im, el('b', '', it.title), el('span', '', it.sub));
    t.title = it.title;
    t.onclick = () => handlers.activate(it);
    t.onkeydown = (e) => { if (e.target === t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); handlers.activate(it); } };
    return t;
  }

  function row(it, handlers) {
    const r = el('div', 'vt-row');
    r.setAttribute('role', 'button');
    r.tabIndex = 0;
    r.setAttribute('aria-label', it.title + (it.sub ? ' — ' + it.sub : ''));
    const im = el('div', 'im');
    if (it.thumb) { const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = it.thumb; im.append(i); }
    const tx = el('div', 'tx');
    tx.append(el('b', '', it.title), el('span', '', it.sub));
    r.append(im, tx);
    if (it.dur) r.append(el('em', '', it.dur));
    r.onclick = () => handlers.activate(it);
    r.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlers.activate(it); } };
    return r;
  }

  function makeRenderPanel(handlers) {
    const playRef = (x) => (typeof x === 'function' ? x() : goFn(x));
    const playItem = (it) => { if (it.play) { playRef(it.play); closeSearch(); } else if (it.open) handlers.openPage(it); };
    const activate = (it) => (it.open ? handlers.openPage(it) : playItem(it));
    const itemHandlers = { playItem, activate };

    function renderPanel() {
      const cur = nav[nav.length - 1];
      panel.classList.toggle('has', !!cur);
      if (!cur) return;
      const frag = document.createDocumentFragment();
      const head = el('div', 'vt-phead');
      if (nav.length > 1) { const b = btn('', 'back', 'Voltar'); b.onclick = () => { nav.pop(); renderPanel(); }; head.append(b); }
      head.append(el('b', '', cur.title || ''));
      if (cur.playAll) {
        const pa = el('button', 'vt-pill');
        pa.style.background = 'rgba(var(--ac),.75)';
        pa.style.borderRadius = '1.1em';
        H(pa).h = icon('play') + '<span>Tocar tudo</span>';
        pa.onclick = () => { playRef(cur.playAll); closeSearch(); };
        head.append(pa);
      }
      if (cur.title || nav.length > 1) frag.append(head);
      if (cur.loading) frag.append(el('div', 'vt-spin'));
      else if (!cur.sections?.length) frag.append(el('div', 'vt-empty', cur.empty || 'Nada encontrado.'));
      else for (const s of cur.sections) {
        const sec = el('div', 'vt-sec');
        if (s.title) sec.append(el('h4', '', s.title));
        const asRows = cur.rows && s.items.every((i) => !i.round) && s.items.some((i) => i.dur || !i.open);
        const box = el('div', asRows ? 'vt-rows' : 'vt-tiles');
        box.append(...s.items.slice(0, asRows ? 200 : 24).map((it) => (asRows ? row(it, itemHandlers) : tile(it, itemHandlers))));
        if (!asRows) box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && box.scrollWidth > box.clientWidth) { box.scrollLeft += e.deltaY * 1.4; e.preventDefault(); } }, { passive: false });
        sec.append(box);
        frag.append(sec);
      }
      pScroll.replaceChildren(frag);
      pScroll.scrollTop = 0;
      if (!cur.loading) pulseAnim(pScroll, 'vt-p-enter');
    }

    return renderPanel;
  }

  function wireUiInteractions({
    ytmDriver, audioCtrl, lyricsCtrl, editCtrl, spCtrl,
    showLibrary, doSearch, openPage, bCfgRef, quickActionsRef,
  }) {
    const { mp, bar, ytLikeRenderer } = ytmDriver;
    readQueueFn = SP ? spCtrl.spQueue : ytmDriver.ytReadQueue;
    goFn = ytmDriver.go;
    creditsReader = ytmDriver.readCredits;
    isAdShowing = () => !!mp()?.classList.contains('ad-showing');

    const renderPanel = makeRenderPanel({
      openPage: (it) => openPage(it, { nav, bumpReq, renderPanel }),
    });
    const openSearch = (focus = true) => {
      root.classList.add('vt-searching');
      if (focus) setTimeout(() => input.focus(), 30);
      if (!nav.length && !input.value) showLibrary({ nav, bumpReq, renderPanel });
    };

    const clickBar = (sel, fallback) => { const b = $(sel, bar() || document); if (b) b.click(); else fallback?.(); };
    const togglePlay = () => { const p = mp(); if (!p) return; (S.playing ? p.pauseVideo() : p.playVideo()); };
    bPlay.onclick = togglePlay;
    bNext.onclick = () => { pulseAnim(bNext, 'vt-nudge-r'); clickBar('.next-button', () => mp()?.nextVideo()); };
    bPrev.onclick = () => { pulseAnim(bPrev, 'vt-nudge-l'); clickBar('.previous-button', () => mp()?.previousVideo()); };
    bShuf.onclick = () => { pulseAnim(bShuf, 'vt-icon-pop'); clickBar('.shuffle'); toast('Fila embaralhada'); qSig = ''; };
    bRep.onclick = () => { pulseAnim(bRep, 'vt-icon-pop'); clickBar('.repeat'); };
    bLike.onclick = () => { const r = ytLikeRenderer(); const b = r && ($('#button-shape-like button', r) || $('.like', r)); if (b) b.click(); };
    bFull.onclick = () => host.toggleFullscreen?.();
    bVol.onclick = () => { const p = mp(); if (!p) return; p.isMuted() ? p.unMute() : p.mute(); };
    volIn.oninput = () => { const p = mp(); if (!p) return; p.unMute(); p.setVolume(+volIn.value); };

    const setLyr = (on) => {
      S.lyrOn = on;
      try { localStorage.setItem('vitral:letra', JSON.stringify(on)); } catch {}
      root.classList.toggle('vt-lyr-on', on);
      bLyr.classList.toggle('on', on); lyrPill.classList.toggle('on', on);
      bLyr.setAttribute('aria-pressed', String(on)); lyrPill.setAttribute('aria-pressed', String(on));
      lyricsCtrl.lyrSyncers.forEach((fn) => fn());
      lyricsCtrl.L.idx = -2;
      if (on) { if (!lyricsCtrl.L.lines) toast(S.id ? 'Sem letra sincronizada para esta faixa' : 'Letra ligada'); else lyricsCtrl.syncLyrics(); }
      audioCtrl.wakePulse();
    };
    bLyr.onclick = lyrPill.onclick = () => setLyr(!S.lyrOn);
    bLyr.classList.toggle('on', S.lyrOn); bLyr.setAttribute('aria-pressed', String(S.lyrOn));
    lyrPill.classList.toggle('on', S.lyrOn); lyrPill.setAttribute('aria-pressed', String(S.lyrOn));

    bEdit.onclick = () => quickActionsRef?.toggleEdit?.();
    vibePill.onclick = () => quickActionsRef?.cycleVibe?.();

    const seekFrac = (e) => { const r = seekBar.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
    const updateSeekTip = (f) => {
      if (!S.dur) { seekTip.textContent = ''; return; }
      seekTip.textContent = fmt(f * S.dur);
      seekTip.style.left = (f * 100).toFixed(2) + '%';
    };
    const seekAbs = (target) => {
      if (!S.dur) return;
      const t = Math.max(0, Math.min(S.dur, target));
      const sw = ((t / S.dur) * 100).toFixed(2) + '%';
      seekFill.style.width = sw;
      updateSeekAria(t, S.dur);
      SP ? spCtrl.spSeek(t) : mp()?.seekTo(t, true);
      if (cfg.editMode) editCtrl.EditDirector.onSeek();
      if (!S.playing) setTimeout(() => lyricsCtrl.syncLyrics(), 60);
    };
    const seekTo = (e) => {
      const f = seekFrac(e);
      seekFill.style.width = (f * 100).toFixed(2) + '%';
      updateSeekTip(f);
      if (S.dur) {
        const target = f * S.dur;
        updateSeekAria(target, S.dur);
        SP ? spCtrl.spSeek(target) : mp()?.seekTo(target, true);
      }
      if (cfg.editMode) editCtrl.EditDirector.onSeek();
      if (!S.playing) lyricsCtrl.syncLyrics();
    };
    const endSeek = () => { if (!seeking) return; seeking = false; seek.classList.remove('drag'); };
    seek.addEventListener('pointerdown', (e) => { seeking = true; seek.classList.add('drag'); seek.setPointerCapture(e.pointerId); seekTo(e); });
    seek.addEventListener('pointermove', (e) => { if (seeking) seekTo(e); else updateSeekTip(seekFrac(e)); });
    seek.addEventListener('pointerup', endSeek);
    seek.addEventListener('pointercancel', endSeek);
    seek.addEventListener('lostpointercapture', endSeek);
    seek.addEventListener('keydown', (e) => {
      if (!S.dur) return;
      const delta = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : e.key === 'PageUp' ? 15 : e.key === 'PageDown' ? -15 : null;
      if (delta !== null) { e.preventDefault(); e.stopPropagation(); seekAbs(S.time + delta); }
      else if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); seekAbs(0); }
      else if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); seekAbs(S.dur); }
    });

    const setOrig = (on) => {
      if (S.orig === on) return;
      S.orig = on;
      root.classList.toggle('vt-orig', on);
      if (on) {
        audioCtrl.stopPulse();
      } else {
        try { ytmDriver.tick(); } catch {}
        clock.tickClock(true);
        lyricsCtrl.syncLyrics();
        audioCtrl.wakePulse();
      }
    };
    srcBtn.onclick = () => setOrig(true);
    backPill.onclick = () => setOrig(false);

    const syncFsBtn = (fs) => {
      root.classList.toggle('vt-fs', !!fs);
      H(bFull).h = icon(fs ? 'unfull' : 'full');
      bFull.setAttribute('aria-label', fs ? 'Sair da tela cheia (F11)' : 'Tela cheia (F11)');
      bFull.setAttribute('aria-pressed', String(!!fs));
    };
    host.onFullscreen?.(syncFsBtn);
    host.isFullscreen?.().then(syncFsBtn);
    host.onMediaCommand?.((cmd) => {
      if (cmd === 'playpause') bPlay.click();
      else if (cmd === 'next') bNext.click();
      else if (cmd === 'prev') bPrev.click();
    });

    bSearch.onclick = () => (isOpen() ? closeSearch() : openSearch());
    bLib.onclick = () => { if (isOpen() && !input.value && nav.length === 1) return closeSearch(); input.value = ''; openSearch(false); showLibrary({ nav, bumpReq, renderPanel }); };
    root.addEventListener('pointerdown', (e) => {
      if (isOpen() && !e.target.closest('.vt-panel, .vt-search, .vt-dock')) closeSearch();
      if (root.classList.contains('vt-help-open') && !e.target.closest('.vt-help, .vt-cfg')) setHelpOpen(false);
    });

    let typeT = 0;
    input.addEventListener('input', () => {
      clearTimeout(typeT);
      const q = input.value.trim();
      if (!q) return showLibrary({ nav, bumpReq, renderPanel });
      typeT = setTimeout(() => doSearch(q, { nav, bumpReq, renderPanel }), 280);
    });

    window.addEventListener('keydown', (e) => {
      if (S.orig) return;
      const inInput = e.target === input;
      const isEditable = e.target?.isContentEditable || e.target?.matches?.('input, textarea, select');
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (!inInput && !isEditable && e.key === '/')) { stop(); return openSearch(); }
      if (!inInput && !isEditable && e.key === '?') { stop(); return setHelpOpen(!root.classList.contains('vt-help-open')); }
      if (e.key === 'Escape' && root.classList.contains('vt-help-open')) { stop(); return setHelpOpen(false); }
      if (e.key === 'Escape' && root.classList.contains('vt-cfg-open')) {
        stop();
        root.classList.remove('vt-cfg-open');
        bCfgRef.btn?.classList.remove('on');
        bCfgRef.btn?.setAttribute('aria-pressed', 'false');
        return;
      }
      if (e.target?.closest?.('.vt-cfg') && /^Arrow/.test(e.key)) { e.stopImmediatePropagation(); return; }
      if (e.key === 'Escape') {
        stop();
        if (isOpen()) { if (nav.length > 1) { nav.pop(); renderPanel(); } else closeSearch(); }
        else if (S.clean) setClean(false);
        return;
      }
      if (inInput) {
        if (e.key === 'Enter') { clearTimeout(typeT); const q = input.value.trim(); if (q) doSearch(q, { nav, bumpReq, renderPanel }); }
        e.stopImmediatePropagation();
        return;
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (SP && spCtrl.spKey(e, stop)) return;
      const p = mp();
      switch (e.key) {
        case ' ': if (e.target?.closest?.('button, [role="button"]')) return; stop(); togglePlay(); break;
        case 'ArrowRight': stop(); if (cfg.editMode) editCtrl.EditDirector.onSeek(); e.shiftKey ? bNext.click() : (p?.seekTo(Math.min(S.dur, S.time + 5), true), !S.playing && setTimeout(() => lyricsCtrl.syncLyrics(), 120)); break;
        case 'ArrowLeft': stop(); if (cfg.editMode) editCtrl.EditDirector.onSeek(); e.shiftKey ? bPrev.click() : (p?.seekTo(Math.max(0, S.time - 5), true), !S.playing && setTimeout(() => lyricsCtrl.syncLyrics(), 120)); break;
        case 'ArrowUp': stop(); if (p) { p.unMute(); p.setVolume(Math.min(100, p.getVolume() + 5)); } break;
        case 'ArrowDown': stop(); if (p) p.setVolume(Math.max(0, p.getVolume() - 5)); break;
        case '[': case ']': {
          if (!S.id || isEditable) return;
          stop();
          lyricsCtrl.adjustLyricOffset(e.key === ']' ? 0.25 : -0.25, false);
          break;
        }
        case 'e': case 'E': if (isEditable) return; stop(); quickActionsRef?.toggleEdit?.(); break;
        case 'v': case 'V': if (isEditable) return; stop(); quickActionsRef?.cycleVibe?.(); break;
        case 'b': case 'B': if (isEditable) return; stop(); quickActionsRef?.toggleCamera?.(); break;
        case 'c': case 'C': if (isEditable) return; stop(); setClean(!S.clean); break;
        case 'l': case 'L': stop(); setLyr(!S.lyrOn); break;
        case 'm': case 'M': stop(); bVol.click(); break;
        case 'n': case 'N': stop(); bNext.click(); break;
        case 'p': case 'P': stop(); bPrev.click(); break;
        case 'f': case 'F': stop(); host.toggleFullscreen?.(); break;
        default: if (e.key.length === 1) e.stopImmediatePropagation();
      }
    }, true);
    for (const t of ['keyup', 'keypress']) window.addEventListener(t, (e) => { if (!S.orig) e.stopImmediatePropagation(); }, true);

    return { setLyr, openSearch, renderPanel };
  }

  return {
    H, $, $$, el, btn, fmt, host,
    root, bg, stage, card, video, glow, loginPill, queue, qList,
    titleEl, artistEl, lyrPill, fxGroup, vibePill, adPill, lyrics, lyrCol,
    srcBtn, bPrev, bPlay, bNext, bShuf, bRep, now, nowT, nowA, timeLbl,
    bLike, bLib, bSearch, bLyr, bEdit, volIn, bVol, bFull, seekFill,
    editLayer,
    toast, pulseAnim, setArt, accentFrom, setFlipped, renderQueue, resetQueueSig: () => { qSig = ''; },
    isSeeking: () => seeking, updateSeekAria, isOpen,
    setClean, cleanSyncers, setHelpOpen, nav,
    wireUiInteractions,
  };
}
