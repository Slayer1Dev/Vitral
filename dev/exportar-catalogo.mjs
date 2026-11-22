// Exporta os catálogos declarativos do Vitral (skin/src/catalog.mjs + config.mjs) para shared/catalog/*.json
// para uso compartilhado pelo app Android nativo (fonte única da verdade).
//   node dev/exportar-catalogo.mjs [--sync-android]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CFG_DEF, THEMES, EQ_F, EQ_PRE } from '../skin/src/config.mjs';
import {
  TRACK_ART,
  WORD_SCORE,
  MEDIDOS,
  BRAND_SVGS,
  WIDE_LOGOS,
  SI9_SLUGS,
  EDIT_BRANDS,
  EDIT_OBJECTS,
  songBrands,
  songObjects,
  EDIT_ICONS,
  OBJECT_CAT,
  CONCEPT_VARIANTS,
  CONCEPT_LEXICON,
  LEXICON_PHRASES,
  FLUENT,
  WORD_FX,
} from '../skin/src/catalog.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(raiz, 'shared', 'catalog');
fs.mkdirSync(outDir, { recursive: true });
const syncAndroid = process.argv.includes('--sync-android');
const androidAssetsDir = path.join(raiz, 'android', 'app', 'src', 'main', 'assets', 'catalog');
const writeAndroid = syncAndroid && fs.existsSync(path.join(raiz, 'android', 'app', 'src', 'main'));
if (writeAndroid) fs.mkdirSync(androidAssetsDir, { recursive: true });

const writeJson = (name, data) => {
  const payload = JSON.stringify(data, null, 2) + '\n';
  const full = path.join(outDir, name);
  fs.writeFileSync(full, payload, 'utf8');
  if (writeAndroid) fs.writeFileSync(path.join(androidAssetsDir, name), payload, 'utf8');
  return full;
};

writeJson('nlp-catalog.json', {
  version: 1,
  fluent: FLUENT,
  wideLogos: [...WIDE_LOGOS],
  si9Slugs: [...SI9_SLUGS],
  editBrands: EDIT_BRANDS,
  editObjects: Object.fromEntries(Object.entries(EDIT_OBJECTS).map(([k, r]) => [k, r.source])),
  songBrands,
  songObjects: Object.fromEntries(Object.entries(songObjects).map(([k, r]) => [k, r.source])),
  objectCat: OBJECT_CAT,
  conceptVariants: CONCEPT_VARIANTS,
  conceptLexicon: CONCEPT_LEXICON,
  lexiconPhrases: LEXICON_PHRASES,
  wordFx: WORD_FX,
});

writeJson('brand-svgs.json', {
  version: 1,
  brandSvgs: BRAND_SVGS,
  editIcons: EDIT_ICONS,
});

writeJson('measured-scores.json', {
  version: 1,
  medidos: MEDIDOS,
  wordScore: WORD_SCORE,
  trackArt: TRACK_ART,
});

writeJson('audio-themes.json', {
  version: 1,
  defaults: CFG_DEF,
  themes: THEMES,
  eqFrequencies: EQ_F,
  eqPresets: EQ_PRE,
});

// Casos de teste compartilhados para validar paridade 1:1 entre EditNLP (JS) e EditNLP (Kotlin)
const nlpTestCases = [
  { words: ['I', 'got', 'iced', 'out', 'diamonds', 'on', 'my', 'wrist'], index: 2, expected: { icon: 'diamond', concept: 'cold_flex', cat: 'gem' } },
  { words: ['drinking', 'iced', 'tea', 'today'], index: 1, expected: null },
  { words: ['no', 'cap', 'baby'], index: 0, expected: { icon: 'verified', concept: 'power', span: 2 } },
  { words: ['no', 'cap', 'baby'], index: 1, expected: null },
  { words: ['play', 'rock', 'on', 'my', 'guitar'], index: 1, expected: { icon: 'guitar', cat: 'pendulum' } },
  { words: ['spit', 'bars', 'on', 'the', 'mic'], index: 1, expected: { icon: 'mic', cat: 'pendulum' } },
  { words: ['fire', 'from', 'the', 'glock'], index: 0, expected: { icon: 'boom', cat: 'heavy' } },
  { words: ['driving', 'my', 'rolls', 'royce', 'tonight'], index: 2, expected: { slug: 'rollsroyce', icon: 'car', span: 2, brand: true } },
  { words: ['carrying', 'louis', 'vuitton', 'bag'], index: 1, expected: { slug: 'louisvuitton', icon: 'handbag', span: 2, brand: true } },
  { words: ['making', 'a', 'million', 'dollars'], index: 2, expected: { fx: 'rain', concept: 'wealth' } },
  { words: ['gelo', 'no', 'pulso', 'com', 'diamante'], index: 4, expected: { icon: 'diamond', concept: 'luxury', cat: 'gem' } },
  { words: ['drip', 'water', 'from', 'the', 'sink'], index: 0, expected: { icon: 'drop', cat: 'float' } },
  { words: ['cold', 'shoulder', 'all', 'night'], index: 0, expected: null },
  { words: ['my', 'bad', 'sorry'], index: 1, expected: null },
  { words: ['mercedes', 'benz', 'cruising'], index: 0, expected: { slug: 'mercedes', icon: 'car', brand: true } },
];
writeJson('nlp-test-cases.json', { version: 1, cases: nlpTestCases });

console.log('Catálogo compartilhado exportado em', outDir);
console.log({
  fluent: Object.keys(FLUENT).length,
  editBrands: Object.keys(EDIT_BRANDS).length,
  brandSvgs: Object.keys(BRAND_SVGS).length,
  editIcons: Object.keys(EDIT_ICONS).length,
  conceptLexicon: Object.keys(CONCEPT_LEXICON).length,
  lexiconPhrases: Object.keys(LEXICON_PHRASES).length,
  wordFx: Object.keys(WORD_FX).length,
  medidos: Object.keys(MEDIDOS).length,
  eqPresets: Object.keys(EQ_PRE).length,
  nlpTests: nlpTestCases.length,
});
