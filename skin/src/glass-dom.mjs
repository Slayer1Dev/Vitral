import { createLensMapper } from './glass-core.mjs';

const NS = 'http://www.w3.org/2000/svg';

export function createGlassSystem(doc = document) {
  const defs = doc.createElementNS(NS, 'svg');
  defs.id = 'vt-defs';
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';

  let glassId = 0;
  const lensMap = createLensMapper(doc);
  const glassList = [];
  const GT = { blur: 1, sat: 1, bright: 1 };
  const glassBuilds = new WeakMap();
  const glassRO = new ResizeObserver((entries) => {
    for (const entry of entries) glassBuilds.get(entry.target)?.();
  });

  function glass(node, o = {}) {
    const { scale = 64, bezel = 26, blur = 9, sat = 1.8, bright = 1.06 } = o;
    node.classList.add('vt-glass');
    const id = 'vt-lg-' + ++glassId;
    const f = doc.createElementNS(NS, 'filter');
    f.id = id;
    f.setAttribute('color-interpolation-filters', 'sRGB');
    f.setAttribute('x', '0');
    f.setAttribute('y', '0');
    f.setAttribute('width', '100%');
    f.setAttribute('height', '100%');
    const im = doc.createElementNS(NS, 'feImage');
    im.setAttribute('x', '0');
    im.setAttribute('y', '0');
    im.setAttribute('preserveAspectRatio', 'none');
    im.setAttribute('result', 'map');
    const dm = doc.createElementNS(NS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic');
    dm.setAttribute('in2', 'map');
    dm.setAttribute('scale', String(scale));
    dm.setAttribute('xChannelSelector', 'R');
    dm.setAttribute('yChannelSelector', 'G');
    f.append(im, dm);
    defs.append(f);

    let lw = 0, lh = 0, timer = 0, lastBf = '';
    const paint = () => {
      const bf = `url(#${id}) blur(${(blur * GT.blur).toFixed(1)}px) saturate(${(sat * GT.sat).toFixed(2)}) brightness(${(bright * GT.bright).toFixed(2)})`;
      if (bf !== lastBf) {
        lastBf = bf;
        node.style.backdropFilter = bf;
      }
    };
    const build = () => {
      const w = node.offsetWidth, h = node.offsetHeight;
      if (!w || !h || (w === lw && h === lh)) return;
      lw = w; lh = h;
      const r = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
      im.setAttribute('width', w);
      im.setAttribute('height', h);
      im.setAttribute('href', lensMap(w, h, r, bezel));
      paint();
    };
    glassList.push(() => { if (lw) paint(); });
    glassBuilds.set(node, () => { clearTimeout(timer); timer = setTimeout(build, 80); });
    glassRO.observe(node);
    requestAnimationFrame(build);
    return node;
  }

  return { NS, defs, glass, glassList, GT, glassBuilds, glassRO };
}

export function createClockController({ el, NS, defs, glassList, GT, S, cfg, doc = document }) {
  const clock = el('div', 'vt-clock');
  const dateEl = el('div', 'vt-date');
  const timeEl = el('div', 'vt-time');
  clock.append(dateEl, timeEl);

  const timeGlass = el('div', 'vt-time-glass');
  const timeTxt = el('span', 'vt-time-txt');
  const timeBase = el('i', 'vt-time-base');
  const timeSpec = el('canvas', 'vt-time-spec');
  timeEl.append(timeGlass, timeSpec, timeTxt, timeBase);

  const clkClip = doc.createElementNS(NS, 'clipPath');
  clkClip.id = 'vt-clk';
  clkClip.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const clkText = doc.createElementNS(NS, 'text');
  clkClip.append(clkText);
  defs.append(clkClip);
  timeGlass.style.clipPath = 'url(#vt-clk)';

  const clkF = doc.createElementNS(NS, 'filter');
  clkF.id = 'vt-clk-lens';
  clkF.setAttribute('color-interpolation-filters', 'sRGB');
  clkF.setAttribute('x', '0');
  clkF.setAttribute('y', '0');
  clkF.setAttribute('width', '100%');
  clkF.setAttribute('height', '100%');
  const clkIm = doc.createElementNS(NS, 'feImage');
  clkIm.setAttribute('x', '0');
  clkIm.setAttribute('y', '0');
  clkIm.setAttribute('preserveAspectRatio', 'none');
  clkIm.setAttribute('result', 'map');
  const clkDm = doc.createElementNS(NS, 'feDisplacementMap');
  clkDm.setAttribute('in', 'SourceGraphic');
  clkDm.setAttribute('in2', 'map');
  clkDm.setAttribute('xChannelSelector', 'R');
  clkDm.setAttribute('yChannelSelector', 'G');
  clkF.append(clkIm, clkDm);
  defs.append(clkF);

  let clkKey = '';
  const clkPaint = () => {
    timeGlass.style.backdropFilter = 'url(#vt-clk-lens) blur(' + (1.6 * GT.blur).toFixed(1) + 'px) saturate(' + (1.9 * GT.sat).toFixed(2) + ') brightness(' + (1.12 * GT.bright).toFixed(2) + ')';
  };
  glassList.push(() => { if (clkKey) clkPaint(); });

  // Canvases persistentes para o relógio de vidro (zero alocação por minuto). Mantém toDataURL('image/png')
  // por compatibilidade com a CSP de world: "MAIN" na extensão MV3.
  const clkCvA = doc.createElement('canvas');
  const clkCvB = doc.createElement('canvas');
  const clkAx = clkCvA.getContext('2d', { willReadFrequently: true });
  const clkBx = clkCvB.getContext('2d', { willReadFrequently: true });
  const timeSpecCtx = timeSpec.getContext('2d');

  function clockLens(cs, fsz) {
    const w = timeGlass.offsetWidth, h = timeGlass.offsetHeight, txt = timeTxt.textContent;
    if (!w || !h || !txt) return;
    const key = [w, h, txt, cs.fontWeight, doc.fonts?.check?.(cs.fontWeight + ' ' + fsz + 'px "Vitral Clock"')].join('|');
    if (key === clkKey) return;
    clkKey = key;
    if (clkCvA.width !== w || clkCvA.height !== h) {
      clkCvA.width = clkCvB.width = w;
      clkCvA.height = clkCvB.height = h;
    } else {
      clkAx.clearRect(0, 0, w, h);
      clkBx.clearRect(0, 0, w, h);
    }
    clkAx.filter = 'none';
    clkAx.font = cs.fontWeight + ' ' + fsz + 'px ' + cs.fontFamily;
    clkAx.letterSpacing = cs.letterSpacing;
    clkAx.fillStyle = '#fff';
    clkAx.textBaseline = 'alphabetic';
    clkAx.fillText(txt, timeTxt.offsetLeft - timeGlass.offsetLeft, timeBase.offsetTop - timeGlass.offsetTop);
    clkBx.filter = 'blur(' + Math.max(2, fsz * 0.03).toFixed(1) + 'px)';
    clkBx.drawImage(clkCvA, 0, 0);
    const A = clkAx.getImageData(0, 0, w, h).data;
    const B = clkBx.getImageData(0, 0, w, h).data;
    const out = clkAx.createImageData(w, h), d = out.data;
    const at = (x, y) => B[(y * w + x) * 4 + 3];
    const sp = clkAx.createImageData(w, h), sd = sp.data;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i += 4) {
        let r = 128, g = 128;
        if (A[i + 3] > 8 && x > 1 && y > 1 && x < w - 2 && y < h - 2) {
          const gx = at(x + 2, y) - at(x - 2, y), gy = at(x, y + 2) - at(x, y - 2), l = Math.hypot(gx, gy);
          if (l > 1) {
            const t = Math.max(0, Math.min(1, 2.1 * (1 - B[i + 3] / 255))), m = t * t;
            r = 128 + (gx / l) * m * 127;
            g = 128 + (gy / l) * m * 127;
            const s = ((gx / l) * 0.5 + (gy / l) * 0.86) * Math.pow(t, 1.5), k = A[i + 3] / 255;
            if (s > 0) { sd[i] = sd[i + 1] = sd[i + 2] = 255; sd[i + 3] = Math.min(255, s * 215 * k); }
            else { sd[i + 3] = Math.min(255, -s * 95 * k); }
          }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    if (timeSpec.width !== w || timeSpec.height !== h) {
      timeSpec.width = w;
      timeSpec.height = h;
    } else {
      timeSpecCtx.clearRect(0, 0, w, h);
    }
    timeSpecCtx.putImageData(sp, 0, 0);
    clkAx.putImageData(out, 0, 0);
    clkIm.setAttribute('width', w);
    clkIm.setAttribute('height', h);
    clkIm.setAttribute('href', clkCvA.toDataURL('image/png'));
    clkDm.setAttribute('scale', (fsz * 0.42).toFixed(0));
    clkPaint();
  }

  function clockClip() {
    const cs = getComputedStyle(timeEl), fsz = parseFloat(cs.fontSize);
    if (!fsz) return;
    clkText.setAttribute('x', (timeTxt.offsetLeft - timeGlass.offsetLeft).toFixed(1));
    clkText.setAttribute('y', (timeBase.offsetTop - timeGlass.offsetTop).toFixed(1));
    clkText.style.cssText = 'font-family:' + cs.fontFamily + ';font-weight:' + cs.fontWeight + ';font-size:' + fsz + 'px;letter-spacing:' + cs.letterSpacing + ';font-variant-numeric:lining-nums';
    if (clkText.textContent !== timeTxt.textContent) clkText.textContent = timeTxt.textContent;
    clockLens(cs, fsz);
  }

  let clkResizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(clkResizeT);
    clkResizeT = setTimeout(() => { if (!doc.hidden && !S.orig && cfg.clock) clockClip(); }, 120);
  });
  doc.fonts?.ready?.then(() => { if (!doc.hidden && !S.orig && cfg.clock) setTimeout(clockClip, 60); });

  let lastDateKey = '';
  function tickClock(force = false) {
    if (!force && (doc.hidden || S.orig || !cfg.clock)) return;
    const d = new Date();
    const hm = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    const changed = timeTxt.textContent !== hm;
    if (changed) timeTxt.textContent = hm;
    if (changed || force || !clkKey) clockClip();
    const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    if (dk !== lastDateKey) {
      lastDateKey = dk;
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace('.', '');
      dateEl.textContent = cap(d.toLocaleDateString('pt-BR', { weekday: 'short' })) + ' ' + d.getDate() + ' ' + cap(d.toLocaleDateString('pt-BR', { month: 'short' }));
    }
  }

  return { clock, clockClip, tickClock };
}
