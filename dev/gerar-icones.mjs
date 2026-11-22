// Gera os ícones oficiais do Vitral PC (app Windows .ico/.png, thumbar buttons e extensão MV3).
//   node dev/gerar-icones.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(raiz, 'build');
const extIconsDir = path.join(raiz, 'extensao', 'icons');
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(extIconsDir, { recursive: true });

// -------- Encoder PNG mínimo RGBA --------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.allocUnsafe(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crc = Buffer.allocUnsafe(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(w, h, rgba) {
  const raw = Buffer.allocUnsafe(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    const rowStart = y * (1 + w * 4);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIco(images) {
  // images: [{ size, png: Buffer }]
  const count = images.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: ICO
  header.writeUInt16LE(count, 4);
  let offset = header.length;
  const chunks = [header];
  images.forEach((img, idx) => {
    const off = 6 + idx * 16;
    header[off] = img.size >= 256 ? 0 : img.size;
    header[off + 1] = img.size >= 256 ? 0 : img.size;
    header[off + 2] = 0;
    header[off + 3] = 0;
    header.writeUInt16LE(1, off + 4); // planes
    header.writeUInt16LE(32, off + 6); // bpp
    header.writeUInt32LE(img.png.length, off + 8);
    header.writeUInt32LE(offset, off + 12);
    offset += img.png.length;
    chunks.push(img.png);
  });
  return Buffer.concat(chunks);
}

// -------- Helpers geométricos --------
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * t;
const mixRgb = (c1, c2, t) => [mix(c1[0], c2[0], t), mix(c1[1], c2[1], t), mix(c1[2], c2[2], t)];

function blendOver(dst, sr, sg, sb, sa) {
  if (sa <= 0) return;
  const a = clamp01(sa);
  const da = dst[3];
  const outA = a + da * (1 - a);
  if (outA <= 1e-6) return;
  dst[0] = (sr * a + dst[0] * da * (1 - a)) / outA;
  dst[1] = (sg * a + dst[1] * da * (1 - a)) / outA;
  dst[2] = (sb * a + dst[2] * da * (1 - a)) / outA;
  dst[3] = outA;
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const t = clamp01((wx * vx + wy * vy) / ((vx * vx + vy * vy) || 1e-9));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

// -------- Emblema oficial do Vitral (V prismático liquid glass) --------
// Coordenadas normalizadas em [0, 1]
const FACETS = [
  // Asa esquerda externa (magenta -> violeta)
  {
    poly: [[0.20, 0.24], [0.35, 0.24], [0.50, 0.64], [0.43, 0.80]],
    c0: [255, 79, 163], c1: [122, 107, 255], axis: 'y', alpha: 0.96,
  },
  // Asa direita externa (ciano -> violeta)
  {
    poly: [[0.65, 0.24], [0.80, 0.24], [0.57, 0.80], [0.50, 0.64]],
    c0: [53, 200, 255], c1: [122, 107, 255], axis: 'y', alpha: 0.96,
  },
  // Faceta cristalina central esquerda (brilho prismático)
  {
    poly: [[0.27, 0.24], [0.38, 0.24], [0.50, 0.61], [0.465, 0.72]],
    c0: [255, 224, 245], c1: [255, 118, 195], axis: 'y', alpha: 0.62,
  },
  // Faceta cristalina central direita (reflexo ciano-branco)
  {
    poly: [[0.62, 0.24], [0.73, 0.24], [0.535, 0.72], [0.50, 0.61]],
    c0: [224, 250, 255], c1: [80, 210, 255], axis: 'y', alpha: 0.62,
  },
  // Prisma inferior central (encontro das asas)
  {
    poly: [[0.43, 0.80], [0.50, 0.61], [0.57, 0.80], [0.50, 0.84]],
    c0: [255, 255, 255], c1: [176, 152, 255], axis: 'y', alpha: 0.95,
  },
];

function sampleVitralEmblem(u, v) {
  const px = [0, 0, 0, 0];
  // Fundo squircle obsidian
  const pad = 0.055;
  const hw = 0.5 - pad;
  const r = 0.21;
  const dBox = sdRoundedBox(u, v, 0.5, 0.5, hw, hw, r);
  if (dBox > 0.015) return px;

  // Sombra externa suave
  if (dBox > 0) {
    const sh = Math.exp(-dBox * 260) * 0.42;
    blendOver(px, 0, 0, 0, sh);
    return px;
  }

  // Base gradiente obsidian (#090910 -> #151224) + aurora interna sutil
  const diag = clamp01(u * 0.42 + v * 0.58);
  let base = mixRgb([9, 9, 16], [21, 18, 36], diag);
  const gMag = Math.exp(-(((u - 0.28) ** 2) / 0.08 + ((v - 0.30) ** 2) / 0.08));
  const gCya = Math.exp(-(((u - 0.72) ** 2) / 0.08 + ((v - 0.32) ** 2) / 0.08));
  const gVio = Math.exp(-(((u - 0.50) ** 2) / 0.09 + ((v - 0.74) ** 2) / 0.07));
  base[0] += gMag * 68 + gVio * 34;
  base[1] += gCya * 44 + gVio * 22;
  base[2] += gMag * 46 + gCya * 78 + gVio * 72;
  blendOver(px, base[0], base[1], base[2], 1);

  // Reflexo vítreo superior (domo liquid glass)
  if (v < 0.55) {
    const dome = Math.max(0, 1 - v / 0.48);
    blendOver(px, 255, 255, 255, dome * dome * 0.14);
  }

  // Brilho difuso atrás do prisma V
  const dVGlow = Math.min(
    sdSegment(u, v, 0.28, 0.26, 0.50, 0.76),
    sdSegment(u, v, 0.72, 0.26, 0.50, 0.76)
  );
  const halo = Math.exp(-dVGlow * dVGlow * 70);
  const haloCol = mixRgb([255, 79, 163], [53, 200, 255], clamp01((u - 0.22) / 0.56));
  blendOver(px, haloCol[0], haloCol[1], haloCol[2], halo * 0.36);

  // Facetas do V prismático
  for (const f of FACETS) {
    if (pointInPoly(u, v, f.poly)) {
      const t = clamp01((v - 0.24) / 0.58);
      const c = mixRgb(f.c0, f.c1, t);
      blendOver(px, c[0], c[1], c[2], f.alpha);
    }
  }

  // Filetes especulares nas arestas do V
  const edgeD = Math.min(
    sdSegment(u, v, 0.20, 0.24, 0.43, 0.80),
    sdSegment(u, v, 0.35, 0.24, 0.50, 0.64),
    sdSegment(u, v, 0.65, 0.24, 0.50, 0.64),
    sdSegment(u, v, 0.80, 0.24, 0.57, 0.80)
  );
  if (edgeD < 0.012) {
    const sp = Math.exp(-(edgeD * edgeD) / 0.000045);
    blendOver(px, 255, 255, 255, sp * 0.55);
  }

  // Aro especular Liquid Glass na borda do squircle
  const rimDist = Math.abs(dBox + 0.008);
  if (rimDist < 0.018) {
    const rimAlpha = Math.exp(-(rimDist * rimDist) / 0.00005);
    const topLeft = clamp01(1.15 - (u + v) * 0.75);
    const botRight = clamp01((u + v) * 0.75 - 0.35);
    const rc = mixRgb([255, 255, 255], [140, 215, 255], botRight * 0.75);
    const strength = 0.18 + topLeft * 0.62 + botRight * 0.26;
    blendOver(px, rc[0], rc[1], rc[2], rimAlpha * strength);
  }

  return px;
}

function renderSupersampled(size, sampler) {
  const ss = size <= 48 ? 4 : size <= 128 ? 3 : 2;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (x + (sx + 0.5) / ss) / size;
          const v = (y + (sy + 0.5) / ss) / size;
          const s = sampler(u, v);
          r += s[0] * s[3];
          g += s[1] * s[3];
          b += s[2] * s[3];
          a += s[3];
        }
      }
      const n = ss * ss;
      const outA = a / n;
      const off = (y * size + x) * 4;
      if (outA > 1e-5) {
        rgba[off] = Math.min(255, Math.round(r / a));
        rgba[off + 1] = Math.min(255, Math.round(g / a));
        rgba[off + 2] = Math.min(255, Math.round(b / a));
        rgba[off + 3] = Math.min(255, Math.round(outA * 255));
      }
    }
  }
  return encodePng(size, size, rgba);
}

// -------- Ícones de Thumbar do Windows (24x24, brancos com transparência) --------
function sampleThumbar(kind) {
  return (u, v) => {
    const px = [0, 0, 0, 0];
    let hit = false;
    if (kind === 'play') {
      hit = pointInPoly(u, v, [[0.30, 0.20], [0.80, 0.50], [0.30, 0.80]]);
    } else if (kind === 'pause') {
      hit = (u >= 0.26 && u <= 0.43 && v >= 0.22 && v <= 0.78) || (u >= 0.57 && u <= 0.74 && v >= 0.22 && v <= 0.78);
    } else if (kind === 'next') {
      hit = pointInPoly(u, v, [[0.20, 0.24], [0.56, 0.50], [0.20, 0.76]]) ||
        pointInPoly(u, v, [[0.52, 0.24], [0.84, 0.50], [0.52, 0.76]]);
    } else if (kind === 'prev') {
      hit = pointInPoly(u, v, [[0.80, 0.24], [0.44, 0.50], [0.80, 0.76]]) ||
        pointInPoly(u, v, [[0.48, 0.24], [0.16, 0.50], [0.48, 0.76]]);
    }
    if (hit) blendOver(px, 245, 247, 252, 0.96);
    return px;
  };
}

// 1. SVG mestre
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#090910"/>
      <stop offset="100%" stop-color="#151224"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.82"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#8cd7ff" stop-opacity="0.55"/>
    </linearGradient>
    <linearGradient id="leftWing" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#ff4fa3"/>
      <stop offset="100%" stop-color="#7a6bff"/>
    </linearGradient>
    <linearGradient id="rightWing" x1="1" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stop-color="#35c8ff"/>
      <stop offset="100%" stop-color="#7a6bff"/>
    </linearGradient>
    <linearGradient id="tip" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#b098ff"/>
    </linearGradient>
  </defs>
  <rect x="28" y="28" width="456" height="456" rx="108" fill="url(#bg)" stroke="url(#rim)" stroke-width="5"/>
  <polygon points="102,123 179,123 256,328 220,410" fill="url(#leftWing)"/>
  <polygon points="333,123 410,123 292,410 256,328" fill="url(#rightWing)"/>
  <polygon points="138,123 195,123 256,312 238,368" fill="#ffe0f5" fill-opacity="0.48"/>
  <polygon points="317,123 374,123 274,368 256,312" fill="#e0faff" fill-opacity="0.48"/>
  <polygon points="220,410 256,312 292,410 256,430" fill="url(#tip)"/>
</svg>
`;
fs.writeFileSync(path.join(buildDir, 'icon.svg'), iconSvg, 'utf8');

// 2. PNG 512x512 e ICO multi-resolução
const icon512 = renderSupersampled(512, sampleVitralEmblem);
fs.writeFileSync(path.join(buildDir, 'icon.png'), icon512);

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const icoImages = icoSizes.map((size) => ({
  size,
  png: renderSupersampled(size, sampleVitralEmblem),
}));
fs.writeFileSync(path.join(buildDir, 'icon.ico'), encodeIco(icoImages));

// 3. Ícones da extensão MV3 (16, 48, 128)
for (const size of [16, 48, 128]) {
  const cached = icoImages.find((i) => i.size === size)?.png || renderSupersampled(size, sampleVitralEmblem);
  fs.writeFileSync(path.join(extIconsDir, `icon-${size}.png`), cached);
}

// 4. Botões Thumbar Windows (24x24)
for (const kind of ['prev', 'play', 'pause', 'next']) {
  fs.writeFileSync(path.join(buildDir, `thumbar-${kind}.png`), renderSupersampled(24, sampleThumbar(kind)));
}

console.log('Ícones Vitral gerados com sucesso em build/ e extensao/icons/.');
