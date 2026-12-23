export const CFG_DEF = {
  theme: 'claro',
  clock: true,
  colorMode: 'auto',
  color: '#ff4fa3',
  glow: true,
  glowFx: 'palco',
  glowAmount: 1.1,
  autoHide: false,
  bgVideo: true,
  bgDim: 0,
  bgBlur: 0,
  lyricStyle: 'edit',
  lyricSize: 1,
  eqOn: false,
  eqPreset: 'plano',
  eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  source: 'ytmusic',
  editMode: true,
  vibe: 'auto',
  fxIntensity: 1.0,
  stageFx: true,
  cameraFx: true,
  cinemaFx: true,
  editObjects: true,
  nextLinePreview: true,
};

export const THEMES = {
  claro: { blur: 1, sat: 1, bright: 1 },
  cristal: { blur: 0.35, sat: 1.1, bright: 1.08 },
  fume: { blur: 1.5, sat: 0.9, bright: 0.92 },
  noite: { blur: 2.2, sat: 0.8, bright: 0.8 },
  aurora: { blur: 1.2, sat: 1.3, bright: 1.02 },
  prisma: { blur: 0.95, sat: 1.45, bright: 1.08 },
  cinema: { blur: 1.85, sat: 0.95, bright: 0.86 },
};

export const EQ_F = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const EQ_PRE = {
  plano: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  graves: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  subgrave: [9, 8, 5, 2, 0, 0, 0, 0, 1, 2],
  agudos: [0, 0, 0, 0, 0, 1, 2, 4, 5, 6],
  voz: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  rock: [5, 4, 2, 0, -1, 0, 2, 3, 4, 4],
  hiphop: [6, 5, 3, 1, -1, -1, 1, 1, 2, 3],
  eletronica: [5, 4, 1, 0, -2, 1, 1, 2, 4, 5],
  acustico: [3, 3, 2, 1, 1, 1, 2, 3, 3, 2],
  loudness: [6, 4, 1, 0, -1, -1, 0, 1, 4, 5],
};

export function hexRgb(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
  if (!m) return [255, 96, 170];
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

export function createStore(storage = globalThis.localStorage) {
  return {
    get(k, d) {
      try {
        const v = storage?.getItem('vitral:' + k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        storage?.setItem('vitral:' + k, JSON.stringify(v));
      } catch {}
    },
  };
}
