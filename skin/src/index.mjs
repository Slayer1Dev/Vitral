import { APP_VERSION } from './version.mjs';
import { CFG_DEF, createStore } from './config.mjs';
import { icon } from './icons.mjs';
import { MEDIDOS } from './catalog.mjs';
import { createEditNLP } from './edit-nlp.mjs';
import { createGlassSystem, createClockController } from './glass-dom.mjs';
import { createDomHelpers, createUiShell } from './ui-shell.mjs';
import { createVisualStage } from './visual-stage.mjs';
import { createAudioController } from './audio.mjs';
import { createEditDirector } from './edit-director.mjs';
import { createLyricsController } from './lyrics.mjs';
import { createYtmDriver, createYtmController } from './ytm.mjs';
import { createSpotifyController } from './spotify.mjs';
import { createSettingsPanel } from './ui-settings.mjs';

// Vitral 2.0 — interface liquid glass + Cena Viva injetada em music.youtube.com e open.spotify.com.
(() => {
  if (window.__vitral) return;
  const host = window.vitralHost || {};
  const V = (window.__vitral = { v: 2, version: host.version || APP_VERSION });
  const SP = location.hostname === 'open.spotify.com';
  const store = createStore();
  const savedCfg = store.get('cfg', {});
  const cfg = Object.assign({}, CFG_DEF, savedCfg);
  if (!Array.isArray(cfg.eq) || cfg.eq.length !== 10) cfg.eq = [...CFG_DEF.eq];
  // Migração suave de v1.x -> v2.0: ativa Cena Viva & Edit 2.0 na primeira abertura da v2
  if (store.get('v2-migrated', false) !== true) {
    if (savedCfg && savedCfg.editMode === false) cfg.editMode = true;
    if (savedCfg && savedCfg.glowFx === 'pulso') cfg.glowFx = 'palco';
    store.set('v2-migrated', true);
    store.set('cfg', cfg);
  }

  const S = {
    id: '', key: '', title: '', artist: '', art: '',
    playing: false, hasVideo: false, dur: 0, time: 0, atv: false, qualityFor: '',
    lyrOn: store.get('letra', true), orig: false, clean: false,
  };

  const dom = createDomHelpers();
  const glass = createGlassSystem(document);
  const clock = createClockController({
    el: dom.el, NS: glass.NS, defs: glass.defs, glassList: glass.glassList, GT: glass.GT, S, cfg,
  });

  const onAccentApplyRef = { applyAccent: null };
  const ui = createUiShell({
    V, S, cfg, SP, host, glass: glass.glass, defs: glass.defs, clock, dom, onAccentApplyRef,
  });
  ui.icon = icon;

  const visualStage = createVisualStage({
    root: ui.root,
    bg: ui.bg,
    stage: ui.stage,
    card: ui.card,
    glow: ui.glow,
    lyrics: ui.lyrics,
    editLayer: ui.editLayer,
    el: dom.el,
    cfg,
    S,
    glassBuilds: glass.glassBuilds,
    glassRO: glass.glassRO,
  });

  const ytmBase = createYtmDriver(dom.$, dom.$$);
  const EditNLP = createEditNLP({ isMeasuredTrack: () => !!MEDIDOS[S.id]?.song });

  const refs = { lyrics: null, edit: null, audio: null, ytm: null, sp: null, settings: null };

  const audio = createAudioController({
    V, S, cfg,
    getL: () => refs.lyrics?.L,
    SP,
    root: ui.root, video: ui.video, glow: ui.glow, lyrics: ui.lyrics, el: dom.el,
    ytVideo: ytmBase.ytVideo, mp: ytmBase.mp, toast: ui.toast,
    accentFrom: ui.accentFrom,
    glassBuilds: glass.glassBuilds, glassRO: glass.glassRO,
    getSyncLyrics: () => refs.lyrics?.syncLyrics(),
    getTick: () => refs.ytm?.tick(),
    getTickClock: (force) => clock.tickClock(force),
    getVisualStage: () => visualStage,
    onVibeChange: (vs) => refs.settings?.syncVibeReadout?.(vs),
  });
  refs.audio = audio;

  const goRef = { go: () => {} };
  const apiProxy = (path, body) => refs.ytm.api(path, body);
  const findDeepProxy = (n, pred) => refs.ytm.findDeep(n, pred);
  const txtProxy = (o) => refs.ytm.txt(o);

  const lyricsCtrl = createLyricsController({
    S, cfg, root: ui.root, lyrCol: ui.lyrCol, el: dom.el, store, toast: ui.toast, SP,
    mp: ytmBase.mp, api: apiProxy, findDeep: findDeepProxy, txt: txtProxy,
    EditNLP,
    getEditDirector: () => refs.edit?.EditDirector,
    getSpTime: () => refs.sp?.spTime() ?? 0,
    getWakePulse: () => audio.wakePulse,
    getVibeState: () => audio.vibeEngine.state,
  });
  refs.lyrics = lyricsCtrl;

  const editCtrl = createEditDirector({
    S, cfg, L: lyricsCtrl.L, lyrics: ui.lyrics, lyrCol: ui.lyrCol, editLayer: ui.editLayer,
    root: ui.root, el: dom.el, H: dom.H, EditNLP, syncLyrics: lyricsCtrl.syncLyrics,
    getVisualStage: () => visualStage,
    getVibeEngine: () => audio.vibeEngine,
  });
  refs.edit = editCtrl;

  const ytmCtrl = createYtmController({
    V, S, L: lyricsCtrl.L, cfg, SP, ui, ytm: ytmBase, audio, lyrics: lyricsCtrl, edit: editCtrl, toast: ui.toast, goRef,
  });
  refs.ytm = { ...ytmBase, ...ytmCtrl, tick: () => ytmCtrl.ytTick({ spTick: spCtrl.spTick }) };

  const spCtrl = createSpotifyController({
    V, S, L: lyricsCtrl.L, cfg, SP, ui, audio, lyrics: lyricsCtrl, edit: editCtrl,
  });
  refs.sp = spCtrl;

  const bCfgRef = { btn: null };
  const quickActionsRef = { toggleEdit: null, cycleVibe: null, toggleCamera: null };
  const actions = ui.wireUiInteractions({
    ytmDriver: refs.ytm,
    audioCtrl: audio,
    lyricsCtrl,
    editCtrl,
    spCtrl,
    showLibrary: SP ? spCtrl.spLibrary : ytmCtrl.ytShowLibrary,
    doSearch: SP ? spCtrl.spSearch : ytmCtrl.ytDoSearch,
    openPage: SP ? spCtrl.spPage : ytmCtrl.ytOpenPage,
    bCfgRef,
    quickActionsRef,
  });

  if (SP) spCtrl.wireSpotifyControls();

  const SOURCES = {
    ytmusic: {
      name: 'YouTube Music', host: 'music.youtube.com', ready: true,
      play: () => ytmBase.mp()?.playVideo(), pause: () => ytmBase.mp()?.pauseVideo(),
      next: () => ui.bNext.click(), prev: () => ui.bPrev.click(),
      seek: (t) => ytmBase.mp()?.seekTo(t, true), setVolume: (v) => ytmBase.mp()?.setVolume(v),
      state: () => S, queue: ytmCtrl.ytReadQueue,
      search: (q) => ytmCtrl.api('/search', { query: q }), open: ytmCtrl.go,
    },
    spotify: { name: 'Spotify', host: 'open.spotify.com', ready: true },
  };

  const settings = createSettingsPanel({
    V, S, cfg, SP, host, ui, glass, clock, audio, lyrics: lyricsCtrl, edit: editCtrl, visualStage,
    SOURCES, saveCfg: () => store.set('cfg', cfg), setLyr: actions.setLyr,
  });
  refs.settings = settings;
  bCfgRef.btn = settings.bCfg;
  Object.assign(quickActionsRef, settings.quickActions);
  onAccentApplyRef.applyAccent = settings.applyAccent;

  clock.tickClock(true);
  setInterval(clock.tickClock, 5000);
  setInterval(() => {
    try { refs.ytm.tick(); }
    catch (e) { if (V.err !== String(e)) console.error('[vitral] tick', e); V.err = String(e.stack || e); }
  }, 400);

  setTimeout(() => {
    if (!S.id && location.pathname !== '/watch' && !new URLSearchParams(location.search).has('v') && (SP || ytmBase.ytApp()?.networkManager)) {
      actions.openSearch(false);
    }
  }, 2500);

  if (!ui.qList.children.length) ui.queue.style.opacity = 0;
  settings.applyCfg();
  audio.wakePulse();

  V.state = S;
  V.nav = ui.nav;
  V.L = lyricsCtrl.L;
  V.cfg = cfg;
  V.sources = SOURCES;
  V.EQ = audio.EQ;
  V.edit = editCtrl.EditDirector;
  V.nlp = EditNLP;
  V.vibe = audio.vibeEngine.state;
  V.stage = visualStage;
  V.cleanMeta = lyricsCtrl.cleanMeta;
  V.parseLrc = lyricsCtrl.parseLrc;
  V.distributePlainLyrics = lyricsCtrl.distributePlainLyrics;
  V.adjustLyricOffset = lyricsCtrl.adjustLyricOffset;
  V.setClean = ui.setClean;
  V.setHelpOpen = ui.setHelpOpen;
})();
