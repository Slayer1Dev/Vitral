import {
  songBrands,
  songObjects,
  EDIT_BRANDS,
  EDIT_OBJECTS,
  OBJECT_CAT,
  CONCEPT_VARIANTS,
  CONCEPT_LEXICON,
  LEXICON_PHRASES,
  FLUENT,
} from './catalog.mjs';

export function createEditNLP({ isMeasuredTrack = () => false } = {}) {
  return {
    clean(w) {
      return (w || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
    },
    pickVariant(icon, concept, recent) {
      const pool = concept && CONCEPT_VARIANTS[concept];
      if (!pool || !recent?.length) return icon;
      if (!recent.includes(icon)) return icon;
      return pool.find((cand) => FLUENT[cand] && !recent.includes(cand)) || icon;
    },
    // Palavra → Contexto → Conceito → Recurso visual → Categoria 3D
    thingAt(words, i, opts) {
      const lineWords = opts?.cleaned || words.map((w) => this.clean(w));
      const a = lineWords[i] || '', prev = lineWords[i - 1] || '', next = lineWords[i + 1] || '';
      if (!a) return null;
      const two = a + ' ' + next, three = two + ' ' + (lineWords[i + 2] || '');
      if (/^(million|millions|milli|milly|bilhao|billion|milhao|milhoes)$/.test(a)) return { fx: 'rain', span: 1, concept: 'wealth' };
      if (opts?.measured ?? isMeasuredTrack()) {
        if (songBrands[a] === null || songBrands[two] === null) return null;
        if (/^tees?$/.test(a) && prev === 'iced') return { icon: 'cup', span: 1, brand: false, cat: 'drink' };
        const phrase = songBrands[two];
        if (Array.isArray(phrase)) return { slug: phrase[0], icon: phrase[1], span: 2, brand: true };
        const brand = songBrands[a];
        if (Array.isArray(brand)) return { slug: brand[0], icon: brand[1], span: 1, brand: true };
        if (a === 'checks' && lineWords.some((w) => /^(sneakers|nikes)$/.test(w))) {
          return { slug: 'nike', icon: 'sneaker', span: 1, brand: true };
        }
        if (a === 'love' || a === 'amor' || (a === 'bag' && next === 'it')) return null;
        for (const [icon, pattern] of Object.entries(songObjects)) {
          if (pattern.test(a)) return { icon, span: 1, brand: false, cat: OBJECT_CAT[icon] || 'heavy' };
        }
      }
      // Guardas contextuais e desambiguação (não usar ícone literal onde o sentido é idiomático/diferente)
      if (/^(love|amor|like)$/.test(a) && !/^(my|true|pure|real|self|first)$/.test(prev) && words.length > 2) return null;
      if (a === 'cap' && prev === 'no') return null; // coberto pelo bigrama "no cap" no índice anterior
      if ((a === 'bad' && prev === 'my') || (a === 'cold' && next === 'shoulder') || (a === 'bag' && next === 'it')) return null;
      if (a === 'rock' && lineWords.some((w) => /^(roll|band|guitar|stage|metal|concert)$/.test(w))) return { icon: 'guitar', span: 1, brand: false, cat: 'pendulum' };
      if (a === 'bands' && lineWords.some((w) => /^(stage|concert|play|sing|guitar|tour)$/.test(w))) return { icon: 'notes', span: 1, brand: false, cat: 'heavy' };
      if (a === 'bars' && lineWords.some((w) => /^(rap|spit|flow|mic|verse|beat)$/.test(w))) return { icon: 'mic', span: 1, brand: false, cat: 'pendulum' };
      if (a === 'key' && lineWords.some((w) => /^(piano|play|melody|note|chord)$/.test(w))) return { icon: 'piano', span: 1, brand: false, cat: 'heavy' };
      if ((a === 'ice' || a === 'iced') && /^(tea|coffee|cafe|latte)$/.test(next)) return null;
      if ((a === 'ice' || a === 'iced' || a === 'icy') && lineWords.some((w) => /^(wrist|neck|chain|ring|watch|rollie|patek|cartier|vvs|diamond|bling|carat)$/.test(w))) {
        const icon = this.pickVariant('diamond', 'cold_flex', opts?.recent);
        return { icon, span: 1, brand: false, concept: 'cold_flex', cat: OBJECT_CAT[icon] || 'gem' };
      }
      if (/^drip(pin|ping)?$/.test(a) && lineWords.some((w) => /^(water|rain|sink|tap)$/.test(w))) return { icon: 'drop', span: 1, brand: false, cat: 'float' };
      if (a === 'fire' && lineWords.some((w) => /^(gun|glock|shot|shots|shoot)$/.test(w))) return { icon: 'boom', span: 1, brand: false, cat: 'heavy' };
      // Frases de marca e conceito (3 ou 2 palavras)
      const b3 = EDIT_BRANDS[three]; if (Array.isArray(b3)) return { slug: b3[0], icon: b3[1], span: 3, brand: true, cat: b3[0] ? 'chrome' : (OBJECT_CAT[b3[1]] || 'heavy') };
      const b2 = EDIT_BRANDS[two]; if (Array.isArray(b2)) return { slug: b2[0], icon: b2[1], span: 2, brand: true, cat: b2[0] ? 'chrome' : (OBJECT_CAT[b2[1]] || 'heavy') };
      const lp = LEXICON_PHRASES[two];
      if (lp) {
        const icon = this.pickVariant(lp[0], lp[1], opts?.recent);
        return { icon, span: 2, brand: false, concept: lp[1], cat: OBJECT_CAT[icon] || 'heavy' };
      }
      const b1 = EDIT_BRANDS[a]; if (Array.isArray(b1)) return { slug: b1[0], icon: b1[1], span: 1, brand: true, cat: b1[0] ? 'chrome' : (OBJECT_CAT[b1[1]] || 'heavy') };
      const lex = CONCEPT_LEXICON[a];
      if (lex) {
        const icon = this.pickVariant(lex[0], lex[1], opts?.recent);
        return { icon, span: 1, brand: false, concept: lex[1], cat: OBJECT_CAT[icon] || 'heavy' };
      }
      for (const k in EDIT_OBJECTS) if (EDIT_OBJECTS[k].test(a)) {
        const icon = this.pickVariant(k, k, opts?.recent);
        return { slug: null, icon, span: 1, brand: false, cat: OBJECT_CAT[icon] || 'heavy' };
      }
      return null;
    },
  };
}

export const EditNLP = createEditNLP();
