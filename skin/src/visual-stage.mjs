// Vitral 2.1 — Palco Visual GPU WebGL GLSL 60fps (5 mundos procedurais + shockwave óptica + flares + câmera Edit).
import { VIBES } from './vibe-engine.mjs';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function parseRgb(str, fallback) {
  if (!str) return fallback;
  const p = str.split(',').map((n) => parseInt(n.trim(), 10));
  return p.length === 3 && p.every(Number.isFinite) ? p : fallback;
}

const VIBE_INDEX = { hype: 0, neon: 1, cinema: 2, drift: 3, chill: 4 };

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uCard;
uniform vec3 uAc1;
uniform vec3 uAc2;
uniform vec4 uBands;     // sub, bass, mid, high
uniform vec4 uFX;        // beat, drop, intensity, mono
uniform vec4 uShock;     // radius, strength, flareStr, flashAlpha
uniform vec2 uShockPos;
uniform vec2 uFlarePos;
uniform float uVibe;     // 0=hype, 1=neon, 2=cinema, 3=drift, 4=chill
uniform float uRgb;      // chromatic split amount
uniform vec4 uCueTint;   // rgb + strength

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float fbm2(vec2 p) {
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  float v = 0.56 * noise(p);
  p = m * p * 2.04 + vec2(1.7, 9.2);
  v += 0.30 * noise(p);
  return v;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.54;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = m * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Mundo 0: HYPE / TRAP — Cromo Líquido Fundido + Veios de Plasma + Luz Volumétrica Suave (otimizado 60/144fps)
vec3 worldHype(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2, float sub, float bass, float mid, float high, float beat, float drop, float mono) {
  vec2 d = p - cardP;
  float dist = length(d);
  float ang = atan(d.y, d.x);

  // Domain-warped molten liquid fluid (2-octave warp + 3-octave surface)
  vec2 q = vec2(
    fbm2(p * 1.45 + vec2(t * 0.22, -t * 0.16)),
    fbm2(p * 1.45 + vec2(-t * 0.18, t * 0.24) + vec2(5.2, 1.3))
  );
  vec2 warp = p * (1.75 - beat * 0.12) + q * (1.55 + bass * 0.65 + drop * 0.55) + vec2(t * 0.14, -t * 0.12);
  float f = fbm(warp);

  // Normal especular rápida (2 taps de noise em vez de 8 — 4x mais leve com brilho líquido idêntico!)
  float eps = 0.055;
  float f0 = noise(warp);
  float fx = noise(warp + vec2(eps, 0.0)) - f0;
  float fy = noise(warp + vec2(0.0, eps)) - f0;
  vec3 nrm = normalize(vec3(fx * 5.8, fy * 5.8, 0.34));

  vec3 lDir1 = normalize(vec3(cos(t * 0.5) * 0.8, sin(t * 0.4) * 0.6 + 0.3, 0.65));
  vec3 lDir2 = normalize(vec3(-cos(t * 0.38) * 0.8, -sin(t * 0.52) * 0.6, 0.55));
  float spec1 = pow(max(dot(nrm, lDir1), 0.0), 14.0);
  float spec2 = pow(max(dot(nrm, lDir2), 0.0), 10.0);

  // Veios elétricos de cáustica que acendem no grave e nos drops
  float ridge = pow(clamp(1.0 - abs(f - 0.5) * 3.1, 0.0, 1.0), 3.6);
  float rays = pow(0.5 + 0.5 * sin(ang * 5.0 + t * 0.55 + q.x * 2.4), 5.0) * exp(-dist * 1.45);

  vec3 baseDark = mix(c1 * 0.14, vec3(0.04, 0.048, 0.062), mono * 0.72);
  vec3 col = baseDark * (0.55 + f * 0.9);
  col += mix(c1, vec3(0.86, 0.91, 0.98), mono * 0.65) * spec1 * (0.48 + beat * 0.55 + drop * 0.35);
  col += c2 * spec2 * (0.34 + high * 0.55 + drop * 0.45);
  col += mix(c2, vec3(1.0), 0.35) * ridge * (0.28 + bass * 0.68 + drop * 0.75);
  col += mix(c1, c2, 0.55) * rays * (0.22 + beat * 0.48 + drop * 0.45);

  // Aura líquida suave abraçando o centro do palco
  float aura = exp(-dist * (2.6 - beat * 0.45)) * (0.22 + sub * 0.42 + drop * 0.35);
  col += mix(c1, c2, 0.45) * aura;

  // Brasas / micro-faíscas suaves com bloom gaussiano
  vec2 spUv = p * 4.5 + vec2(sin(t * 0.3) * 0.6, -t * (0.85 + bass * 0.9));
  vec2 spId = floor(spUv);
  vec2 spF = fract(spUv) - 0.5;
  float h = hash(spId);
  if (h > 0.78) {
    vec2 off = vec2(hash(spId + 11.3) - 0.5, hash(spId + 27.1) - 0.5) * 0.55;
    float sd = length(spF - off);
    float spark = exp(-sd * sd * 75.0) * (0.45 + 0.55 * sin(t * 6.0 + h * 40.0));
    col += mix(c2, vec3(1.0), 0.55) * spark * (0.35 + high * 0.85 + drop * 0.5);
  }
  return col;
}

// Mundo 1: CLUB / NEON — Prismas Volumétricos, Feixes de Show Suaves & Plasma Ondulado
vec3 worldNeon(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2, float sub, float bass, float mid, float high, float beat, float drop) {
  vec2 uv = p;
  float wave = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) + 1.0;
    uv += vec2(
      sin(uv.y * (1.8 * fi) + t * (0.65 * fi) + bass * 1.2),
      cos(uv.x * (1.6 * fi) - t * (0.55 * fi) + mid * 1.1)
    ) * (0.22 / fi);
    wave += 0.33 * (0.5 + 0.5 * sin(uv.x * 2.4 + uv.y * 2.0 + t * 0.9));
  }
  float f = fbm(uv * 1.35 + t * 0.2);

  // Feixes volumétricos suaves vindo de cima (fora da tela, como refletores reais de arena)
  vec2 topL = p - vec2(-1.42, 1.38);
  vec2 topR = p - vec2(1.42, 1.38);
  float aL = atan(topL.y, topL.x);
  float aR = atan(topR.y, topR.x);
  float beamL = pow(max(0.0, cos((aL + 0.78 + sin(t * 0.9) * 0.28) * 4.0)), 14.0) * exp(-length(topL) * 0.48);
  float beamR = pow(max(0.0, cos((aR + 2.36 + cos(t * 0.8) * 0.28) * 4.0)), 14.0) * exp(-length(topR) * 0.48);

  vec3 col = mix(c1 * 0.16, c2 * 0.18, wave) * (0.55 + f * 0.85);
  col += c1 * pow(wave, 3.2) * (0.42 + bass * 0.65);
  col += c2 * pow(1.0 - wave, 3.2) * (0.38 + high * 0.65);
  col += mix(c1, vec3(1.0), 0.3) * beamL * (0.42 + mid * 0.65 + drop * 0.55);
  col += mix(c2, vec3(1.0), 0.3) * beamR * (0.42 + high * 0.65 + drop * 0.55);

  // Horizonte brilhante pulsante
  float horizon = exp(-abs(p.y + 0.55) * (6.0 - beat * 2.0)) * (0.25 + sub * 0.55);
  col += mix(c1, c2, 0.5 + 0.5 * sin(p.x * 2.5 + t)) * horizon;
  return col;
}

// Mundo 2: CINEMA / NOIR — Fumaça Volumétrica 35mm, Light Leaks Anamórficos & Bokeh Profundo
vec3 worldCinema(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2, float sub, float bass, float mid, float high, float beat, float drop) {
  float n1 = fbm(p * vec2(1.1, 1.8) + vec2(t * 0.14, -t * 0.05));
  float n2 = fbm(p * vec2(2.1, 1.3) + vec2(-t * 0.1, t * 0.08) + n1 * 1.4);

  // Light leaks cinematográficos nas bordas laterais
  float leakL = exp(-length(p - vec2(-0.88, 0.12 + sin(t * 0.35) * 0.25)) * 1.75);
  float leakR = exp(-length(p - vec2(0.86, -0.18 + cos(t * 0.28) * 0.22)) * 1.9);

  vec3 col = mix(c1 * 0.14, c2 * 0.12, n2) * (0.45 + n1 * 0.9);
  col += mix(c2, vec3(1.0, 0.85, 0.65), 0.35) * leakL * (0.36 + mid * 0.42 + beat * 0.25);
  col += mix(c1, c2, 0.5) * leakR * (0.28 + bass * 0.38);

  // Bokeh cinematográfico macio (círculos com queda gaussiana ultra-suave)
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      sin(t * (0.14 + fi * 0.03) + fi * 2.1) * 0.78,
      cos(t * (0.11 + fi * 0.025) + fi * 1.7) * 0.45
    );
    float br = 0.16 + 0.08 * sin(fi * 3.3 + t * 0.4);
    float bd = length(p - bp) / br;
    float bokeh = smoothstep(1.35, 0.45, bd) * (0.35 + 0.65 * smoothstep(0.0, 0.7, bd));
    col += mix(c1, c2, mod(fi, 2.0)) * bokeh * (0.065 + high * 0.075);
  }
  return col;
}

// Mundo 3: PHONK / DRIFT — Túnel 3D Infinito Hyperspace + Energia Cromática
vec3 worldDrift(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2, float sub, float bass, float mid, float high, float beat, float drop) {
  vec2 d = p - cardP;
  d = rot2(sin(t * 0.45) * 0.14 + beat * 0.04) * d;
  float r = length(d) + 0.055;
  float ang = atan(d.y, d.x);

  // Coordenadas polares de túnel 3D infinito 100% contínuo em 360° (zero costura!)
  float depth = 0.72 / r + t * (1.45 + bass * 0.9 + drop * 1.4);
  vec2 ringDir = vec2(cos(ang), sin(ang));

  float plasma = fbm(ringDir * 1.65 + vec2(depth * 0.45, -depth * 0.32));
  float rings = pow(0.5 + 0.5 * sin(depth * 5.5 + plasma * 2.2), 6.0);
  float ribs = pow(0.5 + 0.5 * cos(ang * 8.0 + sin(depth * 0.85) * 1.4), 7.0);
  float fog = smoothstep(0.06, 0.52, r);

  vec3 col = mix(c1 * 0.15, c2 * 0.22, plasma) * fog;
  col += mix(c2, vec3(1.0), 0.32) * rings * fog * (0.55 + bass * 0.85 + drop * 0.8);
  col += mix(c1, c2, 0.5) * ribs * fog * (0.32 + high * 0.75 + drop * 0.55);

  // Brilho de portal no centro do túnel
  col += mix(c2, vec3(1.0), 0.4) * exp(-r * 5.2) * (0.4 + sub * 0.65 + drop * 0.5);

  // Scanlines sutis estilo VHS / Phonk
  float scan = 0.92 + 0.08 * sin(vUv.y * uRes.y * 1.35 + t * 18.0);
  return col * scan;
}

// Mundo 4: SONHO / CHILL — Fitas de Aurora Líquida & Poeira Estelar
vec3 worldChill(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2, float sub, float bass, float mid, float high, float beat, float drop) {
  vec3 col = mix(c1, c2, 0.5 + 0.5 * p.y) * 0.08;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float phase = t * (0.28 + fi * 0.07) + fi * 1.6;
    float w = sin(p.x * (1.6 + fi * 0.45) + phase) * (0.16 + bass * 0.12)
            + sin(p.x * 3.1 - phase * 0.8) * 0.06
            + (fbm(vec2(p.x * 1.4 + t * 0.12, fi * 2.3)) - 0.5) * 0.22;
    float y0 = -0.25 + fi * 0.2;
    float band = exp(-abs(p.y - (y0 + w)) * (7.5 - mid * 2.2));
    vec3 tint = mix(c1, c2, fi / 3.0);
    col += mix(tint, vec3(1.0), 0.18) * band * (0.24 + mid * 0.28 + beat * 0.16);
  }
  // Poeira estelar sutil
  vec2 stUv = p * 7.5 + vec2(t * 0.08, -t * 0.12);
  vec2 stId = floor(stUv);
  float sh = hash(stId);
  if (sh > 0.84) {
    float sd = length(fract(stUv) - 0.5);
    col += vec3(0.92, 0.96, 1.0) * exp(-sd * sd * 90.0) * (0.4 + 0.6 * sin(t * 3.0 + sh * 30.0)) * (0.3 + high * 0.5);
  }
  return col;
}

vec3 sampleWorld(vec2 p, vec2 cardP, float t, vec3 c1, vec3 c2) {
  float sub = uBands.x, bass = uBands.y, mid = uBands.z, high = uBands.w;
  float beat = uFX.x, drop = uFX.y, mono = uFX.w;
  if (uVibe < 0.5) return worldHype(p, cardP, t, c1, c2, sub, bass, mid, high, beat, drop, mono);
  if (uVibe < 1.5) return worldNeon(p, cardP, t, c1, c2, sub, bass, mid, high, beat, drop);
  if (uVibe < 2.5) return worldCinema(p, cardP, t, c1, c2, sub, bass, mid, high, beat, drop);
  if (uVibe < 3.5) return worldDrift(p, cardP, t, c1, c2, sub, bass, mid, high, beat, drop);
  return worldChill(p, cardP, t, c1, c2, sub, bass, mid, high, beat, drop);
}

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.0;
  vec2 cardP = (uCard - 0.5) * vec2(aspect, 1.0) * 2.0;
  vec2 shockP = (uShockPos - 0.5) * vec2(aspect, 1.0) * 2.0;

  // Shockwave óptica real na GPU (distorce fisicamente o fluido + halo cromático na onda!)
  vec2 sd = p - shockP;
  float sDist = length(sd) + 1e-4;
  float sWave = exp(-pow((sDist - uShock.x) * 11.5, 2.0)) * uShock.y;
  vec2 pDist = p - (sd / sDist) * sWave * 0.16;

  // Respiração radial no sub-grave
  pDist /= (1.0 + uBands.x * 0.035 * uFX.z);

  float inten = uFX.z;
  vec3 c1 = uAc1;
  vec3 c2 = uAc2;

  // Amostra o mundo 1x por pixel + dispersão cromática prismática analítica (3x mais rápido na GPU!)
  vec3 col = sampleWorld(pDist, cardP, uTime, c1, c2);
  float rgbAmt = uRgb * 0.85 * inten + sWave * 0.9;
  if (rgbAmt > 0.02) {
    float edge = clamp(length(p) * 0.58 + sWave * 0.8, 0.0, 1.4) * rgbAmt;
    float side = clamp(p.x * 0.65, -1.0, 1.0);
    col += vec3(max(0.0, -side) * 0.26, 0.0, max(0.0, side) * 0.30) * edge * (0.45 + col.g * 0.9);
    col.r *= (1.0 + edge * 0.14);
    col.b *= (1.0 + edge * 0.18);
  }

  // Halo luminoso da onda de choque óptica
  col += mix(c2, vec3(1.0), 0.55) * sWave * (0.65 * inten);

  // Flare anamórfico horizontal cinematográfico (100% suave em GLSL!)
  if (uShock.z > 0.01) {
    vec2 fp = (uFlarePos - 0.5) * vec2(aspect, 1.0) * 2.0;
    float streak = exp(-abs(p.y - fp.y) * 26.0) * exp(-abs(p.x - fp.x) * 0.95);
    float core = exp(-length((p - fp) * vec2(1.0, 4.5)) * 4.5);
    col += (mix(c2, vec3(1.0), 0.65) * streak * 0.72 + vec3(1.0) * core * 0.45) * uShock.z * inten;
  }

  // Pulso semântico da palavra da letra (fogo / gelo / ouro / elétrico)
  if (uCueTint.a > 0.01) {
    float cueGlow = exp(-length(p - shockP) * 1.35) * uCueTint.a;
    col += uCueTint.rgb * cueGlow * 0.65;
  }

  // Exposure flash frame sutil nos drops
  col += mix(c2, vec3(1.0), 0.7) * uShock.w;

  // Escala pela intensidade configurada e aplica tone-mapping HDR cinematográfico + vinheta suave
  col *= (0.72 + inten * 0.42);
  col = col / (1.0 + col * 0.55); // soft filmic roll-off (mantém texto sempre 100% legível!)

  float vig = smoothstep(1.95, 0.32, length(p * vec2(0.75, 0.92)));
  col *= mix(0.45, 1.05, vig);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function createVisualStage({
  root, bg, stage, card, glow, lyrics, editLayer, el, cfg, S, glassBuilds, glassRO,
}) {
  const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Canvas principal WebGL GLSL 60fps
  const bgCanvas = el('canvas', 'vt-stage-bg');
  glow.before(bgCanvas);

  // Canvas foreground leve (apenas raios elétricos pontuais / fallback)
  const fgCanvas = el('canvas', 'vt-stage-fg');
  const fgCtx = fgCanvas.getContext('2d');
  editLayer.after(fgCanvas);

  const grainEl = el('div', 'vt-film-grain');
  grainEl.style.display = 'none';
  const barsTop = el('div', 'vt-cinema-bar top');
  const barsBot = el('div', 'vt-cinema-bar bot');
  fgCanvas.after(grainEl, barsTop, barsBot);

  // Granulação 35mm pré-renderizada (0% CPU por frame)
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
        d[i + 3] = 30;
      }
      gx.putImageData(img, 0, 0);
      if (typeof gc.toDataURL === 'function') {
        grainEl.style.backgroundImage = `url("${gc.toDataURL('image/png')}")`;
      }
    }
  } catch {}

  // Inicialização WebGL1 hardware-accelerated com recuperação automática de perda de contexto GPU
  let gl = null;
  let glProg = null;
  let uLoc = null;
  let glLost = false;
  let W = 0, H = 0, glW = 0, glH = 0, dpr = 1;
  let cardCx = 0.5, cardCy = 0.58;
  let fgDirty = false;

  function initWebGL() {
    gl = null;
    glProg = null;
    uLoc = null;
    try {
      const ctx = bgCanvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
      if (!ctx || typeof ctx.createShader !== 'function') return false;
      const compile = (type, src) => {
        const sh = ctx.createShader(type);
        ctx.shaderSource(sh, src);
        ctx.compileShader(sh);
        if (!ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) {
          console.warn('[vitral] shader compile:', ctx.getShaderInfoLog(sh));
          ctx.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(ctx.VERTEX_SHADER, VERT_SRC);
      const fs = compile(ctx.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return false;
      const prog = ctx.createProgram();
      ctx.attachShader(prog, vs);
      ctx.attachShader(prog, fs);
      ctx.linkProgram(prog);
      ctx.deleteShader(vs);
      ctx.deleteShader(fs);
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
        console.warn('[vitral] shader link:', ctx.getProgramInfoLog(prog));
        ctx.deleteProgram(prog);
        return false;
      }
      const buf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
      ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), ctx.STATIC_DRAW);
      const aPos = ctx.getAttribLocation(prog, 'aPos');
      ctx.enableVertexAttribArray(aPos);
      ctx.vertexAttribPointer(aPos, 2, ctx.FLOAT, false, 0, 0);
      ctx.useProgram(prog);
      gl = ctx;
      glProg = prog;
      uLoc = {
        uRes: ctx.getUniformLocation(prog, 'uRes'),
        uTime: ctx.getUniformLocation(prog, 'uTime'),
        uCard: ctx.getUniformLocation(prog, 'uCard'),
        uAc1: ctx.getUniformLocation(prog, 'uAc1'),
        uAc2: ctx.getUniformLocation(prog, 'uAc2'),
        uBands: ctx.getUniformLocation(prog, 'uBands'),
        uFX: ctx.getUniformLocation(prog, 'uFX'),
        uShock: ctx.getUniformLocation(prog, 'uShock'),
        uShockPos: ctx.getUniformLocation(prog, 'uShockPos'),
        uFlarePos: ctx.getUniformLocation(prog, 'uFlarePos'),
        uVibe: ctx.getUniformLocation(prog, 'uVibe'),
        uRgb: ctx.getUniformLocation(prog, 'uRgb'),
        uCueTint: ctx.getUniformLocation(prog, 'uCueTint'),
      };
      if (glW > 0 && glH > 0) ctx.viewport(0, 0, glW, glH);
      return true;
    } catch (e) {
      console.warn('[vitral] WebGL indisponível', e);
      return false;
    }
  }

  initWebGL();
  bgCanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    glLost = true;
  });
  bgCanvas.addEventListener('webglcontextrestored', () => {
    glLost = false;
    initWebGL();
  });

  const canDrawFg = !!(fgCtx && typeof fgCtx.beginPath === 'function' && typeof fgCtx.moveTo === 'function');

  const syncSize = () => {
    const cw = root.clientWidth || window.innerWidth || 1280;
    const ch = root.clientHeight || window.innerHeight || 720;
    const nextDpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (cw > 0 && ch > 0 && (cw !== W || ch !== H || nextDpr !== dpr)) {
      W = cw;
      H = ch;
      dpr = nextDpr;
      // Shader fluido com teto de 640px de largura + upscaling bilinear de hardware (60fps cravados em 1080p/4K)
      const scaleK = Math.min(0.46, dpr * 0.42, 640 / cw);
      glW = Math.max(320, Math.round(cw * scaleK));
      glH = Math.max(180, Math.round(ch * scaleK));
      bgCanvas.width = glW;
      bgCanvas.height = glH;
      if (gl && !glLost) gl.viewport(0, 0, glW, glH);
      fgCanvas.width = Math.round(W * dpr);
      fgCanvas.height = Math.round(H * dpr);
    }
    const r = card?.getBoundingClientRect?.();
    if (r && r.width > 40 && W > 0 && H > 0) {
      cardCx = (r.left + r.width * 0.5) / W;
      cardCy = 1.0 - (r.top + r.height * 0.5) / H; // WebGL Y cresce para cima!
    } else {
      cardCx = 0.5;
      cardCy = 0.42;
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

  // Estado contínuo do Shader + Câmera Edit
  let shockR = 0, shockStr = 0, shockX = 0.5, shockY = 0.42;
  let flareStr = 0, flareX = 0.5, flareY = 0.42;
  let flashAlpha = 0;
  let cueR = 1, cueG = 1, cueB = 1, cueStr = 0;
  let camZoom = 0, camShakeX = 0, camShakeY = 0, camRot = 0, camRgb = 0;
  let rollSign = 1;
  let shaderTime = 0;
  let lastRenderAt = 0;
  let lastBgTx = '';
  let lastStageScale = '';
  let lastBarsVal = '';
  let lastGrainVal = '';
  let lastLyrRgb = '';
  let lastVibeAttr = '';
  let lastIntensityAttr = '';
  let lastDrawShader = null;
  let idleFramesPainted = 0;
  let lastGlDrawMs = 0;
  const bolts = [];

  function spawnBolt() {
    if (bolts.length >= 3) bolts.shift();
    const startX = W * (0.22 + Math.random() * 0.56);
    const pts = [{ x: startX, y: 0 }];
    let x = startX, y = 0;
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      x += (Math.random() - 0.5) * W * 0.1;
      y = (H / steps) * i;
      pts.push({ x, y });
    }
    bolts.push({ pts, life: 1 });
  }

  function triggerEvent(kind = 'impact', strength = 1, origin = 'center') {
    if (reducedMotion() || document.hidden || S.orig) return;
    if (!W || !H) syncSize();
    const inten = clamp((cfg.fxIntensity ?? 1) * strength, 0.2, 2.0);
    const ox = origin === 'lyrics' ? 0.72 : cardCx;
    const oy = origin === 'lyrics' ? 0.42 : cardCy;

    if (kind === 'impact' || kind === 'clap') {
      shockR = 0.04;
      shockStr = clamp(0.85 * inten, 0, 1.35);
      shockX = ox; shockY = oy;
      flareStr = Math.max(flareStr, clamp(0.9 * inten, 0, 1.3));
      flareX = ox; flareY = oy;
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.044 * inten);
        camRot = rollSign * 0.62 * inten;
        camShakeX = (Math.random() - 0.5) * 14 * inten;
        camShakeY = (Math.random() - 0.5) * 9 * inten;
        camRgb = Math.max(camRgb, 0.95 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.14, 0.075 * inten));
      }
    } else if (kind === 'drop') {
      shockR = 0.02;
      shockStr = clamp(1.15 * inten, 0, 1.5);
      shockX = cardCx; shockY = cardCy;
      flareStr = Math.max(flareStr, clamp(1.15 * inten, 0, 1.4));
      flareX = cardCx; flareY = cardCy;
      if (cfg.cameraFx) {
        rollSign = -rollSign;
        camZoom = Math.max(camZoom, 0.062 * inten);
        camRot = rollSign * 0.88 * inten;
        camShakeX = (Math.random() - 0.5) * 18 * inten;
        camShakeY = (Math.random() - 0.5) * 13 * inten;
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, Math.min(0.16, 0.10 * inten));
      }
    } else if (kind === 'fire') {
      cueR = 1.0; cueG = 0.38; cueB = 0.08; cueStr = clamp(0.95 * inten, 0, 1.2);
      shockR = 0.06; shockStr = Math.max(shockStr, 0.65 * inten); shockX = ox; shockY = oy;
      flareStr = Math.max(flareStr, 0.75 * inten); flareX = ox; flareY = oy;
    } else if (kind === 'ice') {
      cueR = 0.45; cueG = 0.92; cueB = 1.0; cueStr = clamp(0.95 * inten, 0, 1.2);
      shockR = 0.04; shockStr = Math.max(shockStr, 0.8 * inten); shockX = ox; shockY = oy;
      flareStr = Math.max(flareStr, 0.95 * inten); flareX = ox; flareY = oy;
    } else if (kind === 'wealth') {
      cueR = 1.0; cueG = 0.82; cueB = 0.28; cueStr = clamp(0.9 * inten, 0, 1.15);
      flareStr = Math.max(flareStr, 0.9 * inten); flareX = ox; flareY = oy;
    } else if (kind === 'speed') {
      shockR = 0.02; shockStr = Math.max(shockStr, 0.95 * inten); shockX = cardCx; shockY = cardCy;
      if (cfg.cameraFx) {
        camZoom = Math.max(camZoom, 0.052 * inten);
        camRgb = Math.max(camRgb, 0.82 * inten);
      }
    } else if (kind === 'electric') {
      spawnBolt();
      cueR = 0.52; cueG = 0.92; cueB = 1.0; cueStr = clamp(1.0 * inten, 0, 1.25);
      shockR = 0.03; shockStr = Math.max(shockStr, 0.95 * inten); shockX = ox; shockY = oy;
      if (cfg.cameraFx) {
        camRgb = Math.max(camRgb, 1.0 * inten);
        flashAlpha = Math.max(flashAlpha, 0.12 * inten);
      }
    } else if (kind === 'dream') {
      cueR = 0.65; cueG = 0.78; cueB = 1.0; cueStr = clamp(0.65 * inten, 0, 0.9);
    } else if (kind === 'track') {
      shockR = 0.05; shockStr = 0.65; shockX = cardCx; shockY = cardCy;
      flareStr = 0.7; flareX = cardCx; flareY = cardCy;
    }
  }

  function clear() {
    bolts.length = 0;
    shockR = shockStr = flareStr = flashAlpha = cueStr = 0;
    camZoom = camShakeX = camShakeY = camRot = camRgb = 0;
    if (gl && !glLost) {
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (fgDirty && fgCtx) { fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height); fgDirty = false; }
    if (lastBgTx) { lastBgTx = ''; bg.style.transform = ''; }
    if (lastStageScale) { lastStageScale = ''; stage.style.scale = ''; }
    if (lastBarsVal) { lastBarsVal = ''; barsTop.style.transform = 'scaleY(0)'; barsBot.style.transform = 'scaleY(0)'; }
    if (lastGrainVal) { lastGrainVal = ''; grainEl.style.opacity = '0'; grainEl.style.display = 'none'; }
    if (lastLyrRgb && lyrics) { lastLyrRgb = ''; lyrics.style.setProperty('--cam-rgb', '0'); }
    if (lastDrawShader) {
      lastDrawShader = false;
      bgCanvas.style.opacity = '0';
      root.classList.remove('vt-stage-live');
    }
  }

  function render(vibeState, _freq, nowMs) {
    if (!W || !H) syncSize();
    const dt = lastRenderAt ? Math.min(0.05, Math.max(0.004, (nowMs - lastRenderAt) / 1000)) : 0.016;
    lastRenderAt = nowMs;

    const rm = reducedMotion();
    const active = !!cfg.editMode && !S.orig && !document.hidden;
    const inten = clamp(cfg.fxIntensity ?? 1, 0.25, 1.8);
    const vibeId = vibeState.activeVibe || 'hype';
    const vibeMeta = VIBES[vibeId] || VIBES.hype;

    // Avanço orgânico do tempo do shader (acelera na energia e drops, desacelera no repouso)
    const speedMult = S.playing ? (0.62 + vibeState.energy * 0.95 + vibeState.drop * 0.9) * vibeMeta.motion : 0.14;
    shaderTime += dt * speedMult;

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
            camRgb = Math.max(camRgb, clamp(k * 0.68, 0, 1));
          }
        }
        if (cfg.stageFx && (vibeState.kickHit > 0.52 || vibeState.drop > 0.22)) {
          shockR = 0.05;
          shockStr = Math.max(shockStr, clamp((0.45 + vibeState.kickHit * 0.55) * inten, 0, 1.25));
          shockX = cardCx;
          shockY = cardCy;
        }
      }
      if (vibeState.isSnare && cfg.cameraFx && (vibeId === 'hype' || vibeId === 'drift' || vibeId === 'neon' || vibeState.drop > 0.3)) {
        camRgb = Math.max(camRgb, clamp(vibeState.snareHit * 0.75 * inten, 0, 1));
        if (vibeState.snareHit > 0.62) {
          flareStr = Math.max(flareStr, clamp(0.65 * inten, 0, 1.1));
          flareX = 0.35 + Math.random() * 0.35;
          flareY = 0.32 + Math.random() * 0.36;
        }
      }
    }

    // Evolução da onda de choque óptica, flares, tint e câmera
    if (shockStr > 0.002) {
      shockR += dt * (1.45 + vibeState.energy * 0.65);
      shockStr = Math.max(0, shockStr - dt * 1.45);
    } else {
      shockStr = 0;
    }
    flareStr = Math.max(0, flareStr - dt * 2.1);
    cueStr = Math.max(0, cueStr - dt * 1.35);
    flashAlpha = Math.max(0, flashAlpha - dt * 2.2);

    const camDecay = Math.pow(0.0016, dt);
    const rgbDecay = Math.pow(0.0007, dt);
    camZoom *= camDecay;
    camShakeX *= camDecay;
    camShakeY *= camDecay;
    camRot *= camDecay;
    camRgb *= rgbDecay;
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
      ? clamp((vibeMeta.grain + vibeState.drop * 0.06) * Math.min(1.2, inten), 0, 0.28)
      : 0;

    // Aplica transforms/opacidade DIRETO nos nós folha (ZERO cascade de recalc CSS em #vt-root!)
    const nextBgTx = (allowCam && (scale !== 1 || cx !== 0 || cy !== 0 || rot !== 0))
      ? `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`
      : '';
    if (nextBgTx !== lastBgTx) {
      lastBgTx = nextBgTx;
      bg.style.transform = nextBgTx;
    }

    const wantStageScale = (active && S.playing && !rm)
      ? (1 + vibeState.beat * 0.022 + vibeState.drop * 0.02).toFixed(3)
      : '';
    if (wantStageScale !== lastStageScale) {
      lastStageScale = wantStageScale;
      stage.style.scale = wantStageScale;
    }

    const barsStr = wantBars > 0.005 ? wantBars.toFixed(2) : '0';
    if (barsStr !== lastBarsVal) {
      lastBarsVal = barsStr;
      const sy = `scaleY(${barsStr})`;
      barsTop.style.transform = sy;
      barsBot.style.transform = sy;
    }

    const grainStr = wantGrain > 0.005 ? wantGrain.toFixed(2) : '0';
    if (grainStr !== lastGrainVal) {
      lastGrainVal = grainStr;
      grainEl.style.display = grainStr === '0' ? 'none' : '';
      grainEl.style.opacity = grainStr;
    }

    if (lyrics) {
      const rgbStr = (allowCam && S.lyrOn && rgb > 0.02) ? rgb.toFixed(2) : '0';
      if (rgbStr !== lastLyrRgb) {
        lastLyrRgb = rgbStr;
        lyrics.style.setProperty('--cam-rgb', rgbStr);
      }
    }

    // 1. Renderiza o Shader GPU WebGL a 60fps constantes (em monitores 144Hz libera GPU para a UI rodar lisinha!)
    const drawShader = active && cfg.stageFx && !rm && !glLost && !!(gl && glProg);
    if (drawShader !== lastDrawShader) {
      lastDrawShader = drawShader;
      bgCanvas.style.opacity = drawShader ? '' : '0';
      root.classList.toggle('vt-stage-live', drawShader);
    }
    const hasTransient = shockStr > 0.002 || flareStr > 0.002 || flashAlpha > 0.002 || cueStr > 0.002 || vibeState.beat > 0.005;
    if (S.playing || hasTransient) idleFramesPainted = 0;
    const shouldDrawGl = drawShader && (S.playing || hasTransient || idleFramesPainted < 2) && (nowMs - lastGlDrawMs >= 15.5 || idleFramesPainted === 0);
    if (shouldDrawGl) {
      lastGlDrawMs = nowMs;
      if (!S.playing && !hasTransient) idleFramesPainted++;
      gl.uniform2f(uLoc.uRes, glW, glH);
      gl.uniform1f(uLoc.uTime, shaderTime);
      gl.uniform2f(uLoc.uCard, cardCx, cardCy);
      gl.uniform3f(uLoc.uAc1, ac1[0] / 255, ac1[1] / 255, ac1[2] / 255);
      gl.uniform3f(uLoc.uAc2, ac2[0] / 255, ac2[1] / 255, ac2[2] / 255);
      gl.uniform4f(uLoc.uBands, vibeState.sub, vibeState.bass, vibeState.mid, vibeState.high);
      gl.uniform4f(uLoc.uFX, vibeState.beat, vibeState.drop, inten, isMono ? 1.0 : 0.0);
      gl.uniform4f(uLoc.uShock, shockR, shockStr, flareStr, flashAlpha);
      gl.uniform2f(uLoc.uShockPos, shockX, shockY);
      gl.uniform2f(uLoc.uFlarePos, flareX, flareY);
      gl.uniform1f(uLoc.uVibe, VIBE_INDEX[vibeId] ?? 0);
      gl.uniform1f(uLoc.uRgb, rgb);
      gl.uniform4f(uLoc.uCueTint, cueR, cueG, cueB, cueStr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Raios elétricos pontuais no foreground (apenas quando disparados por palavras como thunder/raio)
    if (canDrawFg) {
      if (!active || !cfg.stageFx || rm || !bolts.length) {
        if (fgDirty) { fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height); fgDirty = false; }
      } else {
        fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fgCtx.clearRect(0, 0, W, H);
        fgDirty = true;
        fgCtx.save();
        fgCtx.globalCompositeOperation = 'screen';
        for (let i = bolts.length - 1; i >= 0; i--) {
          const bt = bolts[i];
          bt.life -= dt * 4.2;
          if (bt.life <= 0) { bolts.splice(i, 1); continue; }
          fgCtx.strokeStyle = `rgba(160,235,255,${clamp(bt.life * 0.9, 0, 0.95).toFixed(3)})`;
          fgCtx.lineWidth = 2.6 * bt.life;
          fgCtx.beginPath();
          bt.pts.forEach((pt, idx) => (idx === 0 ? fgCtx.moveTo(pt.x, pt.y) : fgCtx.lineTo(pt.x, pt.y)));
          fgCtx.stroke();
        }
        fgCtx.restore();
      }
    }
  }

  return {
    bgCanvas,
    fgCanvas,
    hasWebGL: !!gl,
    syncSize,
    setPalette,
    triggerEvent,
    render,
    clear,
  };
}
