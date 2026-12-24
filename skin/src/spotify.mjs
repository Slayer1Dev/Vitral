export function createSpotifyController({
  V, S, L, cfg, SP, ui, audio, lyrics, edit,
}) {
  const { root, titleEl, nowT, artistEl, nowA, loginPill, srcBtn, bLike, bPlay, bNext, bPrev, bShuf, bRep, bVol, volIn, seekFill, timeLbl } = ui;

  const spQ = (id, r = document) => r.querySelector('[data-testid="' + id + '"]');
  const spNav = (path) => {
    V.spNavAt = Date.now();
    history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  };
  const spLogged = () => !!spQ('user-widget-link') || (!spQ('login-button') && !!spQ('now-playing-widget') && !spQ('signup-bar'));
  const spSetInput = (inp, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, String(v));
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const spClock = (t) => {
    const m = /(\d+):(\d\d)(?::(\d\d))?/.exec(t || '');
    return m ? (m[3] ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2]) : 0;
  };
  const spBar = () => spQ('playback-progressbar')?.querySelector('input[type=range]');
  const spUnit = (inp) => (+inp.max > 20000 ? 1000 : 1);
  const spT = { val: 0, at: 0 };

  function spTime() {
    const inp = spBar();
    const v = inp && +inp.max > 0 ? +inp.value / spUnit(inp) : spClock(spQ('playback-position')?.textContent);
    if (v !== spT.val) { spT.val = v; spT.at = performance.now(); }
    return S.playing ? v + Math.min(1.2, (performance.now() - spT.at) / 1000) : v;
  }
  const spDur = () => {
    const inp = spBar();
    return inp && +inp.max > 0 ? +inp.max / spUnit(inp) : spClock(spQ('playback-duration')?.textContent);
  };
  function spSeek(t) {
    const inp = spBar();
    if (inp && +inp.max > 0) spSetInput(inp, Math.round(t * spUnit(inp)));
  }

  const spToQueue = () => setTimeout(() => { if (spLogged()) spNav('/queue'); }, 1200);
  async function spWait(test, ms = 6000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      await new Promise((r) => setTimeout(r, 250));
      if (!spQ('loading-page') && test()) return true;
    }
    return false;
  }
  async function spPlayHref(href) {
    if (!href) return;
    spNav(href);
    await new Promise((r) => setTimeout(r, 700));
    await spWait(() => document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]'));
    document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]')?.click();
    spToQueue();
  }

  function spRow(row) {
    const a = row.querySelector('a[href*="/track/"]');
    const href = a?.getAttribute('href') || '';
    const title = a?.textContent || row.querySelector('[dir="auto"]')?.textContent || '';
    const sub = [...row.querySelectorAll('a[href*="/artist/"]')].map((x) => x.textContent).join(', ');
    const dur = [...row.querySelectorAll('[data-encore-id="text"]')].map((e) => e.textContent.trim()).find((t) => /^\d+:\d\d$/.test(t)) || '';
    return {
      title: title.trim(),
      sub,
      thumb: row.querySelector('img')?.src || '',
      dur,
      play: () => { if (row.isConnected) { (row.querySelector('button') || row).click(); spToQueue(); } else spPlayHref(href); },
    };
  }

  const SP_LINK = 'a[href*="/artist/"], a[href*="/album/"], a[href*="/playlist/"]';
  function spSections(noRows) {
    const main = document.querySelector('main');
    if (!main) return [];
    const out = [];
    for (const sec of [...main.querySelectorAll('section')].filter((x) => !x.parentElement.closest('section'))) {
      const title = sec.getAttribute('aria-label') || sec.querySelector('h2')?.textContent || '';
      if (/podcast|epis|audiol|audiobook|gêneros|genres/i.test(title)) continue;
      const items = [];
      const seen = new Set();
      for (const row of noRows ? [] : sec.querySelectorAll('[data-testid="tracklist-row"]')) {
        const it = spRow(row);
        const k = it.title + '|' + it.sub;
        if (it.title && !seen.has(k)) { seen.add(k); items.push(it); }
      }
      for (const a of sec.querySelectorAll(SP_LINK)) {
        if (a.closest('[data-testid="tracklist-row"]')) continue;
        const href = a.getAttribute('href');
        if (seen.has(href)) continue;
        const name = (a.title || a.textContent || '').trim();
        if (!name) continue;
        let card = a;
        for (let i = 0; i < 6 && card.parentElement && card !== sec && !card.querySelector('img'); i++) card = card.parentElement;
        const alone = new Set([...card.querySelectorAll(SP_LINK)].map((x) => x.getAttribute('href'))).size <= 2;
        const img = alone ? card.querySelector('img') : null;
        if (!img && !alone) continue;
        seen.add(href);
        const texts = alone ? [...card.querySelectorAll('[data-encore-id="text"]')].map((e) => e.textContent.trim()).filter((t) => t && t !== name) : [];
        const pb = alone ? card.querySelector('[data-testid="play-button"]') : null;
        items.push({
          title: name,
          sub: texts[texts.length - 1] || '',
          thumb: img?.src || '',
          round: /\/artist\//.test(href),
          open: href,
          play: pb ? () => { if (pb.isConnected) { pb.click(); spToQueue(); } else spPlayHref(href); } : null,
        });
      }
      if (items.length) out.push({ title, items });
    }
    return out;
  }

  async function spSearch(q, { nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    nav.length = 0;
    nav.push({ title: '', loading: true });
    renderPanel();
    spNav('/search/' + encodeURIComponent(q));
    await new Promise((r) => setTimeout(r, 900));
    await spWait(() => location.pathname.includes('/search/') && document.querySelector('main [data-testid="tracklist-row"], main [data-testid="top-result-card"]'));
    await new Promise((r) => setTimeout(r, 400));
    if (!bumpReq.isCurrent(n)) return;
    nav[0] = { title: '', sections: spSections(), empty: 'Nada encontrado para “' + q + '”.' };
    renderPanel();
  }

  async function spLibrary({ nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    nav.length = 0;
    nav.push({ title: 'Início', loading: true });
    renderPanel();
    spNav('/');
    await new Promise((r) => setTimeout(r, 900));
    await spWait(() => document.querySelector('main section a[href*="/album/"], main section a[href*="/playlist/"], main section a[href*="/artist/"]'));
    if (!bumpReq.isCurrent(n)) return;
    const secs = spSections().slice(0, 7);
    if (spLogged()) secs.unshift({ title: 'Sua biblioteca', items: [{ title: 'Músicas Curtidas', sub: 'Playlist', thumb: '', open: '/collection/tracks' }] });
    nav[0] = { title: spLogged() ? 'Sua biblioteca' : 'Início', sections: secs, empty: 'Não consegui carregar. Tente buscar.' };
    renderPanel();
  }

  async function spPage(it, { nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    const page = { title: it.title, loading: true, rows: true };
    nav.push(page);
    renderPanel();
    spNav(it.open);
    await new Promise((r) => setTimeout(r, 900));
    await spWait(() => document.querySelector('main [data-testid="tracklist-row"]'));
    if (!bumpReq.isCurrent(n)) return;
    const secs = spSections(true);
    const rows = [...document.querySelectorAll('main [data-testid="tracklist-row"]')].map(spRow).filter((i) => i.title);
    const capa = document.querySelector('main [data-testid="entity-image"] img, main [data-testid="cover-art-image"], main img')?.src || '';
    rows.forEach((r) => { if (!r.thumb) r.thumb = capa; });
    if (rows.length) secs.unshift({ title: '', items: rows });
    page.sections = secs;
    page.loading = false;
    const pa = document.querySelector('main [data-testid="action-bar-row"] [data-testid="play-button"]');
    page.playAll = pa ? () => { if (pa.isConnected) { pa.click(); spToQueue(); } else spPlayHref(it.open); } : null;
    renderPanel();
  }

  function spQueue() {
    if (!/\/queue$/.test(location.pathname)) return V.spQueueCache || [];
    const rows = [...document.querySelectorAll('main [data-testid="tracklist-row"]')].slice(0, 14);
    return (V.spQueueCache = rows.map((row, i) => {
      const it = spRow(row);
      return { el: row, cur: i === 0, id: it.title + '|' + it.sub, title: it.title, by: it.sub, thumb: it.thumb, play: it.play };
    }));
  }

  let lastLogged = null, lastSeekW = '', lastTimeTxt = '', lastVolV = '';

  function spTick(tickN) {
    if (document.hidden || S.orig) return;
    const logged = spLogged();
    if (logged !== lastLogged) {
      lastLogged = logged;
      loginPill.style.display = logged ? 'none' : '';
      bLike.style.display = logged ? '' : 'none';
    }
    const md = navigator.mediaSession?.metadata;
    const w = spQ('now-playing-widget') || document;
    const title = (md?.title || spQ('context-item-info-title', w)?.textContent || '').trim();
    const artist = (md?.artist || spQ('context-item-info-subtitles', w)?.textContent || '').trim();
    const big = (u) => u.replace(/ab67616d0000(1e02|4851)/, 'ab67616d0000b273');
    const arts = [...(md?.artwork || []).map((a) => a.src), spQ('cover-art-image', w)?.src].filter(Boolean);
    const cands = [...arts.map(big), ...arts];
    const id = title ? title + ' — ' + artist : '';
    const key = id + '|' + (cands[0] || '');
    const state = navigator.mediaSession?.playbackState;
    const playing = !!id && (state === 'playing' || (state !== 'paused' && /paus/i.test(spQ('control-button-playpause')?.getAttribute('aria-label') || '')));
    if (playing !== S.playing) {
      const hadState = tickN > 2;
      S.playing = playing;
      root.classList.toggle('vt-playing', playing);
      ui.H(bPlay).h = ui.icon(playing ? 'pause' : 'play');
      bPlay.setAttribute('aria-label', playing ? 'Pausar' : 'Tocar');
      if (hadState) ui.pulseAnim?.(bPlay, 'vt-icon-pop');
      if (cfg.editMode) edit.EditDirector.onPlayPause(playing);
      if (playing) audio.wakePulse();
    }
    S.atv = true;
    S.dur = spDur();
    S.time = spTime();
    if (key !== S.key && id) {
      const idChanged = id !== S.id;
      S.key = key; S.id = id; S.title = title; S.artist = artist;
      titleEl.textContent = nowT.textContent = title;
      artistEl.textContent = nowA.textContent = artist;
      if (idChanged) ui.pulseAnim?.(ui.now, 'vt-now-swap');
      ui.setArt(cands);
      if (idChanged) {
        L.lines = null; L.source = ''; L.pendingDurKey = ''; L.durRetriedFor = '';
        ui.lyrCol.replaceChildren(); root.classList.remove('vt-has-lyr'); lyrics.syncLyrMeta();
      }
      clearTimeout(V.lyrT);
      V.lyrT = setTimeout(() => lyrics.loadLyrics(), 900);
      ui.resetQueueSig();
      audio.onTrackChange(title, artist);
      if (cfg.editMode) edit.EditDirector.onTrackChange(id, title);
    } else if (S.dur > 0 && L.pendingDurKey === S.key && L.durRetriedFor !== S.key) {
      L.pendingDurKey = '';
      L.durRetriedFor = S.key;
      lyrics.loadLyrics();
    }
    if (S.hasVideo) { S.hasVideo = false; root.classList.remove('vt-hasvideo'); }
    if (!ui.isSeeking()) {
      const sw = (S.dur ? (S.time / S.dur) * 100 : 0).toFixed(2) + '%';
      if (sw !== lastSeekW) { lastSeekW = sw; seekFill.style.width = sw; }
      ui.updateSeekAria(S.time, S.dur);
    }
    const tl = S.dur ? ui.fmt(S.time) + ' / ' + ui.fmt(S.dur) : '';
    if (tl !== lastTimeTxt) { lastTimeTxt = tl; timeLbl.textContent = tl; }
    const vin = spQ('volume-bar')?.querySelector('input[type=range]');
    if (vin && document.activeElement !== volIn) {
      const vv = String(+vin.value * 100);
      if (vv !== lastVolV) { lastVolV = vv; volIn.value = vv; }
    }
    const muted = !!vin && +vin.value === 0;
    if (muted !== V.muted) { V.muted = muted; ui.H(bVol).h = ui.icon(muted ? 'mute' : 'vol'); bVol.setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar'); }
    const rc = spQ('control-button-repeat')?.getAttribute('aria-checked');
    const rm = rc === 'mixed' ? 'ONE' : rc === 'true' ? 'ALL' : 'NONE';
    if (rm !== V.rm) { V.rm = rm; ui.H(bRep).h = ui.icon(rm === 'ONE' ? 'repeat1' : 'repeat'); bRep.classList.toggle('on', rm !== 'NONE'); bRep.setAttribute('aria-pressed', String(rm !== 'NONE')); }
    const shuf = spQ('control-button-shuffle')?.getAttribute('aria-checked') === 'true';
    if (shuf !== V.shuf) { V.shuf = shuf; bShuf.classList.toggle('on', shuf); bShuf.setAttribute('aria-pressed', String(shuf)); }
    const ls = spQ('now-playing-widget')?.querySelector('button[aria-checked]')?.getAttribute('aria-checked') === 'true' ? 'LIKE' : '';
    if (ls !== V.ls) { V.ls = ls; ui.H(bLike).h = ui.icon(ls === 'LIKE' ? 'heartOn' : 'heart'); bLike.classList.toggle('on', ls === 'LIKE'); bLike.setAttribute('aria-pressed', String(ls === 'LIKE')); }
    if (tickN % 3 === 0) ui.renderQueue();
    if (logged && id && !ui.isOpen() && !S.orig && !root.classList.contains('vt-cfg-open') && !/\/queue$/.test(location.pathname) &&
      Date.now() - (V.spNavAt || 0) > 6000 && Date.now() - (V.lastUserActAt || 0) > 5000) {
      spNav('/queue');
    }
  }

  function spKey(e, stop) {
    switch (e.key) {
      case ' ': if (e.target?.closest?.('button, [role="button"]')) return false; stop(); bPlay.click(); return true;
      case 'ArrowRight': stop(); if (cfg.editMode) edit.EditDirector.onSeek(); e.shiftKey ? bNext.click() : (spSeek(Math.min(S.dur, S.time + 5)), !S.playing && setTimeout(() => lyrics.syncLyrics(), 120)); return true;
      case 'ArrowLeft': stop(); if (cfg.editMode) edit.EditDirector.onSeek(); e.shiftKey ? bPrev.click() : (spSeek(Math.max(0, S.time - 5)), !S.playing && setTimeout(() => lyrics.syncLyrics(), 120)); return true;
      case 'ArrowUp': stop(); volIn.value = Math.min(100, +volIn.value + 5); volIn.oninput(); return true;
      case 'ArrowDown': stop(); volIn.value = Math.max(0, +volIn.value - 5); volIn.oninput(); return true;
    }
    return false;
  }

  function wireSpotifyControls() {
    if (!SP) return;
    const click = (id) => spQ(id)?.click();
    bPlay.onclick = () => click('control-button-playpause');
    bNext.onclick = () => click('control-button-skip-forward');
    bPrev.onclick = () => click('control-button-skip-back');
    bShuf.onclick = () => { click('control-button-shuffle'); ui.resetQueueSig(); };
    bRep.onclick = () => click('control-button-repeat');
    bLike.onclick = () => spQ('now-playing-widget')?.querySelector('button[aria-checked]')?.click();
    bVol.onclick = () => click('volume-bar-toggle-mute-button');
    volIn.oninput = () => { const i = spQ('volume-bar')?.querySelector('input[type=range]'); if (i) spSetInput(i, +volIn.value / 100); };
    loginPill.lastChild.textContent = 'Entrar no Spotify';
    loginPill.onclick = () => { const b = spQ('login-button'); if (b) b.click(); else location.href = 'https://accounts.spotify.com/login'; };
    srcBtn.style.background = 'radial-gradient(circle at 30% 25%, #6dffa6, #1ed760 60%, #12a347)';
    srcBtn.style.boxShadow = '0 .15em .5em rgba(30,215,96,.45), inset 0 0 0 .5px rgba(255,255,255,.4)';
    srcBtn.title = 'Abrir o Spotify original';
    srcBtn.setAttribute('aria-label', srcBtn.title);
  }

  return {
    spTime,
    spSeek,
    spSearch,
    spLibrary,
    spPage,
    spQueue,
    spTick,
    spKey,
    wireSpotifyControls,
  };
}
