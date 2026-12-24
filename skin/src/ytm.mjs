export function createYtmDriver($, $$) {
  let _ytApp = null, _mp = null, _ytVideo = null, _bar = null, _likeRenderer = null;

  const ytApp = () => (_ytApp?.isConnected ? _ytApp : (_ytApp = $('ytmusic-app')));
  const mp = () => {
    const p = _mp?.isConnected ? _mp : (_mp = $('#movie_player'));
    return p && typeof p.getVideoData === 'function' ? p : null;
  };
  const ytVideo = () => (_ytVideo?.isConnected ? _ytVideo : (_ytVideo = $('#movie_player video') || $('video.html5-main-video')));
  const bar = () => (_bar?.isConnected ? _bar : (_bar = $('ytmusic-player-bar')));
  const ytLikeRenderer = () => {
    if (_likeRenderer?.isConnected) return _likeRenderer;
    const b = bar();
    return (_likeRenderer = b ? $('ytmusic-like-button-renderer', b) : $('ytmusic-player-bar ytmusic-like-button-renderer'));
  };
  const loggedIn = () => !!window.ytcfg?.get?.('LOGGED_IN');

  return { ytApp, mp, ytVideo, bar, ytLikeRenderer, loggedIn };
}

export function createYtmController({
  V, S, L, cfg, SP, ui, ytm, audio, lyrics, edit, toast, goRef,
}) {
  const { $, $$, root, titleEl, nowT, artistEl, nowA, loginPill, bLike, bPlay, bVol, bRep, bShuf, volIn, seekFill, timeLbl } = ui;
  const { ytApp, mp, ytVideo, bar, ytLikeRenderer, loggedIn } = ytm;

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
  if (goRef) goRef.go = go;

  const txt = (o) => (o?.runs ? o.runs.map((r) => r.text).join('') : o?.simpleText || '');
  const thumbOf = (t, min = 220) => {
    const a = t?.musicThumbnailRenderer?.thumbnail?.thumbnails || t?.croppedSquareThumbnailRenderer?.thumbnail?.thumbnails || t?.thumbnail?.thumbnails || t?.thumbnails;
    if (!a?.length) return '';
    return (a.find((x) => (x.width || 0) >= min) || a[a.length - 1]).url;
  };
  const pageType = (ep) => ep?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType || '';
  const playOverlay = (o) => o?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint;

  function findDeep(n, pred, depth = 0) {
    if (!n || typeof n !== 'object' || depth > 14) return null;
    if (pred(n)) return n;
    for (const k in n) { const r = findDeep(n[k], pred, depth + 1); if (r) return r; }
    return null;
  }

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
      return {
        title: txt(m.title), sub: txt(m.subtitle), thumb: thumbOf(m.thumbnailRenderer),
        play: playOverlay(m.thumbnailOverlay) || (nav?.watchEndpoint || nav?.watchPlaylistEndpoint ? nav : null), open,
        round: /ARTIST|USER_CHANNEL/.test(pageType(open)),
      };
    }
    if ((m = n.musicCardShelfRenderer)) {
      const nav = m.title?.runs?.[0]?.navigationEndpoint; const open = nav?.browseEndpoint ? nav : null;
      const cmd = m.buttons?.[0]?.buttonRenderer?.command;
      return {
        title: txt(m.title), sub: txt(m.subtitle), thumb: thumbOf(m.thumbnail),
        play: nav?.watchEndpoint ? nav : playOverlay(m.thumbnailOverlay) || (cmd?.watchEndpoint || cmd?.watchPlaylistEndpoint ? cmd : null), open,
        round: /ARTIST|USER_CHANNEL/.test(pageType(open)),
      };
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

  function artCandidates(md, id) {
    const srcs = (md?.artwork || []).map((a) => a.src).filter(Boolean);
    const last = srcs[srcs.length - 1] || '';
    if (/googleusercontent\.com|ggpht\.com/.test(last)) {
      return [last.replace(/=(w\d+-h\d+|s\d+)[^/]*$/, '=w1400-h1400-l95-rj'), last.replace(/=(w\d+-h\d+|s\d+)[^/]*$/, '=w800-h800-l90-rj'), last];
    }
    const th = (mp()?.getPlayerResponse?.()?.videoDetails?.thumbnail?.thumbnails || []).slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
    const yt = (n) => id && `https://i.ytimg.com/vi/${id}/${n}.jpg`;
    return [yt('maxresdefault'), th && th.width >= 1000 ? th.url : '', yt('hq720'), yt('sddefault'), th?.url, last, yt('hqdefault')];
  }

  async function readCredits(id, fields) {
    const player = mp()?.getPlayerResponse?.();
    const micro = player?.microformat?.playerMicroformatRenderer || player?.microformat?.microformatDataRenderer;
    const description = player?.videoDetails?.shortDescription || (typeof micro?.description === 'string' ? micro.description : txt(micro?.description)) || '';
    for (const line of description.split('\n')) {
      const m = line.match(/^\s*(Released on|Release date|Record label|Label|Lyricist|Composer|Producer|Gravadora|Letrista|Compositor|Produtor)\s*:\s*(.+)/i);
      if (!m) continue;
      const labels = { 'released on': 'Lançamento', 'release date': 'Lançamento', 'record label': 'Gravadora', label: 'Gravadora', lyricist: 'Letrista', composer: 'Compositor', producer: 'Produtor' };
      const label = labels[m[1].toLowerCase()] || m[1];
      fields.set(label, [fields.get(label), m[2].trim()].filter(Boolean).join(', '));
    }
    if (micro?.publishDate) fields.set('Publicação no YouTube', micro.publishDate.slice(0, 10));
    async function panel(videoId) {
      const result = await api('/next', { videoId });
      const queue = findDeep(result.contents, (n) => n.playlistPanelRenderer)?.playlistPanelRenderer;
      const entries = (queue?.contents || []).flatMap((n) => [n.playlistPanelVideoRenderer, n.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer]);
      const current = entries.find((n) => n?.videoId === videoId);
      const wrapper = queue?.contents?.map((n) => n.playlistPanelVideoWrapperRenderer)
        .find((n) => n?.primaryRenderer?.playlistPanelVideoRenderer?.videoId === videoId);
      const pair = wrapper?.counterpart?.map((n) => n.counterpartRenderer?.playlistPanelVideoRenderer)
        .find((n) => n?.longBylineText?.runs?.some((r) => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM'));
      return pair || current;
    }
    const albumTracks = { 'g1-46Nu3HxQ': 'QVG6VY-PFGk', _VRyoaNF9sk: 'e9LjL3XYoms' };
    const item = await panel(id);
    const hasAlbum = item?.longBylineText?.runs?.some((r) => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM');
    const track = !hasAlbum && albumTracks[id] ? await panel(albumTracks[id]) : item;
    const album = track?.longBylineText?.runs?.find((r) => pageType(r.navigationEndpoint) === 'MUSIC_PAGE_TYPE_ALBUM');
    const credits = findDeep(track?.menu, (n) => pageType(n) === 'MUSIC_PAGE_TYPE_TRACK_CREDITS');
    if (album) fields.set('Álbum', album.text);
    const requests = [];
    if (album) requests.push(api('/browse', album.navigationEndpoint.browseEndpoint).then((page) => {
      const header = findDeep(page.contents, (n) => n.musicResponsiveHeaderRenderer)?.musicResponsiveHeaderRenderer;
      const year = header?.subtitle?.runs?.find((r) => /^\d{4}$/.test(r.text))?.text;
      if (year && !fields.has('Lançamento')) fields.set('Ano do álbum', year);
    }));
    if (credits) requests.push(api('/browse', credits.browseEndpoint).then((page) => {
      const dialog = findDeep(page.onResponseReceivedActions, (n) => n.dismissableDialogRenderer)?.dismissableDialogRenderer;
      for (const section of dialog?.sections || []) {
        const group = section.dismissableDialogContentSectionRenderer;
        const label = txt(group?.title), value = txt(group?.subtitle).replace(/\n/g, ', ');
        if (label && value) fields.set(label, value);
      }
    }));
    await Promise.allSettled(requests);
    return fields;
  }

  function ytReadQueue() {
    const q = $('ytmusic-player-queue');
    if (!q) return [];
    const els = $$('ytmusic-player-queue-item', q).filter((e) => !e.closest('#counterpart-renderer'));
    let sel = els.findIndex((e) => e.hasAttribute('selected'));
    if (sel < 0) sel = 0;
    return els.slice(sel, sel + 14).map((e, i) => {
      const d = e.data || {};
      return {
        el: e,
        cur: i === 0 && e.hasAttribute('selected'),
        id: d.videoId || '',
        title: txt(d.title) || $('.song-title', e)?.textContent || '',
        by: (d.shortBylineText?.runs?.[0]?.text) || txt(d.longBylineText).split(' • ')[0] || '',
        thumb: thumbOf(d.thumbnail, 120) || $('img', e)?.src || '',
      };
    });
  }

  async function ytShowLibrary({ nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    nav.length = 0;
    nav.push({ title: loggedIn() ? 'Sua biblioteca' : 'Início', loading: true });
    renderPanel();
    try {
      const jobs = [api('/browse', { browseId: 'FEmusic_home' })];
      if (loggedIn()) jobs.unshift(api('/browse', { browseId: 'FEmusic_liked_playlists' }));
      const res = await Promise.allSettled(jobs);
      if (!bumpReq.isCurrent(n)) return;
      let secs = [];
      res.forEach((r, i) => {
        if (r.status !== 'fulfilled') return;
        const ps = parseSections(r.value);
        if (loggedIn() && i === 0 && ps[0] && !ps[0].title) ps[0].title = 'Playlists';
        secs = secs.concat(ps);
      });
      nav[0] = { title: loggedIn() ? 'Sua biblioteca' : 'Início', sections: secs.slice(0, 7), empty: 'Não consegui carregar. Tente buscar.' };
    } catch {
      if (!bumpReq.isCurrent(n)) return;
      nav[0] = { title: 'Início', sections: [], empty: 'Não consegui carregar. Tente buscar.' };
    }
    renderPanel();
  }

  async function ytDoSearch(q, { nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    nav.length = 0;
    nav.push({ title: '', loading: true });
    renderPanel();
    try {
      const r = await api('/search', { query: q });
      if (!bumpReq.isCurrent(n)) return;
      const secs = [];
      for (const s of parseSections(r)) {
        const rd = s.items.filter((i) => i.round), sq = s.items.filter((i) => !i.round);
        if (rd.length && sq.length) { secs.push({ title: s.title, items: sq }, { title: 'Artistas', items: rd }); }
        else secs.push(s);
      }
      nav[0] = { title: '', sections: secs, empty: 'Nada encontrado para “' + q + '”.' };
    } catch {
      if (!bumpReq.isCurrent(n)) return;
      nav[0] = { sections: [], empty: 'A busca falhou. Tente de novo.' };
    }
    renderPanel();
  }

  async function ytOpenPage(it, { nav, bumpReq, renderPanel }) {
    const n = bumpReq();
    const page = { title: it.title, loading: true, rows: true };
    nav.push(page);
    renderPanel();
    try {
      const be = it.open.browseEndpoint;
      const r = await api('/browse', { browseId: be.browseId, params: be.params });
      if (!bumpReq.isCurrent(n)) return;
      page.sections = parseSections(r);
      page.loading = false;
      const header = r.header || findDeep(r.contents, (x) => x.musicResponsiveHeaderRenderer || x.musicDetailHeaderRenderer || x.musicImmersiveHeaderRenderer);
      const pa = header && findDeep(header, (x) => (x.watchPlaylistEndpoint || x.watchEndpoint) && !x.browseEndpoint);
      page.playAll = pa
        ? (pa.watchPlaylistEndpoint ? { watchPlaylistEndpoint: pa.watchPlaylistEndpoint } : { watchEndpoint: pa.watchEndpoint })
        : it.play || page.sections[0]?.items.find((i) => i.play)?.play || null;
    } catch {
      if (!bumpReq.isCurrent(n)) return;
      page.loading = false;
      page.sections = [];
      page.empty = 'Não consegui abrir.';
    }
    renderPanel();
  }

  let tickN = 0, lastLogged = null, lastSeekW = '', lastTimeTxt = '', lastVolV = '', lastArtMeta = '', lastArtCands = [], lastPbSig = '';

  function syncHostPlayback(playing, title, artist) {
    const sig = (playing ? '1' : '0') + '|' + (title || '') + '|' + (artist || '');
    if (sig !== lastPbSig) {
      lastPbSig = sig;
      ui.host.setPlaybackState?.({ playing, title, artist });
    }
  }

  function ytTick({ spTick }) {
    tickN++;
    if (SP) return spTick(tickN);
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
    const vd = p.getVideoData() || {};
    const st = p.getPlayerState();
    const md = navigator.mediaSession?.metadata;
    const id = vd.video_id || '';
    const ad = p.classList.contains('ad-showing');
    const title = ad ? 'Anúncio' : md?.title || vd.title || '';
    const artist = ad ? 'YouTube' : md?.artist || vd.author || '';
    const mdArt = md?.artwork?.length ? md.artwork[md.artwork.length - 1]?.src || '' : '';
    const artMeta = id + '|' + title + '|' + mdArt;
    if (artMeta !== lastArtMeta) { lastArtMeta = artMeta; lastArtCands = artCandidates(md, id); }
    const cands = lastArtCands;
    const key = id + '|' + title + '|' + (cands[0] || '');
    const v = ytVideo();
    S.dur = (ad ? v?.duration : p.getDuration()) || 0;
    S.time = (ad ? v?.currentTime : p.getCurrentTime()) || 0;
    const playing = ad ? !!v && !v.paused : st === 1 || st === 3;
    const skip = ad && $$('.ytp-ad-skip-button-modern, .ytp-skip-ad-button, .ytp-ad-skip-button').find((b) => b.offsetParent);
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
    const pr = p.getPlayerResponse?.();
    S.atv = pr?.videoDetails?.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';

    if (key !== S.key && id) {
      const idChanged = id !== S.id;
      if (idChanged || ad) ui.setFlipped(false);
      S.key = key; S.id = id; S.title = title; S.artist = artist;
      titleEl.textContent = nowT.textContent = title || '—';
      artistEl.textContent = nowA.textContent = artist || '';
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
    syncHostPlayback(S.playing, S.title, S.artist);

    const hasVideo = !!(cfg.bgVideo && id && v && v.videoWidth > 0 && (ad || !S.atv));
    if (hasVideo !== S.hasVideo) { S.hasVideo = hasVideo; root.classList.toggle('vt-hasvideo', hasVideo); }
    if (id) audio.ensureCapture();
    if (hasVideo && !ad && tickN % 5 === 0) {
      const lv = p.getAvailableQualityLevels?.() || [];
      const telaH = Math.max(1080, screen.height * devicePixelRatio);
      const want = [['hd2160', 2160], ['hd1440', 1440], ['hd1080', 1080], ['hd720', 720], ['large', 480]].find(([q, h]) => h <= telaH && lv.includes(q))?.[0];
      if (S.qualityFor !== id) { S.qualityFor = id; S.qTries = 0; }
      if (want && p.getPlaybackQuality?.() !== want && S.qTries < 8) { S.qTries++; try { p.setPlaybackQualityRange(want, want); } catch {} }
    }

    if (!ui.isSeeking()) {
      const sw = (S.dur ? (S.time / S.dur) * 100 : 0).toFixed(2) + '%';
      if (sw !== lastSeekW) { lastSeekW = sw; seekFill.style.width = sw; }
      ui.updateSeekAria(S.time, S.dur);
    }
    const tl = S.dur ? ui.fmt(S.time) + ' / ' + ui.fmt(S.dur) : '';
    if (tl !== lastTimeTxt) { lastTimeTxt = tl; timeLbl.textContent = tl; }

    const vv = String(p.isMuted() ? 0 : p.getVolume());
    if (document.activeElement !== volIn && vv !== lastVolV) { lastVolV = vv; volIn.value = vv; }
    const muted = p.isMuted() || p.getVolume() === 0;
    if (muted !== V.muted) {
      const hadMuted = V.muted !== undefined;
      V.muted = muted;
      ui.H(bVol).h = ui.icon(muted ? 'mute' : 'vol');
      bVol.setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar');
      if (hadMuted) ui.pulseAnim?.(bVol, 'vt-icon-pop');
    }
    const bEl = bar();
    const rm = bEl?.getAttribute('repeat-mode') || 'NONE';
    if (rm !== V.rm) {
      const hadRm = V.rm !== undefined;
      V.rm = rm;
      ui.H(bRep).h = ui.icon(rm === 'ONE' ? 'repeat1' : 'repeat');
      bRep.classList.toggle('on', rm !== 'NONE');
      bRep.setAttribute('aria-pressed', String(rm !== 'NONE'));
      if (hadRm) ui.pulseAnim?.(bRep, 'vt-icon-pop');
    }
    const ls = ytLikeRenderer()?.getAttribute('like-status') || '';
    if (ls !== V.ls) {
      const prevLs = V.ls;
      V.ls = ls;
      ui.H(bLike).h = ui.icon(ls === 'LIKE' ? 'heartOn' : 'heart');
      bLike.classList.toggle('on', ls === 'LIKE');
      bLike.setAttribute('aria-pressed', String(ls === 'LIKE'));
      if (prevLs !== undefined && ls === 'LIKE') ui.pulseAnim?.(bLike, 'vt-heart-pop');
    }
    const sb = bEl ? $('.shuffle', bEl) : null;
    const shuf = !!(sb && (sb.getAttribute('aria-pressed') === 'true' || sb.getAttribute('aria-checked') === 'true' || sb.hasAttribute('active')));
    if (shuf !== V.shuf) { V.shuf = shuf; bShuf.classList.toggle('on', shuf); bShuf.setAttribute('aria-pressed', String(shuf)); }

    if (tickN % 3 === 0 && !S.clean && !root.classList.contains('vt-cfg-open')) ui.renderQueue();
  }

  return {
    api,
    go,
    txt,
    findDeep,
    readCredits,
    ytReadQueue,
    ytShowLibrary,
    ytDoSearch,
    ytOpenPage,
    ytTick,
  };
}
