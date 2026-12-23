import {
  MEDIDOS,
  TRACK_ART,
  EDIT_ICONS,
  WIDE_LOGOS,
  OBJECT_CAT,
  CONCEPT_VARIANTS,
  FLUENT,
  editLogo,
  fluentUrl,
} from './catalog.mjs';
import { computeLineTiming } from './lyrics-core.mjs';

export const STAGE_WORD_FX = {
  // Impacto / Clap / Drop
  clap: 'impact', claps: 'impact', drop: 'drop', drops: 'drop', boom: 'impact', bang: 'impact',
  bass: 'impact', bounce: 'impact', jump: 'impact', hit: 'impact', slam: 'impact', break: 'impact',
  pop: 'impact', clapback: 'impact', bate: 'impact', estoura: 'drop', pulsa: 'impact',
  desce: 'impact', explodir: 'drop', explosao: 'drop', pancada: 'impact', grave: 'impact',
  // Fogo / Calor
  fire: 'fire', burn: 'fire', burning: 'fire', flame: 'fire', flames: 'fire', hot: 'fire',
  lit: 'fire', blaze: 'fire', hell: 'fire', inferno: 'fire', fogo: 'fire', chama: 'fire',
  chamas: 'fire', quente: 'fire', queima: 'fire', brasa: 'fire',
  // Gelo / Diamante
  ice: 'ice', iced: 'ice', icy: 'ice', cold: 'ice', freeze: 'ice', froze: 'ice', frozen: 'ice',
  diamond: 'ice', diamonds: 'ice', vvs: 'ice', gelo: 'ice', frio: 'ice', diamante: 'ice', cristal: 'ice',
  // Dinheiro / Luxo
  million: 'wealth', millions: 'wealth', billion: 'wealth', milli: 'wealth', milly: 'wealth',
  cash: 'wealth', money: 'wealth', rich: 'wealth', bands: 'wealth', racks: 'wealth',
  gold: 'wealth', golden: 'wealth', crown: 'wealth', dinheiro: 'wealth', milhao: 'wealth',
  milhoes: 'wealth', bilhao: 'wealth', ouro: 'wealth', coroa: 'wealth', luxo: 'wealth',
  // Velocidade / Drift / Voo
  fast: 'speed', speed: 'speed', drift: 'speed', race: 'speed', turbo: 'speed', nitro: 'speed',
  jet: 'speed', fly: 'speed', flying: 'speed', sky: 'speed', lambo: 'speed', ferrari: 'speed',
  porsche: 'speed', rocket: 'speed', correr: 'speed', voar: 'speed', velocidade: 'speed', foguete: 'speed',
  // Elétrico / Trovão
  lightning: 'electric', thunder: 'electric', shock: 'electric', electric: 'electric',
  energy: 'electric', volt: 'electric', raio: 'electric', trovao: 'electric', choque: 'electric',
  energia: 'electric', relampago: 'electric',
  // Sonho / Noite / Céu
  dream: 'dream', dreams: 'dream', moon: 'dream', star: 'dream', stars: 'dream',
  night: 'dream', angel: 'dream', heaven: 'dream', sonho: 'dream', lua: 'dream',
  estrela: 'dream', estrelas: 'dream', noite: 'dream', ceu: 'dream', anjo: 'dream',
};

export function stageLine(box, idx, words, { S, cfg, L, EditNLP }) {
  const score = MEDIDOS[S.id];
  if (!cfg.editMode || cfg.lyricStyle !== 'edit' || !score?.song || !L.lines[idx]?.starts) return -1;
  const art = TRACK_ART[score.song];
  const part = art.sections.filter(([start]) => idx >= start).at(-1)[1];
  const [motion, weight] = art.motions[part];
  box.dataset.song = score.song;
  box.dataset.motion = motion;
  box.style.setProperty('--weight', weight);
  return words.findIndex((w) => EditNLP.clean(w) === art.accents[idx]);
}

export function createEditDirector({
  S, cfg, L, lyrics, lyrCol, editLayer, root, el, H, EditNLP, syncLyrics,
  getVisualStage, getVibeEngine,
}) {
  const logoState = new Map();
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const EditDirector = {
    line: undefined,
    cues: [],
    stageCues: [],
    cursor: 0,
    stageCursor: 0,
    lastT: 0,
    lastThing: 0,
    lastStageFx: 0,
    side: 0,
    pre: new Set(),
    recent: [],
    scanned: null,
    preQueue: [],
    preTimer: 0,

    clear() {
      this.line = undefined;
      this.cues = [];
      this.stageCues = [];
      this.cursor = 0;
      this.stageCursor = 0;
      editLayer.replaceChildren();
      lyrics.querySelectorAll('.vt-edit-rain').forEach((n) => n.remove());
    },
    init() {
      this.clear();
      this.scanned = null;
      this.recent = [];
      this.preQueue = [];
      clearTimeout(this.preTimer);
      this.preTimer = 0;
    },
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
      const im = new Image();
      im.crossOrigin = 'anonymous';
      if (logoState.size >= 300) logoState.delete(logoState.keys().next().value);
      im.onload = () => { im.onload = im.onerror = null; logoState.set(u, 'ok'); };
      im.onerror = () => { im.onload = im.onerror = null; logoState.set(u, 'fail'); };
      im.src = u;
    },

    drainPreload() {
      this.preTimer = 0;
      if (!this.preQueue.length || document.hidden || !cfg.editMode || cfg.editObjects === false) return;
      const batch = this.preQueue.splice(0, 4);
      for (const u of batch) this.cachePre(u);
      if (this.preQueue.length) this.preTimer = setTimeout(() => this.drainPreload(), 140);
    },

    preload() {
      if (this.scanned === L.lines) return;
      this.scanned = L.lines;
      this.preQueue = [];
      clearTimeout(this.preTimer);
      this.preTimer = 0;
      if (cfg.editObjects === false) return;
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
          if (th?.concept && CONCEPT_VARIANTS[th.concept]) {
            for (const v of CONCEPT_VARIANTS[th.concept]) enqueue(fluentUrl(v));
          }
          if (th) i += th.span - 1;
        }
      }
      this.drainPreload();
    },

    fireStageCue(kind, strength = 1) {
      if (reducedMotion() || !cfg.editMode) return;
      const now = performance.now();
      const gap = kind === 'drop' ? 1400 : 620;
      if (now - this.lastStageFx < gap) return;
      this.lastStageFx = now;
      getVibeEngine?.()?.triggerCue(kind, strength);
      getVisualStage?.()?.triggerEvent(kind, strength, 'lyrics');
    },

    syncLine(ln, idx, t) {
      if (!S.playing || document.hidden) return;
      this.preload();
      const measured = !!MEDIDOS[S.id]?.song;
      if (this.line !== ln || t < this.lastT - 0.3 || t - this.lastT > 1) {
        this.line = ln;
        this.cues = [];
        this.stageCues = [];
        this.cursor = 0;
        this.stageCursor = 0;
        const tm = ln && computeLineTiming(L.lines, idx);
        if (tm) {
          let lastCueTime = -99;
          let lastStageTime = -99;
          const cleaned = tm.words.map((w) => EditNLP.clean(w));
          const nlpOpts = measured ? { cleaned } : { cleaned, recent: this.recent };

          // Linha curta de impacto (1-2 palavras fortes como "CLAP", "DROP", "FE!N") dispara impacto real no palco!
          if (tm.words.length <= 2 && ln.s.replace(/[^\p{L}\p{N}]/gu, '').length >= 2) {
            const firstClean = cleaned[0] || '';
            const kind = STAGE_WORD_FX[firstClean] || 'impact';
            this.stageCues.push({ time: tm.at(0), kind, strength: 1.05 });
            lastStageTime = tm.at(0);
          }

          for (let i = 0; i < tm.words.length; i++) {
            const time = tm.at(i);
            const wClean = cleaned[i];
            const stKind = STAGE_WORD_FX[wClean];
            if (stKind && time - lastStageTime >= 0.7 && this.stageCues.length < 3) {
              this.stageCues.push({ time, kind: stKind, strength: stKind === 'drop' ? 1.15 : 0.92 });
              lastStageTime = time;
            }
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
      while (this.stageCursor < this.stageCues.length && this.stageCues[this.stageCursor].time <= t) {
        const sc = this.stageCues[this.stageCursor++];
        if (t - sc.time > 0.5) continue;
        this.fireStageCue(sc.kind, sc.strength);
      }
      while (this.cursor < this.cues.length && this.cues[this.cursor].time <= t) {
        const cue = this.cues[this.cursor++];
        if (t - cue.time > 0.5) continue;
        this.spawnThing(cue.thing);
      }
    },

    spawnRain() {
      if (reducedMotion()) return;
      this.fireStageCue('wealth', 1.0);
      if (cfg.editObjects === false) return;
      const now = performance.now();
      if (now - (this.lastRain || 0) < 6000) return;
      this.lastRain = now;
      const box = el('div', 'vt-edit-rain'), u = fluentUrl('bill');
      for (let i = 0; i < 20; i++) {
        const im = el('img'), far = Math.random() < 0.4;
        im.alt = '';
        im.decoding = 'async';
        im.src = u;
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
      if (th.fx === 'rain') return this.spawnRain();
      if (cfg.editObjects === false) return;
      const now = performance.now();
      const measured = !!MEDIDOS[S.id]?.song;
      if (!measured && now - this.lastThing < (th.brand ? 550 : 1800)) return;
      if (!th.slug && !th.icon) return;
      this.lastThing = now;
      if (!th.brand && th.icon) {
        this.recent.push(th.icon);
        if (this.recent.length > 5) this.recent.shift();
      }
      const lineBox = [...lyrCol.children].reverse().find((n) => !n.classList.contains('out'));
      if (!lineBox) return;
      let row = lineBox.querySelector('.vt-edit-row');
      if (!row) {
        row = el('div', 'vt-edit-row');
        const nextPreview = lineBox.querySelector('.vt-lyr-next');
        if (nextPreview) lineBox.insertBefore(row, nextPreview);
        else lineBox.append(row);
      }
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
        const u = th.icon && fluentUrl(th.icon);
        if (!u) return svg();
        const mod = FLUENT[th.icon]?.split('|')[1] || '';
        obj.className = 'vt-edit-obj img' + (mod ? ' ' + mod : '');
        obj.replaceChildren();
        const im = el('img');
        im.alt = '';
        im.decoding = 'async';
        im.onerror = svg;
        im.src = u;
        obj.append(im);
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
          const probe = new Image();
          probe.crossOrigin = 'anonymous';
          probe.onload = () => { probe.onload = probe.onerror = null; logoState.set(logoUrl, 'ok'); };
          probe.onerror = () => { probe.onload = probe.onerror = null; logoState.set(logoUrl, 'fail'); object3d(); };
          probe.src = logoUrl;
        }
      } else {
        object3d();
      }
      if (cat !== 'float' && !reducedMotion()) {
        setTimeout(() => !document.hidden && lineBox.isConnected && lineBox.animate([
          { translate: '0 0', filter: 'brightness(1)' },
          { translate: '.035em -.03em', filter: 'brightness(1.45)', offset: 0.2 },
          { translate: '-.04em .025em', offset: 0.45 },
          { translate: '.02em .015em', offset: 0.7 },
          { translate: '0 0', filter: 'brightness(1)' },
        ], { duration: 260, easing: 'ease-out' }), 210);
      }
      row.append(box);
    },
  };

  function setEditMode(on) {
    const next = !!on;
    const changed = root.classList.contains('vt-edit-on') !== next;
    root.classList.toggle('vt-edit-on', next);
    if (!changed) return;
    if (!next) {
      EditDirector.clear();
      getVisualStage?.()?.clear();
    } else {
      EditDirector.onTrackChange(S.id, S.title);
    }
    L.idx = -2;
    if (!S.playing) syncLyrics();
  }

  return { EditDirector, setEditMode };
}
