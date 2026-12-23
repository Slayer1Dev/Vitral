const LE_CPU = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const NEUTRAL_PX = LE_CPU ? 0xFF808080 : 0x808080FF;

export function fillLensPixels(d, w, h, r, bezel) {
  new Uint32Array(d.buffer).fill(NEUTRAL_PX);
  const hw = w / 2, hh = h / 2;
  r = Math.min(r, hw, hh);
  const b = Math.max(2, Math.min(bezel, hw, hh, r > 6 ? r : bezel));
  const pad = Math.ceil(Math.max(b, r)) + 1;
  const x0 = pad < w - pad ? pad : w, x1 = w - pad;
  const y0 = pad < h - pad ? pad : h, y1 = h - pad;
  for (let y = 0; y < h; y++) {
    const py = y + 0.5 - hh, ay = Math.abs(py) - (hh - r), sy = py < 0 ? -1 : 1;
    const skipMid = y >= y0 && y < y1;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (skipMid && x === x0) { x = x1 - 1; continue; }
      const px = x + 0.5 - hw, ax = Math.abs(px) - (hw - r), sx = px < 0 ? -1 : 1;
      let dist, nx = 0, ny = 0;
      if (ax > 0 && ay > 0) { const l = Math.hypot(ax, ay) || 1; dist = l - r; nx = (ax / l) * sx; ny = (ay / l) * sy; }
      else if (ax > ay) { dist = ax - r; nx = sx; }
      else { dist = ay - r; ny = sy; }
      const depth = -dist;
      if (depth < b) {
        const t = 1 - Math.max(depth, 0) / b, m = Math.pow(t, 1.72);
        const i = rowOff + x * 4;
        d[i] = 128 - nx * m * 127;
        d[i + 1] = 128 - ny * m * 127;
      }
    }
  }
  return d;
}

export function createLensMapper(doc = globalThis.document) {
  const lensCache = new Map();
  let lensCanvas = null;
  let lensCtx = null;

  return function lensMap(w, h, r, bezel) {
    const key = w + 'x' + h + ':' + Math.round(r) + ':' + bezel;
    const hit = lensCache.get(key);
    if (hit) {
      lensCache.delete(key);
      lensCache.set(key, hit);
      return hit;
    }
    if (!lensCanvas) {
      lensCanvas = doc.createElement('canvas');
      lensCtx = lensCanvas.getContext('2d');
    }
    lensCanvas.width = w;
    lensCanvas.height = h;
    const img = lensCtx.createImageData(w, h);
    fillLensPixels(img.data, w, h, r, bezel);
    lensCtx.putImageData(img, 0, 0);
    const url = lensCanvas.toDataURL('image/png');
    if (lensCache.size >= 32) lensCache.delete(lensCache.keys().next().value);
    lensCache.set(key, url);
    return url;
  };
}

export function accentFromImageData(d, bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }))) {
  for (let k = 0; k < 12; k++) { const b = bins[k]; b.w = b.r = b.g = b.b = 0; }
  let total = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (mx + mn) / 2, dl = mx - mn;
    if (dl < 0.08) continue;
    const s = dl / (1 - Math.abs(2 * l - 1) || 1);
    let hue = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
    hue = (hue * 60 + 360) % 360;
    const w = s * s * Math.max(0, 1 - Math.abs(l - 0.52) * 1.6);
    const bin = bins[Math.floor(hue / 30) % 12];
    bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w; total += w;
  }
  let best = bins[0];
  for (let k = 1; k < 12; k++) if (bins[k].w > best.w) best = bins[k];
  if (total < 6 || best.w <= 0) return { ac: [225, 225, 235], acl: [245, 245, 250] };
  let r = best.r / best.w, g = best.g / best.w, b = best.b / best.w;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const mid = (mx + mn) / 2;
  const boost = (v) => mid + (v - mid) * 1.5;
  r = boost(r); g = boost(g); b = boost(b);
  const k = 0.92 / Math.max(r, g, b, 0.01);
  const cl = (v) => Math.round(Math.max(0, Math.min(1, v * k)) * 255);
  const ac = [cl(r), cl(g), cl(b)];
  const acl = ac.map((v) => Math.round(v + (255 - v) * 0.45));
  return { ac, acl };
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// Capas monocromáticas (branco/prata/preto) mantêm estética luxuosa de estúdio (platina/gelo/aço), nunca rosa artificial!
const VIBE_MONO_ACCENT2 = {
  hype: [155, 205, 255],
  neon: [0, 232, 255],
  cinema: [248, 204, 138],
  drift: [255, 58, 92],
  chill: [165, 215, 255],
};

// Deriva cor secundária harmônica (--ac2) e identifica capas monocromáticas.
export function deriveSecondaryAccent(col, vibeId = 'hype') {
  const ac = col?.ac || [225, 225, 235];
  const r = ac[0] / 255, g = ac[1] / 255, b = ac[2] / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
  if (dl < 0.09) {
    return {
      ac2: [...(VIBE_MONO_ACCENT2[vibeId] || VIBE_MONO_ACCENT2.hype)],
      monochrome: true,
    };
  }
  let hue = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
  hue = (hue * 60 + 360) % 360;
  const shift = vibeId === 'cinema' || vibeId === 'chill' ? 38 : 136;
  const ac2 = hslToRgb((hue + shift) % 360, 0.82, 0.62);
  return { ac2, monochrome: false };
}

export function createAccentExtractor(doc = globalThis.document) {
  let accentCanvas = null;
  let accentCtx = null;
  const accentBins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));

  return function accentFrom(im) {
    try {
      if (!accentCanvas) {
        accentCanvas = doc.createElement('canvas');
        accentCanvas.width = accentCanvas.height = 28;
        accentCtx = accentCanvas.getContext('2d', { willReadFrequently: true });
      }
      accentCtx.clearRect(0, 0, 28, 28);
      accentCtx.drawImage(im, 0, 0, 28, 28);
      const d = accentCtx.getImageData(0, 0, 28, 28).data;
      return accentFromImageData(d, accentBins);
    } catch {
      return null;
    }
  };
}
