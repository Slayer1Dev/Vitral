export function createLruCache(max = 32) {
  const map = new Map();
  return {
    get(key) {
      if (!key || !map.has(key)) return null;
      const val = map.get(key);
      map.delete(key);
      map.set(key, val);
      return val;
    },
    set(key, val) {
      if (!key) return;
      if (map.has(key)) map.delete(key);
      else if (map.size >= max) map.delete(map.keys().next().value);
      map.set(key, val);
    },
    delete(key) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
    get size() {
      return map.size;
    },
  };
}

export function cleanMeta(rawTitle = '', rawArtist = '', isAtv = false) {
  let title = String(rawTitle || '');
  const cleanArtist = (s) => String(s || '').split('•')[0].trim().replace(/\s*[-–—]\s*Topic$/i, '').replace(/\s*VEVO$/i, '').trim();
  let artist = cleanArtist(rawArtist);
  const credit = !isAtv && title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (credit) {
    artist = cleanArtist(credit[1]);
    title = credit[2];
  }
  title = title
    .replace(/\s+\|\s+.*$/, '')
    .replace(/\s*[(\[](?:official\s+)?(?:music\s+video|video(?:\s*clip)?|audio|lyric(?:s|\s+video)?|clipe\s+oficial|v[ií]deo\s+oficial|ao\s+vivo[^)\]]*|live[^)\]]*|remaster(?:ed)?[^)\]]*|deluxe[^)\]]*|visualizer|slowed[^)\]]*|sped\s+up[^)\]]*|explicit|clean|hd|4k)(?:\s+(?:hd|4k))?[)\]]/gi, '')
    .replace(/\s*[(\[](?:feat|ft|part)\.?\s+[^)\]]+[)\]]/gi, '')
    .replace(/\s+[-–—]\s+(?:ao\s+vivo|live|remaster(?:ed)?|acoustic|ac[uú]stico|radio\s+edit).*$/i, '')
    .replace(/\s+(?:feat|ft|part)\.?\s+.*$/i, '');
  artist = artist.replace(/\s+(?:feat|ft|part)\.?\s+.*$/i, '');
  return { title: title.trim(), artist: artist.trim() };
}

export function parseLrc(raw) {
  const out = [];
  for (const line of String(raw || '').split(/\r?\n/)) {
    const tags = [...line.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.,]\d{1,3})?)\]/g)];
    if (!tags.length) continue;
    const text = line
      .replace(/\[(\d{1,3}):(\d{1,2}(?:[.,]\d{1,3})?)\]/g, '')
      .replace(/<\d{1,3}:\d{1,2}(?:[.,]\d{1,3})?>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    for (const m of tags) {
      out.push({ t: +m[1] * 60 + parseFloat(m[2].replace(',', '.')), s: text });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export function distributePlainLyrics(text, dur) {
  const rows = String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (!rows.length || !(dur > 0)) return [];
  const start = Math.min(5, dur * 0.05);
  const end = Math.max(start + 1, Math.max(dur * 0.92, dur - 4));
  const span = Math.max(1, end - start);
  return rows.map((s, i) => ({
    t: start + (i / rows.length) * span,
    end: Math.min(dur, start + ((i + 1) / rows.length) * span),
    s,
    estimated: true,
  }));
}

export function computeLineTiming(lines, idx) {
  const ln = lines?.[idx];
  if (!ln) return null;
  const words = ln.s.split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const nextT = lines[idx + 1]?.t ?? ln.t + 4;
  const dur = Math.max(0.6, Math.min(6, nextT - ln.t));
  const step = Math.min(0.3, (dur * 0.7) / words.length);
  return { ln, words, step, at: (i) => ln.starts?.[i] ?? (ln.t + i * step) };
}

export async function fetchTimeout(url, signal, ms = 8000, fetchFn = globalThis.fetch) {
  const ac = new AbortController();
  const onAbort = () => ac.abort();
  if (signal) {
    if (signal.aborted) ac.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    return await fetchFn(url, { signal: ac.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
