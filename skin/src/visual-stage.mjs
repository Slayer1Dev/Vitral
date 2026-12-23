// Vitral 2.0 — Palco Visual "Cena Viva" (Canvas2D GPU-composited + Câmera Edit + Pós-FX de Clipe).
import { VIBES } from './vibe-engine.mjs';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function parseRgb(str, fallback) {
  if (!str) return fallback;
  const p = str.split(',').map((n) => parseInt(n.trim(), 10));
  return p.length === 3 && p.every(Number.isFinite) ? p : fallback;
}

export function createVisualStage({
  root, bg, stage, card, glow, editLayer, el, cfg, S, glassBuilds, glassRO,
}) {
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Camada atmosférica (halo, lasers, aurora, bokeh, partículas, shockwaves)
  const bgCanvas = el('canvas', 'vt-stage-bg');
  const bgCtx = bgCanvas.getContext('2d');
  glow.before(bgCanvas);

  // Camada foreground de Edit/Clipe (anamorphic lens flares, speed-lines, flash frames, glitch tears)
  const fgCanvas = el('canvas', 'vt-stage-fg');
  const fgCtx = fgCanvas.getContext('2d');
  editLayer.after(fgCanvas);

  // Overlays leves de Cinema (film grain pré-renderizado + barras anamórficas)
  const grainEl = el('div', 'vt-film-grain');
  const barsTop = el('div', 'vt-cinema-bar top');
  const barsBot = el('div', 'vt-cinema-bar bot');
  fgCanvas.after(grainEl, barsTop, barsBot);

  // Textura de granulação de filme gerada uma única vez (0% CPU por frame)
  try {
    const gc = document.createElement('canvas');
    gc.width = 128;
    gc.height = 128;
    const gx = gc.getContext('2d');
    if (gx && typeof gx.createImageData === 'function') {
      const img = gx.createImageData(128, 128);
      const d = img.data;
      let seed = 1337;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 34;
      }
      gx.putImageData(img, 0, 0);
      if (typeof gc.toDataURL === 'function') {
        grainEl.style.backgroundImage = `url("${gc.toDataURL('image/png')}")`;
      }
    }
  } catch {}

  const canDrawBg = !!(bgCtx && typeof bgCtx.beginPath === 'function' && typeof bgCtx.createRadialGradient === 'function' && typeof bgCtx.arc === 'function');
  const canDrawFg = !!(fgCtx && typeof fgCtx.beginPath === 'function' && typeof fgCtx.createLinearGradient === 'function');

  let W = 0, H = 0, dpr = 1;
  let cardCx = 0.5, cardCy = 0.56, cardRx = 140, cardRy = 165, cardR = 148;
  let bgDirty = false, fgDirty = false;

  const syncSize = () => {
    const cw = root.clientWidth || window.innerWidth || 1280;
    const ch = root.clientHeight || window.innerHeight || 720;
    const nextDpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (cw > 0 && ch > 0 && (cw !== W || ch !== H || nextDpr !== dpr)) {
      W = cw;
      H = ch;
      dpr = nextDpr;
      bgCanvas.width = Math.round(W * dpr);
      bgCanvas.height = Math.round(H * dpr);
      fgCanvas.width = Math.round(W * dpr);
      fgCanvas.height = Math.round(H * dpr);
    }
    const r = card?.getBoundingClientRect?.();
    if (r && r.width > 40 && W > 0 && H > 0) {
      cardCx = (r.left + r.width * 0.5) / W;
      cardCy = (r.top + r.height * 0.5) / H;
      cardRx = r.width * 0.57;
      cardRy = r.height * 0.55;
      cardR = Math.max(cardRx, cardRy);
    } else {
      cardCx = 0.5;
      cardCy = 0.56;
      cardRx = Math.min(W, H) * 0.16;
      cardRy = Math.min(W, H) * 0.18;
      cardR = cardRy;
    }
  };

  if (glassBuilds && glassRO) {
    glassBuilds.set(bgCanvas, syncSize);
    glassRO.observe(bgCanvas);
  }

  let ac1 = [255, 96, 170];
  let ac2 = [0, 224, 255];
  let isMono = false;

  function setPalette(primaryStr, secondaryStr, monochrome = false) {
    ac1 = parseRgb(primaryStr, ac1);
    ac2 = parseRgb(secondaryStr, ac2);
    isMono = !!monochrome;
  }

  // Estado de partículas, ondas de choque, flares e câmera
  const particles = [];
  const rings = [];
  const flares = [];
  const bolts = [];
  const MAX_PARTICLES = 110;

  let camZoom = 0;
  let camShakeX = 0;
  let camShakeY = 0;
  let camRot = 0;
  let camRgb = 0;
  let flashAlpha = 0;
  let flashColor = [255, 255, 255];
  let rollSign = 1;
  let timeSec = 0;
  let lastRenderAt = 0;
  let lastCamSig = '';
  let lastVibeAttr = '';
  let lastIntensityAttr = '';

  function spawnRing(x, y, opts = {}) {
    if (rings.length >= 14) rings.shift();
    rings.push({
      x, y,
      r: opts.r0 ?? cardR * 0.85,
      maxR: opts.maxR ?? Math.hypot(W, H) * 0.58,
      life: 1,
      speed: opts.speed ?? 1.45,
      width: opts.width ?? 3.5,
      color: opts.color || ac1,
      glow: opts.glow ?? true,
    });
  }

  function spawnFlare(yFrac, color, strength = 0.8) {
    if (flares.length >= 6) flares.shift();
    flares.push({
      y: yFrac * H,
      x: (0.15 + Math.random() * 0.7) * W,
      color: color || ac2,
      life: 1,
      strength,
      span: W * (0.55 + Math.random() * 0.45),
    });
  }

  function spawnParticles(count, kind, originX, originY) {
    const cx = originX ?? W * cardCx;
    const cy = originY ?? H * cardCy;
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      if (kind === 'ember' || kind === 'fire') {
        particles.push({
          kind: 'ember',
          x: Math.random() * W,
          y: H + Math.random() * 40,
          vx: (Math.random() - 0.5) * 45,
          vy: -(90 + Math.random() * 210),
          size: 1.8 + Math.random() * 4.2,
          life: 1,
          decay: 0.35 + Math.random() * 0.45,
          color: Math.random() < 0.55 ? [255, 130, 35] : [255, 220, 120],
        });
      } else if (kind === 'bokeh' || kind === 'dream') {
        particles.push({
          kind: 'bokeh',
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 18,
          vy: -(8 + Math.random() * 22),
          size: 18 + Math.random() * 52,
          life: 1,
          decay: 0.14 + Math.random() * 0.14,
          color: Math.random() < 0.5 ? ac1 : ac2,
        });
      } else if (kind === 'ice') {
        const sp = 140 + Math.random() * 340;
        particles.push({
          kind: 'shard',
          x: cx,
          y: cy,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 4 + Math.random() * 7,
          rot: ang,
          life: 1,
          decay: 0.7 + Math.random() * 0.6,
          color: Math.random() < 0.5 ? [140, 238, 255] : [245, 252, 255],
        });
      } else if (kind === 'wealth') {
        const sp = 100 + Math.random() * 280;
        particles.push({
          kind: 'spark',
          x: cx + (Math.random() - 0.5) * W * 0.4,
          y: cy + (Math.random() - 0.5) * H * 0.25,
          vx: Math.cos(ang) * sp * 0.5,
          vy: -(80 + Math.random() * 190),
          size: 2.5 + Math.random() * 4.5,
          life: 1,
          decay: 0.55 + Math.random() * 0.45,
          color: Math.random() < 0.6 ? [255, 212, 74] : [255, 248, 195],
        });
      } else if (kind === 'speed') {
        const sp = 520 + Math.random() * 680;
        particles.push({
          kind: 'streak',
          x: cx + Math.cos(ang) * cardR * 0.6,
          y: cy + Math.sin(ang) * cardR * 0.6,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 1.5 + Math.random() * 2.5,
          life: 1,
          decay: 1.3 + Math.random() * 0.8,
          color: Math.random() < 0.5 ? ac1 : ac2,
        });
      } else {
        const sp = 160 + Math.random() * 380;
        particles.push({
          kind: 'spark',
          x: cx,
          y: cy,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 1.6 + Math.random() * 3.4,
          life: 1,
          decay: 0.85 + Math.random() * 0.7,
          color: Math.random() < 0.55 ? ac1 : ac2,
        });
      }
    }
  }

  function spawnBolt() {
    if (bolts.length >= 4) bolts.shift();
    const startX = W * (0.18 + Math.random() * 0.64);
    const pts = [{ x: startX, y: 0 }];
    let x = startX, y = 0;
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      x += (Math.random() - 0.5) * W * 0.11;
      y = (H / steps) * i;
      pts.push({ x, y });
    }
    bolts.push({ pts, life: 1, color: [130, 232, 255] });
  }

  function triggerEvent(kind = 'impact', strength = 1, origin = 'center') {
    if (reducedMotion() || document.hidden || S.orig) return;
    if (!W || !H) syncSize();
    const inten = clamp((cfg.fxIntensity ?? 1) * strength, 0.2, 2.0);
    const ox = origin === 'lyrics' ? W * 0.72 : W * cardCx;
    const oy = origin === 'lyrics' ? H * 0.58 : H * cardCy;

    if (kind === 'impact' || kind === 'clap') {
      spawnRing(ox, oy, { color: ac2, width: 4.5, speed: 1.75 });
      spawnParticles(Math.round(18 * inten), 'spark', ox, oy);
      spawnFlare(oy / H, ac2, 0.85 * inten);
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.042 * inten);
        camRot = rollSign * 0.65 * inten;
        camShakeX = (Math.random() - 0.5) * 14 * inten;
        camShakeY = (Math.random() - 0.5) * 10 * inten;
        camRgb = Math.max(camRgb, 0.92 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.14, 0.08 * inten));
        flashColor = [255, 255, 255];
      }
    } else if (kind === 'drop') {
      spawnRing(W * cardCx, H * cardCy, { color: ac1, width: 6, speed: 1.35, maxR: Math.hypot(W, H) * 0.75 });
      spawnRing(W * cardCx, H * cardCy, { color: ac2, width: 3.2, speed: 1.9, r0: cardR * 0.6, maxR: Math.hypot(W, H) * 0.65 });
      spawnParticles(Math.round(32 * inten), 'speed', W * cardCx, H * cardCy);
      spawnParticles(Math.round(20 * inten), 'spark', W * cardCx, H * cardCy);
      spawnFlare(cardCy, ac1, 1.0 * inten);
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.062 * inten);
        camRot = rollSign * 0.95 * inten;
        camShakeX = (Math.random() - 0.5) * 18 * inten;
        camShakeY = (Math.random() - 0.5) * 14 * inten;
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.17, 0.11 * inten));
        flashColor = ac2;
      }
    } else if (kind === 'fire') {
      spawnParticles(Math.round(28 * inten), 'ember');
      spawnFlare(0.75, [255, 115, 30], 0.75 * inten);
      flashAlpha = Math.max(flashAlpha, 0.07 * inten);
      flashColor = [255, 110, 20];
    } else if (kind === 'ice') {
      spawnRing(ox, oy, { color: [130, 238, 255], width: 3.5, speed: 1.6 });
      spawnParticles(Math.round(24 * inten), 'ice', ox, oy);
      spawnFlare(oy / H, [155, 240, 255], 0.9 * inten);
    } else if (kind === 'wealth') {
      spawnParticles(Math.round(24 * inten), 'wealth', ox, oy);
      spawnFlare(0.45, [255, 215, 80], 0.85 * inten);
    } else if (kind === 'speed') {
      spawnParticles(Math.round(30 * inten), 'speed', W * cardCx, H * cardCy);
      if (cfg.cameraFx) {
        camZoom = Math.max(camZoom, 0.048 * inten);
        camRgb = Math.max(camRgb, 0.75 * inten);
      }
    } else if (kind === 'electric') {
      spawnBolt();
      spawnBolt();
      spawnRing(ox, oy, { color: [130, 232, 255], width: 3, speed: 2.1 });
      if (cfg.cameraFx) {
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, 0.12 * inten);
        flashColor = [160, 235, 255];
      }
    } else if (kind === 'dream') {
      spawnParticles(Math.round(14 * inten), 'bokeh');
    } else if (kind === 'track') {
      spawnRing(W * cardCx, H * cardCy, { color: ac1, width: 3.5, speed: 1.25 });
      spawnFlare(cardCy, ac2, 0.65);
    }
  }

  function clear() {
    particles.length = 0;
    rings.length = 0;
    flares.length = 0;
    bolts.length = 0;
    camZoom = camShakeX = camShakeY = camRot = camRgb = flashAlpha = 0;
    if (bgDirty && bgCtx) { bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height); bgDirty = false; }
    if (fgDirty && fgCtx) { fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height); fgDirty = false; }
    root.style.setProperty('--cam-scale', '1');
    root.style.setProperty('--cam-x', '0px');
    root.style.setProperty('--cam-y', '0px');
    root.style.setProperty('--cam-rot', '0deg');
    root.style.setProperty('--cam-rgb', '0');
    root.style.setProperty('--cinema-bars', '0');
    root.style.setProperty('--grain-op', '0');
  }

  function render(vibeState, freq, nowMs) {
    if (!W || !H) syncSize();
    const dt = lastRenderAt ? Math.min(0.05, Math.max(0.004, (nowMs - lastRenderAt) / 1000)) : 0.016;
    lastRenderAt = nowMs;
    timeSec += dt;

    const rm = reducedMotion();
    const active = !!cfg.editMode && !S.orig && !document.hidden;
    const inten = clamp(cfg.fxIntensity ?? 1, 0.25, 1.8);
    const vibeId = vibeState.activeVibe || 'hype';
    const vibeMeta = VIBES[vibeId] || VIBES.hype;

    if (vibeId !== lastVibeAttr) {
      lastVibeAttr = vibeId;
      root.dataset.vibe = vibeId;
    }
    if (vibeState.sectionIntensity !== lastIntensityAttr) {
      lastIntensityAttr = vibeState.sectionIntensity;
      root.dataset.intensity = vibeState.sectionIntensity;
    }

    // Reage aos eventos do Vibe Engine
    if (active && S.playing && !rm) {
      if (vibeState.isDropStart) {
        triggerEvent('drop', 1.15);
      } else if (vibeState.isKick) {
        const k = vibeState.kickHit * inten * vibeMeta.camera;
        if (cfg.cameraFx) {
          rollSign = -rollSign;
          camZoom = Math.max(camZoom, clamp(k * 0.032, 0.008, 0.052));
          camRot = clamp(rollSign * k * 0.42, -0.9, 0.9);
          if (vibeId === 'drift' || vibeId === 'hype' || vibeState.drop > 0.3) {
            camShakeX += (Math.random() - 0.5) * 9 * k;
            camShakeY += (Math.random() - 0.5) * 7 * k;
            camRgb = Math.max(camRgb, clamp(k * 0.58, 0, 1));
          }
        }
        if (cfg.stageFx) {
          if (vibeState.kickHit > 0.55 || vibeState.drop > 0.25) {
            spawnRing(W * cardCx, H * cardCy, {
              color: vibeState.drop > 0.3 ? ac2 : ac1,
              width: 2.2 + vibeState.kickHit * 2.5,
              speed: 1.55 + vibeMeta.motion * 0.3,
              maxR: Math.min(W, H) * (0.42 + vibeState.drop * 0.28),
            });
          }
          if (vibeId === 'hype' || vibeId === 'drift') spawnParticles(Math.round(5 * inten), vibeId === 'drift' ? 'speed' : 'spark');
          else if (vibeId === 'neon') spawnParticles(Math.round(4 * inten), 'spark');
        }
      }
      if (vibeState.isSnare && cfg.cameraFx && (vibeId === 'hype' || vibeId === 'drift' || vibeId === 'neon' || vibeState.drop > 0.35)) {
        camRgb = Math.max(camRgb, clamp(vibeState.snareHit * 0.65 * inten, 0, 1));
        if (vibeState.snareHit > 0.65) spawnFlare(0.28 + Math.random() * 0.44, ac2, 0.52 * inten);
      }

      // Emissão ambiente contínua de acordo com a Vibe
      if (cfg.stageFx && particles.length < MAX_PARTICLES * 0.72) {
        if ((vibeId === 'cinema' || vibeId === 'chill') && Math.random() < dt * 4.5 * inten) {
          spawnParticles(1, 'bokeh');
        } else if (vibeId === 'hype' && Math.random() < dt * 7 * inten * (0.5 + vibeState.energy)) {
          spawnParticles(1, 'ember');
        } else if (vibeId === 'drift' && (vibeState.energy > 0.35 || vibeState.drop > 0.2) && Math.random() < dt * 14 * inten) {
          spawnParticles(2, 'speed');
        }
      }
    }

    // Decaimento suave da câmera
    const camDecay = Math.pow(0.0018, dt);
    const rgbDecay = Math.pow(0.0008, dt);
    camZoom *= camDecay;
    camShakeX *= camDecay;
    camShakeY *= camDecay;
    camRot *= camDecay;
    camRgb *= rgbDecay;
    flashAlpha = Math.max(0, flashAlpha - dt * 1.9);
    if (camZoom < 0.0005) camZoom = 0;
    if (Math.abs(camShakeX) < 0.08) camShakeX = 0;
    if (Math.abs(camShakeY) < 0.08) camShakeY = 0;
    if (Math.abs(camRot) < 0.01) camRot = 0;
    if (camRgb < 0.005) camRgb = 0;

    // Aplica transformações de câmera e Cinema via CSS Vars (compostas na GPU)
    const allowCam = active && cfg.cameraFx && !rm;
    const scale = allowCam ? (1 + camZoom + vibeState.sub * 0.014 * inten * vibeMeta.camera) : 1;
    const cx = allowCam ? camShakeX : 0;
    const cy = allowCam ? camShakeY : 0;
    const rot = allowCam ? camRot : 0;
    const rgb = allowCam ? camRgb : 0;

    const wantBars = active && cfg.cinemaFx && !rm
      ? clamp((vibeMeta.bars * 0.7 + vibeState.drop * 0.55) * (S.playing ? 1 : 0.3), 0, 1)
      : 0;
    const wantGrain = active && cfg.cinemaFx && !rm
      ? clamp((vibeMeta.grain + vibeState.drop * 0.08) * Math.min(1.2, inten), 0, 0.34)
      : 0;

    const camSig = `${scale.toFixed(4)}|${cx.toFixed(1)}|${cy.toFixed(1)}|${rot.toFixed(2)}|${rgb.toFixed(2)}|${wantBars.toFixed(2)}|${wantGrain.toFixed(2)}|${vibeState.sub.toFixed(2)}|${vibeState.high.toFixed(2)}|${vibeState.drop.toFixed(2)}`;
    if (camSig !== lastCamSig) {
      lastCamSig = camSig;
      root.style.setProperty('--cam-scale', scale.toFixed(4));
      root.style.setProperty('--cam-x', cx.toFixed(1) + 'px');
      root.style.setProperty('--cam-y', cy.toFixed(1) + 'px');
      root.style.setProperty('--cam-rot', rot.toFixed(2) + 'deg');
      root.style.setProperty('--cam-rgb', rgb.toFixed(3));
      root.style.setProperty('--cinema-bars', wantBars.toFixed(3));
      root.style.setProperty('--grain-op', wantGrain.toFixed(3));
      root.style.setProperty('--sub', vibeState.sub.toFixed(3));
      root.style.setProperty('--high', vibeState.high.toFixed(3));
      root.style.setProperty('--drop', vibeState.drop.toFixed(3));
    }

    // Se Stage FX está desligado ou em reduced-motion, limpa canvases e sai
    if (!active || !cfg.stageFx || rm || (!S.playing && !particles.length && !rings.length && !flares.length && flashAlpha <= 0.002)) {
      if (bgDirty && bgCtx) { bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height); bgDirty = false; }
      if (fgDirty && fgCtx) { fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height); fgDirty = false; }
      return;
    }

    const r1 = ac1[0], g1 = ac1[1], b1 = ac1[2];
    const r2 = ac2[0], g2 = ac2[1], b2 = ac2[2];
    const cxPx = W * cardCx;
    const cyPx = H * cardCy;

    // =================== 1. BACKDROP STAGE CANVAS ===================
    if (canDrawBg) {
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, W, H);
      bgDirty = true;

      bgCtx.save();
      bgCtx.globalCompositeOperation = 'screen';

      // 1A. Volumetric living spotlights (dá vida e contraste cinematográfico mesmo em capas P&B/brancas!)
      const orbBoost = (isMono ? 0.34 : 0.24) * inten * (0.65 + vibeState.energy * 0.75 + vibeState.drop * 0.5);
      const orb1X = W * (0.26 + Math.sin(timeSec * 0.42 * vibeMeta.motion) * 0.14);
      const orb1Y = H * (0.34 + Math.cos(timeSec * 0.31 * vibeMeta.motion) * 0.14);
      const orb1R = Math.max(W, H) * (0.36 + vibeState.bass * 0.16);
      const grad1 = bgCtx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, orb1R);
      grad1.addColorStop(0, `rgba(${r1},${g1},${b1},${clamp(orbBoost, 0, 0.55).toFixed(3)})`);
      grad1.addColorStop(0.5, `rgba(${r1},${g1},${b1},${(orbBoost * 0.32).toFixed(3)})`);
      grad1.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = grad1;
      bgCtx.fillRect(0, 0, W, H);

      const orb2X = W * (0.76 + Math.cos(timeSec * 0.38 * vibeMeta.motion) * 0.13);
      const orb2Y = H * (0.62 + Math.sin(timeSec * 0.48 * vibeMeta.motion) * 0.15);
      const orb2R = Math.max(W, H) * (0.38 + vibeState.high * 0.16 + vibeState.drop * 0.12);
      const grad2 = bgCtx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, orb2R);
      grad2.addColorStop(0, `rgba(${r2},${g2},${b2},${clamp(orbBoost * (isMono ? 1.15 : 0.9), 0, 0.52).toFixed(3)})`);
      grad2.addColorStop(0.55, `rgba(${r2},${g2},${b2},${(orbBoost * 0.28).toFixed(3)})`);
      grad2.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = grad2;
      bgCtx.fillRect(0, 0, W, H);

      // 1B. Assinatura visual de cada Vibe
      if (vibeId === 'neon' || (vibeId === 'hype' && vibeState.drop > 0.2)) {
        // Feixes volumétricos de palco / lasers sincronizados na batida
        const beams = vibeId === 'neon' ? 5 : 4;
        const beamAlpha = clamp((0.08 + vibeState.mid * 0.16 + vibeState.drop * 0.18) * inten, 0, 0.34);
        for (let i = 0; i < beams; i++) {
          const fromLeft = i % 2 === 0;
          const ox = fromLeft ? -W * 0.04 : W * 1.04;
          const oy = H * 0.06;
          const sweep = Math.sin(timeSec * (1.1 + i * 0.28) * vibeMeta.motion + i * 1.4);
          const baseAngle = fromLeft ? (0.42 + sweep * 0.38) : (Math.PI - 0.42 + sweep * 0.38);
          const spread = 0.045 + vibeState.high * 0.04;
          const len = Math.hypot(W, H) * 1.15;
          const col = i % 2 === 0 ? `${r1},${g1},${b1}` : `${r2},${g2},${b2}`;
          const lg = bgCtx.createLinearGradient(ox, oy, ox + Math.cos(baseAngle) * len, oy + Math.sin(baseAngle) * len);
          lg.addColorStop(0, `rgba(${col},${beamAlpha.toFixed(3)})`);
          lg.addColorStop(0.55, `rgba(${col},${(beamAlpha * 0.35).toFixed(3)})`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          bgCtx.fillStyle = lg;
          bgCtx.beginPath();
          bgCtx.moveTo(ox, oy);
          bgCtx.lineTo(ox + Math.cos(baseAngle - spread) * len, oy + Math.sin(baseAngle - spread) * len);
          bgCtx.lineTo(ox + Math.cos(baseAngle + spread) * len, oy + Math.sin(baseAngle + spread) * len);
          bgCtx.closePath();
          bgCtx.fill();
        }
      } else if (vibeId === 'drift') {
        // Túnel geométrico em perspectiva acelerando com o BPM & grave
        const frames = 7;
        const speed = (timeSec * (0.75 + vibeState.energy * 0.9)) % 1;
        bgCtx.lineWidth = 1.6;
        for (let i = 0; i < frames; i++) {
          const z = (i / frames + speed / frames) % 1;
          const scaleZ = Math.pow(z, 2.2);
          const rad = cardR * 0.65 + scaleZ * Math.hypot(W, H) * 0.62;
          const alpha = clamp(Math.sin(z * Math.PI) * (0.14 + vibeState.bass * 0.26) * inten, 0, 0.42);
          const col = i % 2 === 0 ? `${r2},${g2},${b2}` : `${r1},${g1},${b1}`;
          bgCtx.strokeStyle = `rgba(${col},${alpha.toFixed(3)})`;
          bgCtx.save();
          bgCtx.translate(cxPx, cyPx);
          bgCtx.rotate(timeSec * 0.22 + z * 0.65);
          bgCtx.beginPath();
          const sides = 6;
          for (let s = 0; s <= sides; s++) {
            const a = (s / sides) * Math.PI * 2;
            const px = Math.cos(a) * rad * 1.15;
            const py = Math.sin(a) * rad * 0.85;
            if (s === 0) bgCtx.moveTo(px, py);
            else bgCtx.lineTo(px, py);
          }
          bgCtx.stroke();
          bgCtx.restore();
        }
      } else if (vibeId === 'chill') {
        // Fitas de aurora líquida ondulando com os médios
        for (let band = 0; band < 3; band++) {
          const col = band === 1 ? `${r2},${g2},${b2}` : `${r1},${g1},${b1}`;
          const alpha = clamp((0.12 + vibeState.mid * 0.14) * inten, 0, 0.28);
          bgCtx.strokeStyle = `rgba(${col},${alpha.toFixed(3)})`;
          bgCtx.lineWidth = 28 + band * 14;
          bgCtx.lineCap = 'round';
          bgCtx.beginPath();
          const baseY = H * (0.28 + band * 0.22);
          for (let x = -20; x <= W + 20; x += W / 16) {
            const wave = Math.sin(x * 0.0032 + timeSec * (0.5 + band * 0.2) + band) * (32 + vibeState.bass * 54);
            const y = baseY + wave;
            if (x === -20) bgCtx.moveTo(x, y);
            else bgCtx.lineTo(x, y);
          }
          bgCtx.stroke();
        }
      }

      // 1C. Halo Radial de Áudio abraçando simetricamente o Cartão da Capa (raios espelhados + aura)
      const pulseK = 1.03 + vibeState.sub * 0.065 * inten;
      const rxBase = cardRx * pulseK;
      const ryBase = cardRy * pulseK;
      const baseR = Math.max(rxBase, ryBase);
      const spokes = 68;
      const rotBase = timeSec * (0.14 * vibeMeta.motion);

      // Brilho central difuso atrás da capa
      const haloGlow = bgCtx.createRadialGradient(cxPx, cyPx, baseR * 0.62, cxPx, cyPx, baseR * (1.85 + vibeState.beat * 0.55));
      haloGlow.addColorStop(0, `rgba(${r1},${g1},${b1},${clamp((0.24 + vibeState.beat * 0.3) * inten, 0, 0.58).toFixed(3)})`);
      haloGlow.addColorStop(0.55, `rgba(${r2},${g2},${b2},${clamp((0.12 + vibeState.high * 0.22) * inten, 0, 0.4).toFixed(3)})`);
      haloGlow.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = haloGlow;
      bgCtx.beginPath();
      bgCtx.arc(cxPx, cyPx, baseR * (1.85 + vibeState.beat * 0.55), 0, Math.PI * 2);
      bgCtx.fill();

      // Raios do espectro elíptico abraçando o card por igual nos 4 lados
      bgCtx.lineCap = 'round';
      for (let i = 0; i < spokes; i++) {
        const halfIdx = i < spokes / 2 ? i : spokes - 1 - i;
        let amp = 0;
        if (freq && freq.length >= 32) {
          const bin = Math.min(freq.length - 1, 1 + Math.floor((halfIdx / (spokes / 2)) * Math.min(54, freq.length - 2)));
          amp = Math.pow(freq[bin] / 255, 1.45);
        } else {
          amp = Math.pow(0.25 + 0.45 * vibeState.energy + 0.3 * Math.sin(halfIdx * 0.45 - timeSec * 5), 1.4);
        }
        const len = (7 + amp * (46 + vibeState.drop * 34) * inten) * (W < 1000 ? 0.8 : 1);
        const ang = (i / spokes) * Math.PI * 2 + rotBase;
        const cos = Math.cos(ang), sin = Math.sin(ang);
        const mix = halfIdx / (spokes / 2);
        const rr = Math.round(r1 + (r2 - r1) * mix);
        const gg = Math.round(g1 + (g2 - g1) * mix);
        const bb = Math.round(b1 + (b2 - b1) * mix);
        const al = clamp(0.2 + amp * 0.74, 0.16, 0.9);
        bgCtx.strokeStyle = `rgba(${rr},${gg},${bb},${al.toFixed(3)})`;
        bgCtx.lineWidth = 1.8 + amp * 2.2;
        const x0 = cxPx + cos * rxBase;
        const y0 = cyPx + sin * ryBase;
        bgCtx.beginPath();
        bgCtx.moveTo(x0, y0);
        bgCtx.lineTo(x0 + cos * len, y0 + sin * len);
        bgCtx.stroke();
      }

      // 1D. Ondas de choque estilo After Effects Saber (aura suave + núcleo luminoso)
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.life -= dt * rg.speed;
        if (rg.life <= 0) { rings.splice(i, 1); continue; }
        const prog = 1 - rg.life;
        const curR = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - prog, 2.6));
        const al = clamp(rg.life * rg.life * 0.72 * inten, 0, 0.82);
        const [cr, cg, cb] = rg.color;
        // Aura larga
        bgCtx.strokeStyle = `rgba(${cr},${cg},${cb},${(al * 0.28).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(4, rg.width * rg.life * 4.5);
        bgCtx.beginPath();
        bgCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
        bgCtx.stroke();
        // Núcleo especular nítido
        bgCtx.strokeStyle = `rgba(255,255,255,${(al * 0.88).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(1, rg.width * rg.life * 0.75);
        bgCtx.beginPath();
        bgCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
        bgCtx.stroke();
      }

      // 1E. Partículas físicas (embers, bokeh, shards, sparks, speed-streaks)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt * p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        const boost = 1 + vibeState.beat * 1.4;
        p.x += p.vx * dt * boost;
        p.y += p.vy * dt * boost;
        const [pr, pg, pb] = p.color;
        const al = clamp(Math.sin(p.life * Math.PI) * 0.85 * inten, 0, 0.9);
        if (p.kind === 'bokeh') {
          const g = bgCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          g.addColorStop(0, `rgba(${pr},${pg},${pb},${(al * 0.34).toFixed(3)})`);
          g.addColorStop(0.6, `rgba(${pr},${pg},${pb},${(al * 0.14).toFixed(3)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          bgCtx.fillStyle = g;
          bgCtx.beginPath();
          bgCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          bgCtx.fill();
        } else if (p.kind === 'streak') {
          bgCtx.strokeStyle = `rgba(${pr},${pg},${pb},${al.toFixed(3)})`;
          bgCtx.lineWidth = p.size;
          bgCtx.beginPath();
          bgCtx.moveTo(p.x, p.y);
          bgCtx.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055);
          bgCtx.stroke();
        } else if (p.kind === 'shard') {
          bgCtx.save();
          bgCtx.translate(p.x, p.y);
          bgCtx.rotate(p.rot + timeSec * 4);
          bgCtx.fillStyle = `rgba(${pr},${pg},${pb},${al.toFixed(3)})`;
          bgCtx.beginPath();
          bgCtx.moveTo(0, -p.size);
          bgCtx.lineTo(p.size * 0.55, 0);
          bgCtx.lineTo(0, p.size);
          bgCtx.lineTo(-p.size * 0.55, 0);
          bgCtx.closePath();
          bgCtx.fill();
          bgCtx.restore();
        } else {
          bgCtx.fillStyle = `rgba(${pr},${pg},${pb},${al.toFixed(3)})`;
          bgCtx.beginPath();
          bgCtx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, Math.PI * 2);
          bgCtx.fill();
        }
      }

      bgCtx.restore();
    }

    // =================== 2. FOREGROUND EDIT OVERLAY CANVAS ===================
    if (canDrawFg) {
      const hasFgWork = flares.length > 0 || bolts.length > 0 || flashAlpha > 0.002 || vibeState.drop > 0.25 || camRgb > 0.22;
      if (!hasFgWork) {
        if (fgDirty) { fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height); fgDirty = false; }
      } else {
        fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fgCtx.clearRect(0, 0, W, H);
        fgDirty = true;

        fgCtx.save();
        fgCtx.globalCompositeOperation = 'screen';

        // 2A. Anamorphic Horizontal Lens Flares
        for (let i = flares.length - 1; i >= 0; i--) {
          const fl = flares[i];
          fl.life -= dt * 2.2;
          if (fl.life <= 0) { flares.splice(i, 1); continue; }
          const [fr, fg, fb] = fl.color;
          const al = clamp(fl.life * fl.life * 0.55 * fl.strength, 0, 0.65);
          const half = fl.span * (0.45 + (1 - fl.life) * 0.55);
          const lg = fgCtx.createLinearGradient(fl.x - half, fl.y, fl.x + half, fl.y);
          lg.addColorStop(0, 'rgba(0,0,0,0)');
          lg.addColorStop(0.35, `rgba(${fr},${fg},${fb},${(al * 0.45).toFixed(3)})`);
          lg.addColorStop(0.5, `rgba(255,255,255,${al.toFixed(3)})`);
          lg.addColorStop(0.65, `rgba(${fr},${fg},${fb},${(al * 0.45).toFixed(3)})`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          fgCtx.fillStyle = lg;
          const h = 2.5 + fl.life * 6;
          fgCtx.fillRect(fl.x - half, fl.y - h * 0.5, half * 2, h);
        }

        // 2B. Raios elétricos (thunder/electric cue)
        for (let i = bolts.length - 1; i >= 0; i--) {
          const bt = bolts[i];
          bt.life -= dt * 4.5;
          if (bt.life <= 0) { bolts.splice(i, 1); continue; }
          const [br, bgC, bb] = bt.color;
          fgCtx.strokeStyle = `rgba(${br},${bgC},${bb},${clamp(bt.life * 0.9, 0, 0.95).toFixed(3)})`;
          fgCtx.lineWidth = 2.5 * bt.life;
          fgCtx.beginPath();
          bt.pts.forEach((pt, idx) => (idx === 0 ? fgCtx.moveTo(pt.x, pt.y) : fgCtx.lineTo(pt.x, pt.y)));
          fgCtx.stroke();
        }

        // 2C. Speed-lines de borda durante DROP explosivo
        if (vibeState.drop > 0.25 && (vibeId === 'hype' || vibeId === 'drift' || vibeId === 'neon')) {
          const lines = 22;
          const dAl = clamp((vibeState.drop - 0.25) * 0.42 * inten, 0, 0.35);
          fgCtx.strokeStyle = `rgba(${r2},${g2},${b2},${dAl.toFixed(3)})`;
          fgCtx.lineWidth = 1.6;
          for (let i = 0; i < lines; i++) {
            const ang = (i / lines) * Math.PI * 2 + timeSec * 0.8;
            const rIn = Math.min(W, H) * (0.42 + ((i * 19 + Math.floor(timeSec * 30)) % 10) * 0.025);
            const rOut = Math.hypot(W, H) * 0.68;
            fgCtx.beginPath();
            fgCtx.moveTo(cxPx + Math.cos(ang) * rIn, cyPx + Math.sin(ang) * rIn);
            fgCtx.lineTo(cxPx + Math.cos(ang) * rOut, cyPx + Math.sin(ang) * rOut);
            fgCtx.stroke();
          }
        }

        // 2D. Glitch scan-tear cromático nos snares fortes (drift/hype)
        if (camRgb > 0.38 && (vibeId === 'drift' || vibeId === 'hype')) {
          const tears = 2;
          for (let t = 0; t < tears; t++) {
            const ty = ((Math.sin(timeSec * 41 + t * 13) * 0.5 + 0.5) * H);
            const th = 2 + (t % 2) * 3;
            fgCtx.fillStyle = t === 0
              ? `rgba(255,30,90,${(camRgb * 0.22).toFixed(3)})`
              : `rgba(0,235,255,${(camRgb * 0.22).toFixed(3)})`;
            fgCtx.fillRect(0, ty, W, th);
          }
        }

        // 2E. Exposure Flash Frame cinematográfico (suave e controlado)
        if (flashAlpha > 0.002) {
          const [fr, fg, fb] = flashColor;
          fgCtx.fillStyle = `rgba(${fr},${fg},${fb},${clamp(flashAlpha, 0, 0.18).toFixed(3)})`;
          fgCtx.fillRect(0, 0, W, H);
        }

        fgCtx.restore();
      }
    }
  }

  return {
    bgCanvas,
    fgCanvas,
    syncSize,
    setPalette,
    triggerEvent,
    render,
    clear,
  };
}
