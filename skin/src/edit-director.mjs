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

export function createEditDirector({ S, cfg, L, lyrics, lyrCol, editLayer, root, el, H, EditNLP, syncLyrics }) {
  const logoState = new Map();
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const EditDirector = {
    line: undefined,
    cues: [],
    cursor: 0,
    lastT: 0,
    lastThing: 0,
    side: 0,
    pre: new Set(),
    recent: [],
    scanned: null,
    preQueue: [],
    preTimer: 0,

    clear() {
      this.line = undefined;
      this.cues = [];
      this.cursor = 0;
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
      if (!this.preQueue.length || document.hidden || !cfg.editMode) return;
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

    syncLine(ln, idx, t) {
      if (!S.playing || document.hidden) return;
      this.preload();
      const measured = !!MEDIDOS[S.id]?.song;
      if (this.line !== ln || t < this.lastT - 0.3 || t - this.lastT > 1) {
        this.line = ln;
        this.cues = [];
        this.cursor = 0;
        const tm = ln && computeLineTiming(L.lines, idx);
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
      const lineBox = [...lyrCol.children].reverse().find((n) => !n.classList.contains('out'));
      if (!lineBox) return;
      let row = lineBox.querySelector('.vt-edit-row');
      if (!row) { row = el('div', 'vt-edit-row'); lineBox.append(row); }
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
    if (root.classList.contains('vt-edit-on') === on) return;
    root.classList.toggle('vt-edit-on', !!on);
    if (!on) EditDirector.clear();
    else EditDirector.onTrackChange(S.id, S.title);
    L.idx = -2;
    if (!S.playing) syncLyrics();
  }

  return { EditDirector, setEditMode };
}
