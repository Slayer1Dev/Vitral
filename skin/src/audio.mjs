import { EQ_F, EQ_PRE } from './config.mjs';
import { MEDIDOS } from './catalog.mjs';

export function createAudioController({
  V, S, cfg, getL, SP, root, video, glow, lyrics, el,
  ytVideo, mp, toast, accentFrom, glassBuilds, glassRO,
  getSyncLyrics, getTick, getTickClock,
}) {
  let capSrc = null, capStream = null, actx = null, analyser = null, aSrc = null, freq = null;
  let capFrames = -1, capStall = 0, capAudioT = 0, aTrack = null, aSilent = 0;

  function hookAudio(s) {
    try {
      const at = s.getAudioTracks().filter((t) => t.readyState === 'live').slice(0, 1);
      if (!at.length) return;
      if (!actx) {
        actx = new AudioContext();
        analyser = actx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.6;
        freq = new Uint8Array(analyser.frequencyBinCount);
      }
      if (aSrc) { try { aSrc.disconnect(); } catch {} }
      aSrc = actx.createMediaStreamSource(new MediaStream(at));
      aSrc.connect(analyser);
      aTrack = at[0];
      aSilent = 0;
      if (actx.state !== 'running') actx.resume().catch(() => {});
    } catch (e) { console.warn('[vitral] análise de áudio falhou', e); }
  }

  function audioWatch() {
    if (!capStream) return;
    if (actx && actx.state !== 'running') actx.resume().catch(() => {});
    const cur = capStream.getAudioTracks().find((t) => t.readyState === 'live');
    if (!cur) return;
    if (cur !== aTrack || !aSrc) return hookAudio(capStream);
    if (S.playing && !document.hidden && freq && actx.state === 'running') {
      let sum = 0;
      analyser.getByteFrequencyData(freq);
      for (let i = 0; i < freq.length; i++) sum += freq[i];
      const vol = mp()?.getVolume?.() ?? 100;
      if (sum === 0 && vol > 0 && !mp()?.isMuted?.()) { if (++aSilent >= 6) hookAudio(capStream); }
      else aSilent = 0;
    }
  }

  function ensureCapture() {
    const v = ytVideo();
    if (!v) return;
    audioWatch();
    if (capSrc === v && video.srcObject === capStream) {
      if (!S.playing || !S.hasVideo || document.hidden) { capStall = 0; return; }
      const f = video.getVideoPlaybackQuality?.().totalVideoFrames ?? video.currentTime;
      if (f !== capFrames) { capFrames = f; capStall = 0; return; }
      if (++capStall < 10) return;
    }
    if (v.readyState < 2) return;
    try {
      const s = v.captureStream();
      if (!s.getVideoTracks().length && !s.getAudioTracks().length) return;
      if (s.getVideoTracks().length) { video.srcObject = s; video.play().catch(() => {}); }
      capSrc = v; capStream = s; capStall = 0; capFrames = -1;
      s.onaddtrack = (e) => { if (e.track?.kind === 'audio') { clearTimeout(capAudioT); capAudioT = setTimeout(() => hookAudio(s), 300); } };
      hookAudio(s);
    } catch (e) { console.warn('[vitral] captura do vídeo falhou', e); }
  }

  const audioGesture = () => { if (actx && actx.state !== 'running') actx.resume().catch(() => {}); };
  window.addEventListener('pointerdown', audioGesture, true);
  window.addEventListener('keydown', audioGesture, true);

  let beat = 0, avg = 0.3, lastGlowB = '', lastLyrB = '', lastSig = '', pulseSyncN = 0, pulseId = 0;
  let lastAcStr = '';

  const ring = el('div', 'vt-ring');
  ring.append(el('i'));
  const spec = el('canvas', 'vt-spec');
  const sctx = spec.getContext('2d');
  glow.after(ring, spec);

  const ambi = el('canvas', 'vt-ambi');
  ambi.width = 48;
  ambi.height = 27;
  const ambiCtx = ambi.getContext('2d', { willReadFrequently: true });
  glow.before(ambi);

  let ambiN = 0;
  function ambiSample() {
    const on = cfg.colorMode === 'auto' && S.hasVideo && video.videoWidth > 0;
    if (on !== V.ambiOn) {
      V.ambiOn = on;
      root.classList.toggle('vt-ambi-on', on);
      if (!on) { V.vidAc = null; onAccentApply?.(); }
    }
    if (!on || !S.playing) return;
    try {
      ambiCtx.globalAlpha = 0.35;
      ambiCtx.drawImage(video, 0, 0, 48, 27);
      const col = accentFrom(ambi);
      if (!col) return;
      const p = V.vidAc || col, k = 0.16, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      V.vidAc = { ac: mix(p.ac, col.ac), acl: mix(p.acl, col.acl) };
      onAccentApply?.();
    } catch {}
  }

  let onAccentApply = null;
  const setAccentApplier = (fn) => { onAccentApply = fn; };
  const setLastAcStr = (s) => { lastAcStr = s; };

  let specW = 0, specH = 0, specGrad = null, specGradAc = '', specGradH = 0, specDirty = false;
  const syncSpecSize = () => {
    const w = spec.clientWidth, h = spec.clientHeight;
    if (w && h && (w !== specW || h !== specH)) { specW = spec.width = w; specH = spec.height = h; specGrad = null; }
  };
  glassBuilds.set(spec, syncSpecSize);
  glassRO.observe(spec);

  function drawSpec() {
    if (!specW || !specH) syncSpecSize();
    const w = specW, h = specH;
    if (!w || !h) return;
    if (!analyser || !freq || !S.playing) {
      if (specDirty) { sctx.clearRect(0, 0, w, h); specDirty = false; }
      return;
    }
    sctx.clearRect(0, 0, w, h);
    specDirty = true;
    const n = 64, bw = w / (n * 2), k = Math.min(2.2, cfg.glowAmount);
    const ac = lastAcStr || '255,96,170';
    if (!specGrad || ac !== specGradAc || h !== specGradH) {
      specGradAc = ac; specGradH = h;
      specGrad = sctx.createLinearGradient(0, h, 0, 0);
      specGrad.addColorStop(0, `rgba(${ac},.95)`);
      specGrad.addColorStop(1, `rgba(${ac},0)`);
    }
    sctx.fillStyle = specGrad;
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, Math.pow(freq[i + 1] / 255, 1.6) * h * 0.8 * k);
      sctx.fillRect(w / 2 + i * bw + 1, h - bh, bw - 2, bh);
      sctx.fillRect(w / 2 - (i + 1) * bw + 1, h - bh, bw - 2, bh);
    }
  }

  function pulseNeeded() {
    if (document.hidden || S.orig) return false;
    const fx = cfg.glow ? cfg.glowFx : 'off';
    return S.playing || fx === 'respirar' || beat > 0.002;
  }

  function wakePulse() {
    if (!pulseId && pulseNeeded()) pulseId = requestAnimationFrame(pulse);
  }

  function stopPulse() {
    if (pulseId) { cancelAnimationFrame(pulseId); pulseId = 0; }
  }

  function pulse() {
    pulseId = 0;
    if (S.orig || document.hidden) return;
    let target = 0;
    if (analyser && S.playing) {
      analyser.getByteFrequencyData(freq);
      let b = 0;
      for (let i = 1; i < 7; i++) b += freq[i];
      b /= 6 * 255;
      avg += (b - avg) * 0.02;
      target = Math.max(0, Math.min(1, (b - avg * 0.85) * 3.2));
    }
    beat += (target - beat) * (target > beat ? 0.5 : 0.12);
    if (!S.playing && beat <= 0.002) beat = 0;
    const fx = cfg.glow ? cfg.glowFx : 'off';
    const b = fx === 'fixa' || fx === 'espectro' ? 0.3 : fx === 'respirar' ? 0.5 + 0.5 * Math.sin(performance.now() / 900) : beat;
    if (fx !== 'off' && fx !== 'arco') {
      const bs = b.toFixed(3);
      if (bs !== lastGlowB) { lastGlowB = bs; glow.style.setProperty('--beat', bs); }
    }
    const L = getL?.();
    if (S.lyrOn && L?.lines) {
      const lbs = beat.toFixed(3);
      if (lbs !== lastLyrB) { lastLyrB = lbs; lyrics.style.setProperty('--beat', lbs); }
    }
    pulseSyncN++;
    if (MEDIDOS[S.id]?.song && !SP) {
      if (cfg.editMode && analyser && S.playing) {
        let energy = 0;
        for (let i = 0; i < freq.length; i++) energy += freq[i];
        const sig = Math.min(1, beat * .6 + energy / (255 * freq.length) * .9).toFixed(3);
        if (sig !== lastSig) { lastSig = sig; lyrics.style.setProperty('--signal', sig); }
      }
      if (S.playing) getSyncLyrics?.();
    } else if (S.playing && S.lyrOn && L?.lines) {
      if (SP ? (pulseSyncN % 5 === 0) : (pulseSyncN % 3 === 0)) getSyncLyrics?.();
    }
    if (fx === 'espectro') drawSpec();
    if (++ambiN % 6 === 0) ambiSample();
    if (pulseNeeded()) pulseId = requestAnimationFrame(pulse);
  }

  const syncHidden = () => {
    const hidden = !!document.hidden;
    root.classList.toggle('vt-hidden', hidden);
    if (hidden) {
      stopPulse();
    } else {
      lyrics.querySelectorAll('.vt-edit-rain, .vt-lyr-line.out').forEach((n) => n.remove());
      const L = getL?.();
      if (L) L.idx = -2;
      try { getTick?.(); } catch {}
      getTickClock?.(true);
      getSyncLyrics?.();
      wakePulse();
    }
  };
  document.addEventListener('visibilitychange', syncHidden);
  if (document.hidden) root.classList.add('vt-hidden');

  const EQ = { ctx: null, el: null, filters: [], pre: null, src: null };
  const eqVideos = new WeakMap();
  function eqHook() {
    if (SP) return false;
    const v = ytVideo();
    if (!v) return false;
    if (EQ.el === v) return true;
    try {
      if (EQ.el && EQ.el !== v) {
        try { EQ.src?.disconnect(); EQ.pre?.disconnect(); EQ.filters.forEach((b) => b.disconnect()); } catch {}
      }
      let chain = eqVideos.get(v);
      if (!chain) {
        const ctx = EQ.ctx || new AudioContext();
        const src = ctx.createMediaElementSource(v);
        const pre = ctx.createGain();
        const filters = EQ_F.map((f, i) => {
          const b = ctx.createBiquadFilter();
          b.type = i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking';
          b.frequency.value = f;
          b.Q.value = 1.1;
          return b;
        });
        chain = { ctx, src, pre, filters };
        eqVideos.set(v, chain);
      }
      [chain.src, chain.pre, ...chain.filters, chain.ctx.destination].reduce((a, b) => (a.connect(b), b));
      EQ.ctx = chain.ctx; EQ.src = chain.src; EQ.pre = chain.pre; EQ.filters = chain.filters; EQ.el = v;
      if (EQ.ctx.state !== 'running') EQ.ctx.resume().catch(() => {});
      return true;
    } catch (e) {
      console.warn('[vitral] equalizador', e);
      toast('Não consegui ligar o equalizador nesta faixa.');
      return false;
    }
  }
  function applyEq() {
    if (SP || !EQ.el || !EQ.pre) return;
    const g = cfg.eqOn ? cfg.eq : EQ_PRE.plano;
    const t = EQ.ctx.currentTime;
    EQ.filters.forEach((b, i) => b.gain.setTargetAtTime(g[i] || 0, t, 0.05));
    EQ.pre.gain.setTargetAtTime(Math.pow(10, (-Math.max(0, ...g) * 0.6) / 20), t, 0.05);
  }
  const eqGesture = () => { if (!SP && cfg.eqOn && !S.orig) { if (eqHook()) applyEq(); EQ.ctx?.resume().catch(() => {}); } };
  window.addEventListener('pointerdown', eqGesture, true);
  window.addEventListener('keydown', eqGesture, true);

  function setGlowBeatFallback() {
    if (!cfg.glow || cfg.glowFx === 'fixa' || cfg.glowFx === 'espectro') {
      const fx = cfg.glow ? cfg.glowFx : 'off';
      const bs = fx === 'fixa' || fx === 'espectro' ? '0.300' : '0.000';
      if (bs !== lastGlowB) { lastGlowB = bs; glow.style.setProperty('--beat', bs); }
    }
  }

  return {
    ensureCapture,
    wakePulse,
    stopPulse,
    EQ,
    eqHook,
    applyEq,
    setAccentApplier,
    setLastAcStr,
    setGlowBeatFallback,
  };
}
