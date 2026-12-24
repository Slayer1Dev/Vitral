import { EQ_F, EQ_PRE } from './config.mjs';
import { MEDIDOS } from './catalog.mjs';
import { createVibeEngine } from './vibe-engine.mjs';

export function createAudioController({
  V, S, cfg, getL, SP, root, video, glow, lyrics, el,
  ytVideo, mp, toast, accentFrom, glassBuilds, glassRO,
  getSyncLyrics, getTick, getTickClock, getVisualStage, onVibeChange,
}) {
  let capSrc = null, capStream = null, actx = null, analyser = null, aSrc = null, freq = null;
  let capFrames = -1, capStall = 0, capAudioT = 0, aTrack = null, aSilent = 0;

  const vibeEngine = createVibeEngine();

  function hookAudio(s) {
    try {
      const at = s.getAudioTracks().filter((t) => t.readyState === 'live').slice(0, 1);
      if (!at.length) return;
      if (!actx) {
        actx = new AudioContext();
        analyser = actx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.56;
        freq = new Uint8Array(analyser.frequencyBinCount);
      }
      if (aSrc) { try { aSrc.disconnect(); } catch {} }
      aSrc = actx.createMediaStreamSource(new MediaStream(at));
      aSrc.connect(analyser);
      aTrack = at[0];
      aSilent = 0;
      if (actx.state !== 'running' && actx.state !== 'closed') actx.resume().catch(() => {});
    } catch (e) { console.warn('[vitral] análise de áudio falhou', e); }
  }

  function audioWatch() {
    if (!capStream) return;
    if (actx && actx.state !== 'running' && actx.state !== 'closed') actx.resume().catch(() => {});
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

  const audioGesture = () => { if (actx && actx.state !== 'running' && actx.state !== 'closed') actx.resume().catch(() => {}); };
  window.addEventListener('pointerdown', audioGesture, true);
  window.addEventListener('keydown', audioGesture, true);

  let lastGlowB = '', lastLyrB = '', lastSig = '', lastRootBeat = '', pulseSyncN = 0, pulseId = 0;
  let lastAcStr = '', lastAc2Str = '', lastVibe = '', lastBpm = 0;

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
      const p = V.vidAc || col, k = 0.22, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      V.vidAc = { ac: mix(p.ac, col.ac), acl: mix(p.acl, col.acl) };
      onAccentApply?.();
    } catch {}
  }

  let onAccentApply = null;
  const setAccentApplier = (fn) => { onAccentApply = fn; };
  const setLastAcStr = (s, s2) => {
    lastAcStr = s;
    if (s2) lastAc2Str = s2;
  };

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
    if (!S.playing || (!analyser && !SP)) {
      if (specDirty) { sctx.clearRect(0, 0, w, h); specDirty = false; }
      return;
    }
    sctx.clearRect(0, 0, w, h);
    specDirty = true;
    const n = 64, bw = w / (n * 2), k = Math.min(2.2, cfg.glowAmount);
    const ac = lastAcStr || '255,96,170';
    const ac2 = lastAc2Str || '0,224,255';
    const gradKey = ac + '|' + ac2;
    if (!specGrad || gradKey !== specGradAc || h !== specGradH) {
      specGradAc = gradKey; specGradH = h;
      specGrad = sctx.createLinearGradient(0, h, 0, 0);
      specGrad.addColorStop(0, `rgba(${ac},.95)`);
      specGrad.addColorStop(0.55, `rgba(${ac2},.55)`);
      specGrad.addColorStop(1, `rgba(${ac2},0)`);
    }
    sctx.fillStyle = specGrad;
    const vs = vibeEngine.state;
    const now = performance.now() * 0.004;
    for (let i = 0; i < n; i++) {
      let norm = 0;
      if (analyser && freq) {
        norm = Math.pow(freq[i + 1] / 255, 1.55);
      } else {
        // Fallback sintético elegante no Spotify Web
        norm = Math.pow(Math.max(0.06, (0.28 + vs.energy * 0.55) * (0.55 + 0.45 * Math.sin(i * 0.28 - now)) * (1 - i / (n * 1.25))), 1.3);
      }
      const bh = Math.max(2, norm * h * 0.82 * k);
      sctx.fillRect(w / 2 + i * bw + 1, h - bh, bw - 2, bh);
      sctx.fillRect(w / 2 - (i + 1) * bw + 1, h - bh, bw - 2, bh);
    }
  }

  function pulseNeeded() {
    if (document.hidden || S.orig) return false;
    const fx = cfg.glow ? cfg.glowFx : 'off';
    return S.playing || fx === 'respirar' || vibeEngine.state.beat > 0.002 || vibeEngine.state.drop > 0.005;
  }

  function wakePulse() {
    if (!pulseId && pulseNeeded()) pulseId = requestAnimationFrame(pulse);
  }

  function stopPulse() {
    if (pulseId) { cancelAnimationFrame(pulseId); pulseId = 0; }
  }

  function onTrackChange(title, artist) {
    vibeEngine.resetTrack(title, artist);
    lastVibe = vibeEngine.state.activeVibe;
    lastBpm = vibeEngine.state.bpm;
    onVibeChange?.(vibeEngine.state);
    getVisualStage?.()?.triggerEvent('track', 0.9);
  }

  function pulse() {
    pulseId = 0;
    if (S.orig || document.hidden) return;
    const nowMs = performance.now();
    let liveFreq = null;
    if (analyser && freq && S.playing) {
      analyser.getByteFrequencyData(freq);
      let sum = 0;
      for (let i = 0; i < 16; i++) sum += freq[i];
      if (sum > 0) liveFreq = freq;
    }

    const vs = vibeEngine.update(liveFreq, nowMs, {
      playing: S.playing,
      forcedVibe: cfg.vibe || 'auto',
      synthetic: SP || !liveFreq,
    });

    if (vs.activeVibe !== lastVibe || Math.abs(vs.bpm - lastBpm) >= 4) {
      lastVibe = vs.activeVibe;
      lastBpm = vs.bpm;
      onVibeChange?.(vs);
    }

    const fx = cfg.glow ? cfg.glowFx : 'off';
    const b = fx === 'fixa' || fx === 'espectro'
      ? 0.3
      : fx === 'respirar'
        ? 0.5 + 0.5 * Math.sin(nowMs / 900)
        : fx === 'palco'
          ? Math.min(1, vs.beat * 0.85 + vs.drop * 0.45)
          : vs.beat;

    if (fx !== 'off' && fx !== 'arco') {
      const bs = b.toFixed(3);
      if (bs !== lastGlowB) { lastGlowB = bs; glow.style.setProperty('--beat', bs); }
    }

    const rbs = vs.beat.toFixed(3);
    if (rbs !== lastRootBeat) {
      lastRootBeat = rbs;
      root.style.setProperty('--beat', rbs);
    }

    const L = getL?.();
    if (S.lyrOn && L?.lines) {
      if (rbs !== lastLyrB) { lastLyrB = rbs; lyrics.style.setProperty('--beat', rbs); }
    }

    const sig = vs.signal.toFixed(3);
    if (sig !== lastSig) { lastSig = sig; lyrics.style.setProperty('--signal', sig); }

    // Renderiza o Palco Visual Cena Viva + Câmera Edit
    getVisualStage?.()?.render(vs, liveFreq, nowMs);

    pulseSyncN++;
    if (MEDIDOS[S.id]?.song && !SP) {
      if (S.playing) getSyncLyrics?.();
    } else if (S.playing && S.lyrOn && L?.lines) {
      if (SP ? (pulseSyncN % 4 === 0) : (pulseSyncN % 2 === 0)) getSyncLyrics?.();
    }
    if (fx === 'espectro') drawSpec();
    if (++ambiN % 10 === 0) ambiSample();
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
    vibeEngine,
    ensureCapture,
    wakePulse,
    stopPulse,
    onTrackChange,
    EQ,
    eqHook,
    applyEq,
    setAccentApplier,
    setLastAcStr,
    setGlowBeatFallback,
  };
}
