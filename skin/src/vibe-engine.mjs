// Vitral 2.0 — Motor de Vibe & DSP em tempo real (5 bandas, detecção de kick/snare/drop, BPM e vibe da faixa).

export const VIBES = {
  auto: {
    id: 'auto', label: 'Auto (Vibe)', badge: 'AUTO',
    accent2: [120, 200, 255], bpmPrior: 120,
    motion: 1.0, camera: 1.0, grain: 0.12, bars: 0.2,
  },
  hype: {
    id: 'hype', label: 'Hype / Trap', badge: 'HYPE',
    accent2: [155, 205, 255], bpmPrior: 140,
    motion: 1.28, camera: 1.25, grain: 0.14, bars: 0.35,
  },
  neon: {
    id: 'neon', label: 'Club / Neon', badge: 'NEON',
    accent2: [0, 232, 255], bpmPrior: 128,
    motion: 1.22, camera: 1.1, grain: 0.06, bars: 0.0,
  },
  cinema: {
    id: 'cinema', label: 'Cinema / Noir', badge: 'CINEMA',
    accent2: [255, 194, 112], bpmPrior: 92,
    motion: 0.72, camera: 0.55, grain: 0.24, bars: 1.0,
  },
  drift: {
    id: 'drift', label: 'Phonk / Drift', badge: 'DRIFT',
    accent2: [188, 66, 255], bpmPrior: 152,
    motion: 1.45, camera: 1.42, grain: 0.30, bars: 0.52,
  },
  chill: {
    id: 'chill', label: 'Sonho / Chill', badge: 'CHILL',
    accent2: [120, 215, 255], bpmPrior: 86,
    motion: 0.54, camera: 0.32, grain: 0.08, bars: 0.0,
  },
};

export const VIBE_LIST = ['auto', 'hype', 'neon', 'cinema', 'drift', 'chill'];

const RE_DRIFT = /\b(phonk|drift|cowbell|memphis|slaughter|kordhell|dvrst|interworld|lxst|playaphonk|montagem|automotivo|mandelao|megafunk|bruxaria|hyperpop|sped\s*up|rage)\b/i;
const RE_HYPE = /\b(don\s*toliver|travis\s*scott|playboi\s*carti|metro\s*boomin|future|21\s*savage|yeat|ken\s*carson|destroy\s*lonely|lil\s*uzi|gunna|young\s*thug|asap\s*rocky|a\$ap|kendrick|drake|kanye|matue|matuê|teto|wiu|brandao|veigh|kayblack|mc\s+\w+|orochi|ret|tz\s*da\s*coronel|baco|djonga|trap|drill|freestyle|cypher|100,000,000|fe!n|carnival|sicko|goosebumps|franchise|helicopter|type\s*shit|not\s*like\s*us)\b/i;
const RE_NEON = /\b(daft\s*punk|the\s*weeknd|calvin\s*harris|fred\s*again|skrillex|alok|vintage\s*culture|anyma|rufus|disclosure|kavinsky|gesaffelstein|justice|charli\s*xcx|dua\s*lipa|electronic|techno|house|rave|club|remix|vip\s*mix|synthwave|cyber|laser|neon|disco|dance)\b/i;
const RE_CINEMA = /\b(hans\s*zimmer|ludwig\s*goransson|lana\s*del\s*rey|frank\s*ocean|billie\s*eilish|radiohead|cigarettes\s*after\s*sex|the\s*neighbourhood|arctic\s*monkeys|tame\s*impala|joji|sza|brent\s*faiyaz|daniel\s*caesar|soundtrack|ost|score|orchestra|symphony|noir|cinema|interlude|overture|requiem)\b/i;
const RE_CHILL = /\b(lo-?fi|lofi|chill|ambient|acoustic|ac[uú]stico|piano|sleep|study|rain|bossa|mpb|dream|velvet|soft|unplugged|slowed|reverb|clairo|men\s*i\s*trust|mac\s*demarco|nujabes)\b/i;

export function classifyTrackVibe(title = '', artist = '') {
  const txt = `${artist} ${title}`.trim();
  if (!txt) return 'hype';
  if (RE_DRIFT.test(txt)) return 'drift';
  if (RE_HYPE.test(txt)) return 'hype';
  if (RE_NEON.test(txt)) return 'neon';
  if (RE_CINEMA.test(txt)) return 'cinema';
  if (RE_CHILL.test(txt)) return 'chill';
  return 'hype';
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createVibeEngine() {
  const state = {
    sub: 0,
    bass: 0,
    mid: 0,
    high: 0,
    air: 0,
    energy: 0,
    flux: 0,
    beat: 0,
    kickHit: 0,
    snareHit: 0,
    isKick: false,
    isSnare: false,
    drop: 0,
    isDropStart: false,
    bpm: 124,
    phase: 0,
    activeVibe: 'hype',
    priorVibe: 'hype',
    sectionIntensity: 'groove',
    signal: 0,
    cueFlash: 0,
    cueKind: '',
  };

  let prevSpec = null;
  const bassHist = new Float32Array(44);
  const midHist = new Float32Array(44);
  const energyHist = new Float32Array(72);
  let histIdx = 0;
  let energyIdx = 0;
  let lastKickAt = -99999;
  let lastSnareAt = -99999;
  let lastDropAt = -99999;
  let lastVibeSwitchAt = -99999;
  let lastFrameAt = 0;
  let quietAccum = 0;
  const onsetGaps = [];

  function resetTrack(title = '', artist = '') {
    state.priorVibe = classifyTrackVibe(title, artist);
    state.activeVibe = state.priorVibe;
    state.bpm = VIBES[state.priorVibe]?.bpmPrior || 124;
    state.drop = 0;
    state.isDropStart = false;
    state.kickHit = 0;
    state.snareHit = 0;
    state.beat = 0;
    state.cueFlash = 0;
    state.cueKind = '';
    bassHist.fill(0);
    midHist.fill(0);
    energyHist.fill(0);
    histIdx = 0;
    energyIdx = 0;
    onsetGaps.length = 0;
    quietAccum = 0;
    lastKickAt = -99999;
    lastSnareAt = -99999;
    lastDropAt = -99999;
    lastVibeSwitchAt = -99999;
    prevSpec = null;
  }

  function triggerCue(kind = 'impact', strength = 1) {
    const s = clamp01(strength);
    state.cueKind = kind;
    state.cueFlash = Math.max(state.cueFlash, s);
    if (kind === 'impact' || kind === 'drop') {
      state.kickHit = Math.max(state.kickHit, s * 0.95);
      state.beat = Math.max(state.beat, s * 0.9);
    }
    if (kind === 'drop') {
      state.drop = Math.max(state.drop, s);
    }
  }

  function bandAvg(freq, from, to) {
    const end = Math.min(freq.length - 1, to);
    if (end < from) return 0;
    let sum = 0;
    for (let i = from; i <= end; i++) sum += freq[i];
    return sum / ((end - from + 1) * 255);
  }

  function arrayMean(arr) {
    let s = 0;
    for (let i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }

  function recordKickBpm(nowMs) {
    if (lastKickAt > 0) {
      const gap = nowMs - lastKickAt;
      if (gap >= 290 && gap <= 920) {
        onsetGaps.push(gap);
        if (onsetGaps.length > 12) onsetGaps.shift();
        if (onsetGaps.length >= 4) {
          const sorted = [...onsetGaps].sort((a, b) => a - b);
          const med = sorted[Math.floor(sorted.length / 2)];
          let est = 60000 / med;
          if (est < 74) est *= 2;
          if (est > 182) est /= 2;
          state.bpm = Math.round(state.bpm * 0.84 + est * 0.16);
        }
      }
    }
    lastKickAt = nowMs;
  }

  function update(freq, nowMs = performance.now(), opts = {}) {
    const { playing = false, forcedVibe = 'auto', synthetic = false } = opts;
    const dt = lastFrameAt ? Math.min(0.08, Math.max(0.004, (nowMs - lastFrameAt) / 1000)) : 0.016;
    lastFrameAt = nowMs;

    state.isKick = false;
    state.isSnare = false;
    state.isDropStart = false;
    state.cueFlash = Math.max(0, state.cueFlash - dt * 2.4);

    if (!playing) {
      const decay = Math.pow(0.04, dt);
      state.sub *= decay;
      state.bass *= decay;
      state.mid *= decay;
      state.high *= decay;
      state.air *= decay;
      state.energy *= decay;
      state.flux *= decay;
      state.beat = state.beat < 0.002 ? 0 : state.beat * decay;
      state.kickHit *= decay;
      state.snareHit *= decay;
      state.drop = Math.max(0, state.drop - dt * 0.8);
      state.signal = state.beat * 0.5;
      state.sectionIntensity = 'calm';
      if (forcedVibe && forcedVibe !== 'auto' && VIBES[forcedVibe]) state.activeVibe = forcedVibe;
      return state;
    }

    const beatSec = 60 / Math.max(68, Math.min(185, state.bpm || 120));
    const prevPhase = state.phase;
    state.phase = (state.phase + dt / beatSec) % 1;

    let rawSub = 0, rawBass = 0, rawMid = 0, rawHigh = 0, rawAir = 0, rawFlux = 0;

    if (freq && freq.length >= 32 && !synthetic) {
      // fftSize=256 (128 bins @ 44.1/48kHz -> ~187Hz/bin) ou fftSize=512 (256 bins -> ~93Hz/bin)
      const scale = freq.length / 128;
      const bi = (n) => Math.max(1, Math.min(freq.length - 1, Math.round(n * scale)));
      rawSub = bandAvg(freq, 1, bi(2));
      rawBass = bandAvg(freq, 1, bi(6));
      rawMid = bandAvg(freq, bi(6), bi(24));
      rawHigh = bandAvg(freq, bi(24), bi(62));
      rawAir = bandAvg(freq, bi(62), freq.length - 1);

      if (!prevSpec || prevSpec.length !== freq.length) {
        prevSpec = new Uint8Array(freq.length);
      } else {
        let posFlux = 0;
        const limit = Math.min(freq.length, bi(68));
        for (let i = 1; i < limit; i++) {
          const d = freq[i] - prevSpec[i];
          if (d > 4) posFlux += d;
        }
        rawFlux = clamp01(posFlux / (limit * 42));
      }
      prevSpec.set(freq);
    } else {
      // Modo sintético (Spotify Web / fallback sem Web Audio): groove orgânico travado no BPM da vibe.
      const p = state.phase;
      const kickEnv = Math.pow(Math.max(0, 1 - p * 4.2), 2.2);
      const snareEnv = Math.pow(Math.max(0, 1 - Math.abs(p - 0.5) * 6.5), 2.4);
      const sway = 0.5 + 0.5 * Math.sin(nowMs * 0.0014);
      const vib = VIBES[forcedVibe !== 'auto' ? forcedVibe : state.priorVibe] || VIBES.hype;
      const lvl = 0.34 + vib.motion * 0.24;
      rawSub = clamp01(kickEnv * lvl * 1.15);
      rawBass = clamp01((kickEnv * 0.85 + 0.14) * lvl * 1.1);
      rawMid = clamp01((0.32 + snareEnv * 0.45 + sway * 0.16) * lvl);
      rawHigh = clamp01((0.2 + snareEnv * 0.55 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.18) * lvl);
      rawAir = clamp01(0.18 + sway * 0.28);
      rawFlux = clamp01(kickEnv * 0.55 + snareEnv * 0.4);
      if (p < prevPhase) {
        state.isKick = true;
        state.kickHit = 0.82;
      } else if (prevPhase < 0.5 && p >= 0.5) {
        state.isSnare = true;
        state.snareHit = 0.7;
      }
    }

    const smooth = (cur, target, atk, rel) => cur + (target - cur) * (target > cur ? atk : rel);
    state.sub = smooth(state.sub, rawSub, 0.62, 0.16);
    state.bass = smooth(state.bass, rawBass, 0.58, 0.14);
    state.mid = smooth(state.mid, rawMid, 0.45, 0.15);
    state.high = smooth(state.high, rawHigh, 0.52, 0.2);
    state.air = smooth(state.air, rawAir, 0.4, 0.16);
    state.flux = smooth(state.flux, rawFlux, 0.65, 0.18);

    const rawEnergy = clamp01(rawBass * 0.44 + rawMid * 0.34 + rawHigh * 0.22);
    state.energy = smooth(state.energy, rawEnergy, 0.35, 0.1);

    const avgBass = arrayMean(bassHist) || 0.2;
    const avgMid = arrayMean(midHist) || 0.18;
    const avgEnergy = arrayMean(energyHist) || 0.22;

    bassHist[histIdx] = rawBass;
    midHist[histIdx] = rawHigh * 0.65 + rawMid * 0.35;
    histIdx = (histIdx + 1) % bassHist.length;
    energyHist[energyIdx] = rawEnergy;
    energyIdx = (energyIdx + 1) % energyHist.length;

    const bassTarget = clamp01((rawBass - avgBass * 0.84) * 3.35 + rawSub * 0.25);
    state.beat = smooth(state.beat, bassTarget, 0.55, 0.13);

    // Detecção de Kick & Snare reais quando temos FFT ao vivo
    if (freq && !synthetic) {
      const kickThreshold = Math.max(0.24, avgBass * 1.24 + 0.05);
      if (rawBass > kickThreshold && rawBass - avgBass > 0.08 && nowMs - lastKickAt > 230) {
        state.isKick = true;
        state.kickHit = clamp01(0.55 + (rawBass - avgBass) * 2.4);
        recordKickBpm(nowMs);
      } else {
        state.kickHit = Math.max(0, state.kickHit - dt * 5.2);
      }

      const hiBand = rawHigh * 0.65 + rawMid * 0.35;
      const snareThreshold = Math.max(0.2, avgMid * 1.32 + 0.06);
      if (hiBand > snareThreshold && rawFlux > 0.22 && nowMs - lastSnareAt > 190) {
        state.isSnare = true;
        state.snareHit = clamp01(0.5 + (hiBand - avgMid) * 2.5);
        lastSnareAt = nowMs;
      } else {
        state.snareHit = Math.max(0, state.snareHit - dt * 6.0);
      }
    } else {
      state.kickHit = Math.max(0, state.kickHit - dt * 4.5);
      state.snareHit = Math.max(0, state.snareHit - dt * 5.2);
    }

    // Detecção de Build-up -> DROP explosivo!
    if (rawEnergy < Math.max(0.26, avgEnergy * 0.88)) {
      quietAccum = Math.min(2.5, quietAccum + dt);
    } else {
      quietAccum = Math.max(0, quietAccum - dt * 0.5);
    }

    const dropSurge = rawBass > 0.56 && rawEnergy > Math.max(0.42, avgEnergy * 1.38) && (rawFlux > 0.32 || quietAccum > 0.45);
    if (dropSurge && nowMs - lastDropAt > 4200) {
      state.isDropStart = true;
      state.drop = 1;
      lastDropAt = nowMs;
      quietAccum = 0;
    } else {
      state.drop = Math.max(0, state.drop - dt * 0.32);
    }

    // Classificação automática da Vibe da música com histerese
    if (forcedVibe && forcedVibe !== 'auto' && VIBES[forcedVibe]) {
      state.activeVibe = forcedVibe;
    } else if (nowMs - lastVibeSwitchAt > 4800 || lastVibeSwitchAt === 0) {
      let cand = state.priorVibe;
      if (freq && !synthetic && state.energy > 0.05) {
        const bassRatio = state.bass / Math.max(0.08, state.mid + state.high);
        if (state.energy < 0.22 && state.bass < 0.28) {
          cand = state.priorVibe === 'cinema' ? 'cinema' : 'chill';
        } else if (state.bpm >= 144 && state.bass > 0.48 && state.high > 0.28) {
          cand = state.priorVibe === 'drift' || state.flux > 0.34 ? 'drift' : 'hype';
        } else if (state.bass > 0.46 && bassRatio > 0.85) {
          cand = state.priorVibe === 'drift' ? 'drift' : 'hype';
        } else if (state.high > 0.36 && state.energy > 0.4 && state.bpm >= 116 && state.bpm <= 138) {
          cand = 'neon';
        } else if (state.mid > 0.34 && state.bass < 0.42 && state.bpm < 112) {
          cand = 'cinema';
        }
      }
      if (cand !== state.activeVibe) {
        state.activeVibe = cand;
        lastVibeSwitchAt = nowMs;
      }
    }

    state.signal = clamp01(state.beat * 0.55 + state.energy * 0.55 + state.drop * 0.35);
    state.sectionIntensity = state.drop > 0.42
      ? 'drop'
      : state.energy > 0.48 || state.bass > 0.58
        ? 'intense'
        : state.energy > 0.24
          ? 'groove'
          : 'calm';

    return state;
  }

  return {
    state,
    resetTrack,
    triggerCue,
    update,
  };
}
