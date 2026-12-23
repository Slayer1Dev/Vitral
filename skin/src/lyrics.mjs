import { MEDIDOS, WORD_SCORE, TRACK_ART, WORD_FX } from './catalog.mjs';
import { stageLine } from './edit-director.mjs';
import {
  createLruCache,
  cleanMeta as cleanMetaPure,
  parseLrc,
  distributePlainLyrics,
  computeLineTiming,
  fetchTimeout,
} from './lyrics-core.mjs';

export function createLyricsController({
  S, cfg, root, lyrCol, el, store, toast, SP, mp, api, findDeep, txt,
  EditNLP, getEditDirector, getSpTime, getWakePulse, getVibeState,
}) {
  const L = { lines: null, idx: -1, forKey: '', offset: 0, intro: 0, source: '', pendingDurKey: '', durRetriedFor: '' };
  const lyrCache = createLruCache(32);
  const lyrMetaSyncers = [];
  const lyrSyncers = [];
  const syncLyrMeta = () => lyrMetaSyncers.forEach((fn) => fn());
  let lyrAbort = null;

  const cleanMeta = (rawTitle = S.title, rawArtist = S.artist, isAtv = S.atv) => cleanMetaPure(rawTitle, rawArtist, isAtv);

  async function measuredLyrics(score, signal) {
    const response = await fetchTimeout('https://lrclib.net/api/get/' + score.record, signal);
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
      lines.push(row.length
        ? { s, t: row[0] / 100, starts: row.slice(0, -1).map((v) => v / 100), end: row.at(-1) / 100 + .13 }
        : { s, t: Math.max(+match[1] * 60 + +match[2], lines.at(-1)?.end || 0) });
    }
    return lines.length === timings.length ? lines : [];
  }

  function showLine(idx, time) {
    for (const old of [...lyrCol.children]) {
      if (old.classList.contains('vt-lyr-next')) { old.remove(); continue; }
      if (old.classList.contains('out')) continue;
      old.classList.add('out');
      setTimeout(() => old.remove(), 420);
    }
    const tm = computeLineTiming(L.lines, idx);
    if (!tm) return;
    const { ln, words } = tm;
    const elapsed = Math.max(0, time - ln.t);
    let emph = -1, best = 4;
    words.forEach((w, i) => {
      const n = w.replace(/[^\p{L}]/gu, '').length;
      if (n >= best && words.length > 1) { best = n; emph = i; }
    });
    const len = ln.s.length;
    const isHero = words.length <= 2 && len <= 16;
    const vs = getVibeState?.();
    const box = el('div', 'vt-lyr-line v' + (idx % 4) + (isHero ? ' vt-hero-punch' : ''));
    if (vs?.sectionIntensity) box.dataset.energy = vs.sectionIntensity;
    if (isHero) box.dataset.punch = 'hero';

    const stagedAccent = stageLine(box, idx, words, { S, cfg, L, EditNLP });
    const art = TRACK_ART[MEDIDOS[S.id]?.song];
    const accent = stagedAccent >= 0 ? stagedAccent : (art?.accents ? words.findIndex((w) => EditNLP.clean(w) === art.accents[idx]) : -1);
    if (accent >= 0) emph = accent;

    const baseSize = isHero
      ? (len <= 7 ? '7.2em' : '6.1em')
      : (len < 12 ? '5.8em' : len < 22 ? '4.8em' : len < 40 ? '3.8em' : len < 64 ? '3em' : '2.4em');
    box.style.fontSize = 'calc(' + baseSize + ' * var(--lyr-k, 1))';
    box.style.setProperty('--rot', (((idx * 37) % 5) - 2) * (isHero ? 1.15 : 0.7) + 'deg');

    let fxCount = 0;
    const textWrap = el('div', 'vt-lyr-text');
    words.forEach((w, i) => {
      const isEm = i === emph || (isHero && words.length === 1);
      const s = el('span', 'vt-w' + (isEm && words.length > 1 ? ' em' : '') + (isHero ? ' hero-w' : ''), w);
      s.dataset.text = w;
      s.style.animationDelay = Math.max(0, tm.at(i) - ln.t - elapsed).toFixed(2) + 's';
      const fx = cfg.editMode && fxCount < 2 && WORD_FX[EditNLP.clean(w)];
      if (fx) {
        fxCount++;
        const inner = el('span', 'vt-fx', w);
        inner.dataset.text = w;
        s.textContent = '';
        s.append(inner);
        s.classList.add('fx-' + fx);
        inner.style.animationDelay = (parseFloat(s.style.animationDelay) + (fx === 'fumaca' ? 0.6 : 0)).toFixed(2) + 's';
      }
      textWrap.append(s, ' ');
    });
    box.append(textWrap);

    // Eco gigante cinematográfico atrás da letra em versos curtos explosivos ou drops
    if (cfg.editMode && (isHero || vs?.sectionIntensity === 'drop')) {
      const ghost = el('div', 'vt-lyr-ghost', ln.s);
      box.prepend(ghost);
    }

    // Prévia da próxima linha em fluxo normal dentro da caixa (ZERO sobreposição com qualquer tamanho de fonte!)
    if (cfg.nextLinePreview !== false && L.lines) {
      let nextLn = null;
      for (let j = idx + 1; j < L.lines.length && j <= idx + 3; j++) {
        if (L.lines[j]?.s?.trim()) { nextLn = L.lines[j]; break; }
      }
      if (nextLn && nextLn.t - ln.t <= 10) {
        const nxt = el('div', 'vt-lyr-next', nextLn.s);
        box.append(nxt);
      }
    }
    lyrCol.append(box);
  }

  function syncLyrics() {
    if (document.hidden || S.orig || !S.lyrOn || !L.lines || L.forKey !== S.key) return;
    const time = SP ? getSpTime() : mp()?.getCurrentTime();
    if (!Number.isFinite(time)) return;
    const t = time - L.intro - L.offset;
    let idx = -1;
    for (let i = 0; i < L.lines.length; i++) { if (L.lines[i].t <= t) idx = i; else break; }
    if (idx >= 0 && t >= L.lines[idx].end) idx = -1;
    if (idx !== L.idx) {
      L.idx = idx;
      showLine(idx, t);
    }
    if (cfg.editMode) getEditDirector()?.syncLine(L.lines[idx], idx, t);
  }

  function adjustLyricOffset(val, absolute = false, quiet = false) {
    if (!S.id) return 0;
    const k = 'letra-offset:' + S.id;
    const saved = store.get(k, 0);
    const base = Number.isFinite(saved) ? saved : 0;
    const next = Math.round((absolute ? val : base + val) * 100) / 100;
    L.offset = next;
    store.set(k, next);
    syncLyrics();
    syncLyrMeta();
    if (!quiet) toast('Ajuste da letra: ' + (L.offset > 0 ? '+' : '') + L.offset.toFixed(2).replace('.', ',') + ' s');
    return L.offset;
  }

  async function loadLyrics(opts = {}) {
    if (lyrAbort) { lyrAbort.abort(); lyrAbort = null; }
    const { id, key } = S;
    L.forKey = key; L.lines = null; L.idx = -1; L.intro = 0; L.source = ''; L.approx = false; L.pendingDurKey = '';
    const saved = store.get('letra-offset:' + id, 0);
    L.offset = Number.isFinite(saved) ? saved : 0;
    lyrCol.replaceChildren();
    root.classList.remove('vt-has-lyr');
    if (!id || (!SP && mp()?.classList.contains('ad-showing'))) { syncLyrMeta(); return; }
    if (opts.force) lyrCache.delete(id);
    const cached = !opts.force && lyrCache.get(id);
    if (cached && cached.lines?.some((l) => l.s.trim())) {
      L.lines = cached.lines; L.source = cached.source; L.intro = cached.intro; L.approx = cached.approx;
      root.classList.add('vt-has-lyr'); syncLyrMeta(); syncLyrics(); getWakePulse()?.();
      return;
    }

    const ac = (lyrAbort = new AbortController());
    const { title, artist } = cleanMeta();
    const score = MEDIDOS[id];
    let lines = [], source = 'YouTube Music', intro = 0, approx = false, ytmPlain = '';
    const present = () => S.key === key && L.forKey === key && !ac.signal.aborted;
    const player = !SP ? mp()?.getPlayerResponse?.() : null;
    const album = player?.videoDetails?.videoId === id && player.videoDetails.musicVideoType === 'MUSIC_VIDEO_TYPE_ATV';

    if (score?.song) {
      try { lines = await measuredLyrics(score, ac.signal); } catch {}
      if (!present()) return;
      if (lines.length) { intro = score.offset; source = 'LRCLIB · voz medida'; }
    }
    if (!SP && !lines.length && !album && player?.videoDetails?.videoId === id) {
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
        } catch {}
      }
    }
    if (!present()) return;
    if (!SP && !lines.length) try {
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
        if (!lines.length) {
          const shelf = findDeep(page.contents, (n) => n.musicDescriptionShelfRenderer)?.musicDescriptionShelfRenderer;
          ytmPlain = txt(shelf?.description).trim();
        }
      }
    } catch {}
    if (!present()) return;
    if (!lines.some((l) => l.s.trim())) {
      if (!title) { L.source = 'Sem letra encontrada'; syncLyrMeta(); return; }
      if (!(S.dur > 0)) {
        L.pendingDurKey = key;
        L.source = 'Aguardando duração…';
        syncLyrMeta();
        return;
      }
      source = 'LRCLIB';
      try {
        const primary = artist.split(/\s+(?:e|and|&|x)\s+|,\s+/i)[0] || '';
        const norm = (s) => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        const urls = [...new Set([artist, primary].filter(Boolean))].map((name) => 'search?' + new URLSearchParams({ track_name: title, artist_name: name }));
        urls.push('search?' + new URLSearchParams({ q: (primary + ' ' + title).trim() }));
        const batches = await Promise.all(urls.map(async (u) => {
          try { const r = await fetchTimeout('https://lrclib.net/api/' + u, ac.signal); return r.ok ? await r.json() : []; } catch { return []; }
        }));
        if (!present()) return;
        const seen = new Set();
        const allRecs = batches.flat().filter((x) => x && (x.syncedLyrics || x.plainLyrics) && !seen.has(x.id) && seen.add(x.id));
        const syncedRecs = allRecs.filter((x) => x.syncedLyrics && x.duration > 0);
        const nt = norm(title), na = norm(primary);
        const titleOk = (x) => { const n = norm(x.trackName); return !!n && (n === nt || n.includes(nt) || nt.includes(n)); };
        const artistOk = (x) => { const n = norm(x.artistName); return !na || (!!n && (n.includes(na) || na.includes(n))); };
        const diff = (x) => Math.abs((x.duration || S.dur) - S.dur);
        const both = syncedRecs.filter((x) => titleOk(x) && artistOk(x));
        const medido = MEDIDOS[id] && syncedRecs.find((x) => x.id === MEDIDOS[id].record);
        const rec = medido || (both.length ? both : syncedRecs.filter(titleOk)).sort((a, b) => diff(a) - diff(b))[0];
        if (rec) {
          if (medido) intro = MEDIDOS[id].offset;
          else if (diff(rec) > 3) {
            approx = true;
            source = 'LRCLIB · tempo aproximado';
            const desc = player?.videoDetails?.shortDescription || '';
            const ch = [...desc.matchAll(/^\s*(\d+):([0-5]\d)\s+(.+)$/gm)];
            if (ch.length > 1 && !+ch[0][1] && !+ch[0][2] && /^intro/i.test(ch[0][3].trim())) {
              const start = +ch[1][1] * 60 + +ch[1][2];
              if (start > 0 && Math.abs(S.dur - start - rec.duration) <= 3) { intro = start; approx = false; }
            }
          }
          lines = parseLrc(rec.syncedLyrics);
        } else {
          const plainRecs = allRecs.filter((x) => x.plainLyrics);
          const plainBoth = plainRecs.filter((x) => titleOk(x) && artistOk(x));
          const plainRec = (plainBoth.length ? plainBoth : plainRecs.filter(titleOk)).sort((a, b) => diff(a) - diff(b))[0];
          const plainText = plainRec?.plainLyrics || ytmPlain;
          if (plainText) {
            lines = distributePlainLyrics(plainText, S.dur);
            approx = true;
            source = plainRec ? 'LRCLIB · estimada' : 'YouTube Music · estimada';
          }
        }
      } catch {
        if (ytmPlain && S.dur > 0) {
          lines = distributePlainLyrics(ytmPlain, S.dur);
          approx = true;
          source = 'YouTube Music · estimada';
        }
      }
    }
    if (!present() || !lines.some((l) => l.s.trim())) {
      if (present()) { L.source = 'Sem letra encontrada'; syncLyrMeta(); }
      return;
    }
    L.lines = lines.sort((a, b) => a.t - b.t); L.source = source; L.intro = intro; L.approx = approx;
    lyrCache.set(id, { lines: L.lines, source: L.source, intro: L.intro, approx: L.approx });
    if (approx && S.lyrOn && !L.offset) toast(lines[0]?.estimated ? 'Letra estimada: ajuste o tempo com [ e ]' : 'Letra de outra versão da música: ajuste o tempo com [ e ]');
    root.classList.add('vt-has-lyr'); syncLyrMeta(); syncLyrics(); getWakePulse()?.();
  }

  return {
    L,
    cleanMeta,
    parseLrc,
    distributePlainLyrics,
    lineTiming: (idx) => computeLineTiming(L.lines, idx),
    adjustLyricOffset,
    loadLyrics,
    syncLyrics,
    syncLyrMeta,
    lyrMetaSyncers,
    lyrSyncers,
  };
}
