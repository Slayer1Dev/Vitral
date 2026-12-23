// Vitral 2.0.1 — Palco Visual "Cena Viva" (Warp 3D, God-Rays, Onda Líquida, Ecos de Capa e Câmera Edit).
import { VIBES } from './vibe-engine.mjs';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function parseRgb(str, fallback) {
  if (!str) return fallback;
  const p = str.split(',').map((n) => parseInt(n.trim(), 10));
  return p.length === 3 && p.every(Number.isFinite) ? p : fallback;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function createVisualStage({
  root, bg, stage, card, glow, editLayer, el, cfg, S, glassBuilds, glassRO,
}) {
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const bgCanvas = el('canvas', 'vt-stage-bg');
  const bgCtx = bgCanvas.getContext('2d');
  glow.before(bgCanvas);

  const fgCanvas = el('canvas', 'vt-stage-fg');
  const fgCtx = fgCanvas.getContext('2d');
  editLayer.after(fgCanvas);

  const grainEl = el('div', 'vt-film-grain');
  const barsTop = el('div', 'vt-cinema-bar top');
  const barsBot = el('div', 'vt-cinema-bar bot');
  fgCanvas.after(grainEl, barsTop, barsBot);

  // Textura de granulação 35mm pré-renderizada (0% CPU por frame)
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
        d[i + 3] = 32;
      }
      gx.putImageData(img, 0, 0);
      if (typeof gc.toDataURL === 'function') {
        grainEl.style.backgroundImage = `url("${gc.toDataURL('image/png')}")`;
      }
    }
  } catch {}

  const canDrawBg = !!(bgCtx && typeof bgCtx.beginPath === 'function' && typeof bgCtx.createRadialGradient === 'function' && typeof bgCtx.quadraticCurveTo === 'function');
  const canDrawFg = !!(fgCtx && typeof fgCtx.beginPath === 'function' && typeof fgCtx.createLinearGradient === 'function');

  let W = 0, H = 0, dpr = 1;
  let cardCx = 0.5, cardCy = 0.58, cardW = 240, cardH = 290, cardRadius = 26;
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
      cardW = r.width;
      cardH = r.height;
      cardRadius = Math.max(14, r.width * 0.115);
    } else {
      cardCx = 0.5;
      cardCy = 0.58;
      cardW = Math.min(W, H) * 0.28;
      cardH = cardW * 1.18;
      cardRadius = 26;
    }
  };

  if (glassBuilds && glassRO) {
    glassBuilds.set(bgCanvas, syncSize);
    glassRO.observe(bgCanvas);
  }

  let ac1 = [235, 240, 250];
  let ac2 = [155, 205, 255];
  let isMono = false;

  function setPalette(primaryStr, secondaryStr, monochrome = false) {
    ac1 = parseRgb(primaryStr, ac1);
    ac2 = parseRgb(secondaryStr, ac2);
    isMono = !!monochrome;
  }

  // Campo de estrelas / partículas 3D em profundidade Z (perspectiva real de warp/edit)
  const STAR_COUNT = 78;
  const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: (Math.random() - 0.5) * 2.2,
    y: (Math.random() - 0.5) * 1.8,
    z: 0.12 + Math.random() * 0.95,
    pz: 1,
    tint: Math.random() < 0.55 ? 0 : 1,
    size: 0.8 + Math.random() * 1.8,
  }));

  const particles = [];
  const cardEchoes = []; // Ecos no formato exato do cartão da capa (zero linhas feias!)
  const shockRings = [];
  const flares = [];
  const bolts = [];
  const MAX_PARTICLES = 90;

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

  function spawnCardEcho(opts = {}) {
    if (cardEchoes.length >= 6) cardEchoes.shift();
    cardEchoes.push({
      life: 1,
      speed: opts.speed ?? 1.55,
      scaleMax: opts.scaleMax ?? 1.72,
      color: opts.color || ac2,
      width: opts.width ?? 2.6,
    });
  }

  function spawnRing(x, y, opts = {}) {
    if (shockRings.length >= 8) shockRings.shift();
    shockRings.push({
      x, y,
      r: opts.r0 ?? 24,
      maxR: opts.maxR ?? Math.hypot(W, H) * 0.44,
      life: 1,
      speed: opts.speed ?? 1.75,
      width: opts.width ?? 2.8,
      color: opts.color || ac2,
    });
  }

  function spawnFlare(yFrac, color, strength = 0.85) {
    if (flares.length >= 5) flares.shift();
    flares.push({
      y: yFrac * H,
      x: (0.2 + Math.random() * 0.6) * W,
      color: color || ac2,
      life: 1,
      strength,
      span: W * (0.62 + Math.random() * 0.4),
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
          y: H + Math.random() * 30,
          vx: (Math.random() - 0.5) * 40,
          vy: -(95 + Math.random() * 210),
          size: 1.5 + Math.random() * 3.2,
          life: 1,
          decay: 0.36 + Math.random() * 0.42,
          color: Math.random() < 0.55 ? [255, 130, 35] : [255, 224, 130],
        });
      } else if (kind === 'bokeh' || kind === 'dream') {
        particles.push({
          kind: 'bokeh',
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 16,
          vy: -(6 + Math.random() * 18),
          size: 22 + Math.random() * 56,
          life: 1,
          decay: 0.14 + Math.random() * 0.14,
          color: Math.random() < 0.5 ? ac1 : ac2,
        });
      } else if (kind === 'ice') {
        const sp = 160 + Math.random() * 340;
        particles.push({
          kind: 'shard',
          x: cx, y: cy,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 4 + Math.random() * 6,
          rot: ang,
          life: 1,
          decay: 0.72 + Math.random() * 0.55,
          color: Math.random() < 0.5 ? [145, 240, 255] : [248, 252, 255],
        });
      } else if (kind === 'wealth') {
        const sp = 90 + Math.random() * 260;
        particles.push({
          kind: 'spark',
          x: cx + (Math.random() - 0.5) * W * 0.36,
          y: cy + (Math.random() - 0.5) * H * 0.2,
          vx: Math.cos(ang) * sp * 0.45,
          vy: -(90 + Math.random() * 190),
          size: 2 + Math.random() * 3.8,
          life: 1,
          decay: 0.55 + Math.random() * 0.45,
          color: Math.random() < 0.6 ? [255, 212, 74] : [255, 248, 200],
        });
      } else if (kind === 'speed') {
        const sp = 560 + Math.random() * 720;
        particles.push({
          kind: 'streak',
          x: cx + Math.cos(ang) * (cardW * 0.42),
          y: cy + Math.sin(ang) * (cardH * 0.42),
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 1.4 + Math.random() * 2.2,
          life: 1,
          decay: 1.35 + Math.random() * 0.85,
          color: Math.random() < 0.5 ? [255, 255, 255] : ac2,
        });
      } else {
        const sp = 180 + Math.random() * 380;
        particles.push({
          kind: 'spark',
          x: cx, y: cy,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          size: 1.4 + Math.random() * 2.8,
          life: 1,
          decay: 0.9 + Math.random() * 0.7,
          color: Math.random() < 0.5 ? [255, 255, 255] : ac2,
        });
      }
    }
  }

  function spawnBolt() {
    if (bolts.length >= 3) bolts.shift();
    const startX = W * (0.2 + Math.random() * 0.6);
    const pts = [{ x: startX, y: 0 }];
    let x = startX, y = 0;
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      x += (Math.random() - 0.5) * W * 0.1;
      y = (H / steps) * i;
      pts.push({ x, y });
    }
    bolts.push({ pts, life: 1, color: [165, 238, 255] });
  }

  function triggerEvent(kind = 'impact', strength = 1, origin = 'center') {
    if (reducedMotion() || document.hidden || S.orig) return;
    if (!W || !H) syncSize();
    const inten = clamp((cfg.fxIntensity ?? 1) * strength, 0.2, 2.0);
    const ox = origin === 'lyrics' ? W * 0.72 : W * cardCx;
    const oy = origin === 'lyrics' ? H * 0.58 : H * cardCy;

    if (kind === 'impact' || kind === 'clap') {
      spawnCardEcho({ color: ac2, width: 3.0, speed: 1.75, scaleMax: 1.68 });
      if (origin === 'lyrics') spawnRing(ox, oy, { color: ac2, width: 2.6, speed: 1.9, maxR: Math.min(W, H) * 0.34 });
      spawnParticles(Math.round(14 * inten), 'spark', ox, oy);
      spawnFlare(oy / H, ac2, 0.9 * inten);
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.044 * inten);
        camRot = rollSign * 0.62 * inten;
        camShakeX = (Math.random() - 0.5) * 14 * inten;
        camShakeY = (Math.random() - 0.5) * 9 * inten;
        camRgb = Math.max(camRgb, 0.95 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.13, 0.075 * inten));
        flashColor = [255, 255, 255];
      }
    } else if (kind === 'drop') {
      spawnCardEcho({ color: ac1, width: 3.8, speed: 1.35, scaleMax: 1.95 });
      spawnCardEcho({ color: ac2, width: 2.2, speed: 1.95, scaleMax: 1.62 });
      spawnParticles(Math.round(28 * inten), 'speed', W * cardCx, H * cardCy);
      spawnParticles(Math.round(16 * inten), 'spark', W * cardCx, H * cardCy);
      spawnFlare(cardCy, ac2, 1.0 * inten);
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.064 * inten);
        camRot = rollSign * 0.9 * inten;
        camShakeX = (Math.random() - 0.5) * 18 * inten;
        camShakeY = (Math.random() - 0.5) * 14 * inten;
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.15, 0.10 * inten));
        flashColor = [255, 255, 255];
      }
    } else if (kind === 'fire') {
      spawnParticles(Math.round(24 * inten), 'ember');
      spawnFlare(0.72, [255, 125, 35], 0.72 * inten);
      flashAlpha = Math.max(flashAlpha, 0.06 * inten);
      flashColor = [255, 115, 30];
    } else if (kind === 'ice') {
      spawnCardEcho({ color: [145, 240, 255], width: 2.8, speed: 1.65 });
      spawnParticles(Math.round(22 * inten), 'ice', ox, oy);
      spawnFlare(oy / H, [165, 244, 255], 0.9 * inten);
    } else if (kind === 'wealth') {
      spawnParticles(Math.round(22 * inten), 'wealth', ox, oy);
      spawnFlare(0.46, [255, 215, 80], 0.82 * inten);
    } else if (kind === 'speed') {
      spawnParticles(Math.round(26 * inten), 'speed', W * cardCx, H * cardCy);
      spawnCardEcho({ color: ac2, width: 2.6, speed: 2.1, scaleMax: 1.8 });
      if (cfg.cameraFx) {
        camZoom = Math.max(camZoom, 0.05 * inten);
        camRgb = Math.max(camRgb, 0.78 * inten);
      }
    } else if (kind === 'electric') {
      spawnBolt();
      spawnBolt();
      spawnCardEcho({ color: [145, 238, 255], width: 3.2, speed: 2.1 });
      if (cfg.cameraFx) {
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, 0.11 * inten);
        flashColor = [175, 240, 255];
      }
    } else if (kind === 'dream') {
      spawnParticles(Math.round(12 * inten), 'bokeh');
    } else if (kind === 'track') {
      spawnCardEcho({ color: ac2, width: 2.6, speed: 1.3, scaleMax: 1.65 });
      spawnFlare(cardCy, ac2, 0.65);
    }
  }

  function clear() {
    particles.length = 0;
    cardEchoes.length = 0;
    shockRings.length = 0;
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

    // Reage aos eventos reais de áudio
    if (active && S.playing && !rm) {
      if (vibeState.isDropStart) {
        triggerEvent('drop', 1.15);
      } else if (vibeState.isKick) {
        const k = vibeState.kickHit * inten * vibeMeta.camera;
        if (cfg.cameraFx) {
          rollSign = -rollSign;
          camZoom = Math.max(camZoom, clamp(k * 0.036, 0.01, 0.056));
          camRot = clamp(rollSign * k * 0.45, -0.95, 0.95);
          if (vibeId === 'drift' || vibeId === 'hype' || vibeState.drop > 0.25) {
            camShakeX += (Math.random() - 0.5) * 9 * k;
            camShakeY += (Math.random() - 0.5) * 7 * k;
            camRgb = Math.max(camRgb, clamp(k * 0.65, 0, 1));
          }
        }
        if (cfg.stageFx) {
          if (vibeState.kickHit > 0.5 || vibeState.drop > 0.22) {
            spawnCardEcho({
              color: vibeState.drop > 0.3 ? ac2 : ac1,
              width: 1.8 + vibeState.kickHit * 2.0,
              speed: 1.5 + vibeMeta.motion * 0.3,
              scaleMax: 1.52 + vibeState.drop * 0.35,
            });
          }
          if (vibeId === 'drift') spawnParticles(Math.round(5 * inten), 'speed');
          else if (vibeId === 'hype' && vibeState.kickHit > 0.62) spawnParticles(Math.round(4 * inten), 'spark');
        }
      }
      if (vibeState.isSnare && cfg.cameraFx && (vibeId === 'hype' || vibeId === 'drift' || vibeId === 'neon' || vibeState.drop > 0.3)) {
        camRgb = Math.max(camRgb, clamp(vibeState.snareHit * 0.72 * inten, 0, 1));
        if (vibeState.snareHit > 0.62) spawnFlare(0.32 + Math.random() * 0.38, ac2, 0.55 * inten);
      }
      if (cfg.stageFx && particles.length < MAX_PARTICLES * 0.65) {
        if ((vibeId === 'cinema' || vibeId === 'chill') && Math.random() < dt * 3.8 * inten) {
          spawnParticles(1, 'bokeh');
        } else if (vibeId === 'hype' && vibeState.energy > 0.42 && Math.random() < dt * 5 * inten) {
          spawnParticles(1, 'ember');
        }
      }
    }

    // Decaimento suave da câmera
    const camDecay = Math.pow(0.0016, dt);
    const rgbDecay = Math.pow(0.0007, dt);
    camZoom *= camDecay;
    camShakeX *= camDecay;
    camShakeY *= camDecay;
    camRot *= camDecay;
    camRgb *= rgbDecay;
    flashAlpha = Math.max(0, flashAlpha - dt * 2.0);
    if (camZoom < 0.0005) camZoom = 0;
    if (Math.abs(camShakeX) < 0.08) camShakeX = 0;
    if (Math.abs(camShakeY) < 0.08) camShakeY = 0;
    if (Math.abs(camRot) < 0.01) camRot = 0;
    if (camRgb < 0.005) camRgb = 0;

    const allowCam = active && cfg.cameraFx && !rm;
    const scale = allowCam ? (1 + camZoom + vibeState.sub * 0.015 * inten * vibeMeta.camera) : 1;
    const cx = allowCam ? camShakeX : 0;
    const cy = allowCam ? camShakeY : 0;
    const rot = allowCam ? camRot : 0;
    const rgb = allowCam ? camRgb : 0;

    const wantBars = active && cfg.cinemaFx && !rm
      ? clamp((vibeMeta.bars * 0.65 + vibeState.drop * 0.52) * (S.playing ? 1 : 0.25), 0, 1)
      : 0;
    const wantGrain = active && cfg.cinemaFx && !rm
      ? clamp((vibeMeta.grain + vibeState.drop * 0.06) * Math.min(1.2, inten), 0, 0.3)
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

    if (!active || !cfg.stageFx || rm || (!S.playing && !particles.length && !cardEchoes.length && !shockRings.length && !flares.length && flashAlpha <= 0.002)) {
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

      // 1A. Iluminação volumétrica cinematográfica (sutil e profunda — sem mancha lavada!)
      const spotAlpha = (isMono ? 0.14 : 0.18) * inten * (0.6 + vibeState.energy * 0.7 + vibeState.drop * 0.45);
      const sx1 = W * (0.22 + Math.sin(timeSec * 0.36 * vibeMeta.motion) * 0.12);
      const sy1 = H * (0.28 + Math.cos(timeSec * 0.28 * vibeMeta.motion) * 0.12);
      const gSpot1 = bgCtx.createRadialGradient(sx1, sy1, 0, sx1, sy1, Math.max(W, H) * (0.42 + vibeState.bass * 0.12));
      gSpot1.addColorStop(0, `rgba(${r1},${g1},${b1},${clamp(spotAlpha, 0, 0.36).toFixed(3)})`);
      gSpot1.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = gSpot1;
      bgCtx.fillRect(0, 0, W, H);

      const sx2 = W * (0.78 + Math.cos(timeSec * 0.32 * vibeMeta.motion) * 0.12);
      const sy2 = H * (0.66 + Math.sin(timeSec * 0.4 * vibeMeta.motion) * 0.12);
      const gSpot2 = bgCtx.createRadialGradient(sx2, sy2, 0, sx2, sy2, Math.max(W, H) * (0.4 + vibeState.high * 0.14));
      gSpot2.addColorStop(0, `rgba(${r2},${g2},${b2},${clamp(spotAlpha * 0.9, 0, 0.34).toFixed(3)})`);
      gSpot2.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = gSpot2;
      bgCtx.fillRect(0, 0, W, H);

      // 1B. Feixes volumétricos de show (God-Rays) varrendo do topo em Hype / Neon / Drift
      if (vibeId === 'hype' || vibeId === 'neon' || vibeId === 'drift') {
        const beams = vibeId === 'neon' ? 5 : 3;
        const bAl = clamp((0.055 + vibeState.mid * 0.12 + vibeState.drop * 0.15) * inten, 0, 0.28);
        for (let i = 0; i < beams; i++) {
          const ox = W * ((i + 0.5) / beams);
          const oy = -H * 0.08;
          const sway = Math.sin(timeSec * (0.65 + i * 0.22) * vibeMeta.motion + i * 1.9) * 0.34;
          const ang = Math.PI * 0.5 + sway;
          const spread = 0.055 + vibeState.bass * 0.035;
          const len = H * 1.25;
          const col = i % 2 === 0 ? `${r2},${g2},${b2}` : `${r1},${g1},${b1}`;
          const lg = bgCtx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
          lg.addColorStop(0, `rgba(${col},${bAl.toFixed(3)})`);
          lg.addColorStop(0.6, `rgba(${col},${(bAl * 0.25).toFixed(3)})`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          bgCtx.fillStyle = lg;
          bgCtx.beginPath();
          bgCtx.moveTo(ox, oy);
          bgCtx.lineTo(ox + Math.cos(ang - spread) * len, oy + Math.sin(ang - spread) * len);
          bgCtx.lineTo(ox + Math.cos(ang + spread) * len, oy + Math.sin(ang + spread) * len);
          bgCtx.closePath();
          bgCtx.fill();
        }
      }

      // 1C. Túnel geométrico em perspectiva (Phonk / Drift)
      if (vibeId === 'drift') {
        const frames = 6;
        const speed = (timeSec * (0.72 + vibeState.energy * 0.95)) % 1;
        bgCtx.lineWidth = 1.4;
        for (let i = 0; i < frames; i++) {
          const z = (i / frames + speed / frames) % 1;
          const sz = Math.pow(z, 2.2);
          const rw = cardW * 0.8 + sz * W * 0.88;
          const rh = cardH * 0.8 + sz * H * 0.88;
          const al = clamp(Math.sin(z * Math.PI) * (0.12 + vibeState.bass * 0.24) * inten, 0, 0.38);
          bgCtx.strokeStyle = i % 2 === 0 ? `rgba(${r2},${g2},${b2},${al.toFixed(3)})` : `rgba(${r1},${g1},${b1},${al.toFixed(3)})`;
          bgCtx.save();
          bgCtx.translate(cxPx, cyPx);
          bgCtx.rotate(Math.sin(timeSec * 0.35) * 0.08 + z * 0.14);
          drawRoundedRect(bgCtx, -rw / 2, -rh / 2, rw, rh, cardRadius * (1 + sz * 2));
          bgCtx.stroke();
          bgCtx.restore();
        }
      }

      // 1D. Campo 3D Warp Hyperspace (profundidade Z real acelerando no grave e drops!)
      const warpSpeed = S.playing
        ? (vibeId === 'chill' || vibeId === 'cinema' ? 0.14 : 0.42 + vibeState.energy * 0.85 + vibeState.beat * 1.15 + vibeState.drop * 1.8) * vibeMeta.motion
        : 0.05;
      bgCtx.lineCap = 'round';
      for (let i = 0; i < STAR_COUNT; i++) {
        const st = stars[i];
        st.pz = st.z;
        st.z -= dt * warpSpeed * 0.42;
        if (st.z <= 0.06) {
          st.x = (Math.random() - 0.5) * 2.2;
          st.y = (Math.random() - 0.5) * 1.8;
          st.z = 1.0;
          st.pz = 1.0;
        }
        const sx = cxPx + (st.x / st.z) * (W * 0.44);
        const sy = cyPx + (st.y / st.z) * (H * 0.44);
        const px = cxPx + (st.x / Math.min(1.1, st.pz + warpSpeed * 0.032)) * (W * 0.44);
        const py = cyPx + (st.y / Math.min(1.1, st.pz + warpSpeed * 0.032)) * (H * 0.44);
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
        const depthFade = clamp(1 - st.z, 0, 1);
        const al = clamp(depthFade * (0.32 + vibeState.energy * 0.42 + vibeState.drop * 0.3) * inten, 0, 0.82);
        const col = st.tint === 0 ? `rgba(255,255,255,${al.toFixed(3)})` : `rgba(${r2},${g2},${b2},${al.toFixed(3)})`;
        if (warpSpeed > 0.38) {
          bgCtx.strokeStyle = col;
          bgCtx.lineWidth = st.size * (0.5 + depthFade * 1.1);
          bgCtx.beginPath();
          bgCtx.moveTo(px, py);
          bgCtx.lineTo(sx, sy);
          bgCtx.stroke();
        } else {
          bgCtx.fillStyle = col;
          bgCtx.beginPath();
          bgCtx.arc(sx, sy, st.size * (0.6 + depthFade * 1.1), 0, Math.PI * 2);
          bgCtx.fill();
        }
      }

      // 1E. Onda Líquida de Áudio no horizonte inferior (suave, orgânica, dual-layer spline)
      const wavePts = 42;
      const baseY = H * 0.89;
      for (let layer = 0; layer < 2; layer++) {
        const col = layer === 0 ? `${r1},${g1},${b1}` : `${r2},${g2},${b2}`;
        const ampK = (layer === 0 ? 52 : 38) * inten * (0.65 + vibeState.energy * 0.8 + vibeState.drop * 0.55);
        const al = clamp((layer === 0 ? 0.24 : 0.32) + vibeState.beat * 0.28, 0.14, 0.62);
        bgCtx.strokeStyle = `rgba(${col},${al.toFixed(3)})`;
        bgCtx.lineWidth = layer === 0 ? 2.6 : 1.7;
        bgCtx.beginPath();
        let prevX = 0, prevY = baseY;
        for (let i = 0; i <= wavePts; i++) {
          const u = i / wavePts;
          const x = u * W;
          const env = Math.sin(u * Math.PI); // suaviza nas bordas esquerda/direita
          let specVal = 0;
          if (freq && freq.length >= 32) {
            const sym = Math.abs(u - 0.5) * 2;
            const bin = Math.min(freq.length - 1, 1 + Math.floor(sym * 44) + layer * 4);
            specVal = Math.pow(freq[bin] / 255, 1.5);
          } else {
            specVal = 0.28 + 0.35 * vibeState.energy + 0.28 * Math.sin(u * 14 - timeSec * (3.2 + layer) + layer * 1.8);
          }
          const ripple = Math.sin(u * 10 + timeSec * (2.1 - layer * 0.6) + layer * 2.2) * (10 + vibeState.mid * 18);
          const y = baseY - (specVal * ampK + ripple) * env;
          if (i === 0) {
            bgCtx.moveTo(x, y);
          } else {
            const mx = (prevX + x) * 0.5;
            const my = (prevY + y) * 0.5;
            bgCtx.quadraticCurveTo(prevX, prevY, mx, my);
          }
          prevX = x;
          prevY = y;
        }
        bgCtx.stroke();
      }

      // 1F. Ecos de silhueta exata do Cartão da Capa (substitui linhas radiais com estética pro Apple/AE!)
      for (let i = cardEchoes.length - 1; i >= 0; i--) {
        const ec = cardEchoes[i];
        ec.life -= dt * ec.speed;
        if (ec.life <= 0) { cardEchoes.splice(i, 1); continue; }
        const prog = 1 - ec.life;
        const sc = 1 + (ec.scaleMax - 1) * (1 - Math.pow(1 - prog, 2.5));
        const ew = cardW * sc;
        const eh = cardH * sc;
        const er = cardRadius * sc;
        const al = clamp(ec.life * ec.life * 0.62 * inten, 0, 0.72);
        const [cr, cg, cb] = ec.color;
        // Aura difusa
        bgCtx.strokeStyle = `rgba(${cr},${cg},${cb},${(al * 0.28).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(4, ec.width * ec.life * 4.2);
        drawRoundedRect(bgCtx, cxPx - ew / 2, cyPx - eh / 2, ew, eh, er);
        bgCtx.stroke();
        // Contorno cristalino
        bgCtx.strokeStyle = `rgba(255,255,255,${(al * 0.85).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(1, ec.width * ec.life * 0.75);
        drawRoundedRect(bgCtx, cxPx - ew / 2, cyPx - eh / 2, ew, eh, er);
        bgCtx.stroke();
      }

      // 1G. Ondas de impacto localizadas (ex: na palavra CLAP)
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const rg = shockRings[i];
        rg.life -= dt * rg.speed;
        if (rg.life <= 0) { shockRings.splice(i, 1); continue; }
        const prog = 1 - rg.life;
        const curR = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - prog, 2.6));
        const al = clamp(rg.life * rg.life * 0.65 * inten, 0, 0.78);
        const [cr, cg, cb] = rg.color;
        bgCtx.strokeStyle = `rgba(${cr},${cg},${cb},${(al * 0.3).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(3, rg.width * rg.life * 3.8);
        bgCtx.beginPath();
        bgCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
        bgCtx.stroke();
        bgCtx.strokeStyle = `rgba(255,255,255,${(al * 0.82).toFixed(3)})`;
        bgCtx.lineWidth = Math.max(1, rg.width * rg.life * 0.7);
        bgCtx.beginPath();
        bgCtx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
        bgCtx.stroke();
      }

      // 1H. Partículas físicas semânticas (embers, bokeh, shards, sparks, speed-streaks)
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
          g.addColorStop(0, `rgba(${pr},${pg},${pb},${(al * 0.3).toFixed(3)})`);
          g.addColorStop(0.6, `rgba(${pr},${pg},${pb},${(al * 0.1).toFixed(3)})`);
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
          const al = clamp(fl.life * fl.life * 0.52 * fl.strength, 0, 0.62);
          const half = fl.span * (0.45 + (1 - fl.life) * 0.55);
          const lg = fgCtx.createLinearGradient(fl.x - half, fl.y, fl.x + half, fl.y);
          lg.addColorStop(0, 'rgba(0,0,0,0)');
          lg.addColorStop(0.35, `rgba(${fr},${fg},${fb},${(al * 0.45).toFixed(3)})`);
          lg.addColorStop(0.5, `rgba(255,255,255,${al.toFixed(3)})`);
          lg.addColorStop(0.65, `rgba(${fr},${fg},${fb},${(al * 0.45).toFixed(3)})`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          fgCtx.fillStyle = lg;
          const h = 2 + fl.life * 5.5;
          fgCtx.fillRect(fl.x - half, fl.y - h * 0.5, half * 2, h);
        }

        // 2B. Raios elétricos
        for (let i = bolts.length - 1; i >= 0; i--) {
          const bt = bolts[i];
          bt.life -= dt * 4.5;
          if (bt.life <= 0) { bolts.splice(i, 1); continue; }
          const [br, bgC, bb] = bt.color;
          fgCtx.strokeStyle = `rgba(${br},${bgC},${bb},${clamp(bt.life * 0.9, 0, 0.95).toFixed(3)})`;
          fgCtx.lineWidth = 2.4 * bt.life;
          fgCtx.beginPath();
          bt.pts.forEach((pt, idx) => (idx === 0 ? fgCtx.moveTo(pt.x, pt.y) : fgCtx.lineTo(pt.x, pt.y)));
          fgCtx.stroke();
        }

        // 2C. Speed-lines de perímetro durante DROP explosivo
        if (vibeState.drop > 0.28 && (vibeId === 'hype' || vibeId === 'drift' || vibeId === 'neon')) {
          const lines = 20;
          const dAl = clamp((vibeState.drop - 0.28) * 0.36 * inten, 0, 0.3);
          fgCtx.strokeStyle = `rgba(${r2},${g2},${b2},${dAl.toFixed(3)})`;
          fgCtx.lineWidth = 1.4;
          for (let i = 0; i < lines; i++) {
            const ang = (i / lines) * Math.PI * 2 + timeSec * 0.7;
            const rIn = Math.min(W, H) * (0.46 + ((i * 19 + Math.floor(timeSec * 30)) % 10) * 0.024);
            const rOut = Math.hypot(W, H) * 0.68;
            fgCtx.beginPath();
            fgCtx.moveTo(cxPx + Math.cos(ang) * rIn, cyPx + Math.sin(ang) * rIn);
            fgCtx.lineTo(cxPx + Math.cos(ang) * rOut, cyPx + Math.sin(ang) * rOut);
            fgCtx.stroke();
          }
        }

        // 2D. Glitch scan-tear cromático nos snares fortes
        if (camRgb > 0.42 && (vibeId === 'drift' || vibeId === 'hype')) {
          for (let t = 0; t < 2; t++) {
            const ty = ((Math.sin(timeSec * 41 + t * 13) * 0.5 + 0.5) * H);
            const th = 1.8 + (t % 2) * 2.4;
            fgCtx.fillStyle = t === 0
              ? `rgba(255,30,90,${(camRgb * 0.18).toFixed(3)})`
              : `rgba(0,235,255,${(camRgb * 0.18).toFixed(3)})`;
            fgCtx.fillRect(0, ty, W, th);
          }
        }

        // 2E. Exposure Flash Frame cinematográfico
        if (flashAlpha > 0.002) {
          const [fr, fg, fb] = flashColor;
          fgCtx.fillStyle = `rgba(${fr},${fg},${fb},${clamp(flashAlpha, 0, 0.16).toFixed(3)})`;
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
