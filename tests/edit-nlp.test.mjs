import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EditNLP, createEditNLP } from '../skin/src/edit-nlp.mjs';
import { WORD_FX, fluentUrl, editLogo } from '../skin/src/catalog.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { cases } = JSON.parse(fs.readFileSync(path.join(raiz, 'shared', 'catalog', 'nlp-test-cases.json'), 'utf8'));

test('EditNLP reproduz 100% dos casos compartilhados em shared/catalog/nlp-test-cases.json', () => {
  assert.ok(cases.length >= 15);
  for (const tc of cases) {
    const got = EditNLP.thingAt(tc.words, tc.index);
    if (tc.expected === null) {
      assert.equal(got, null, `Esperava null para [${tc.words.join(' ')}] @${tc.index}`);
    } else {
      assert.ok(got, `Esperava resultado para [${tc.words.join(' ')}] @${tc.index}`);
      for (const [k, v] of Object.entries(tc.expected)) {
        assert.equal(got[k], v, `Divergência em ${k} para [${tc.words.join(' ')}] @${tc.index}`);
      }
    }
  }
});

test('EditNLP cobre casos extras EN/PT-BR, guardas contextuais e rotação de variantes', () => {
  assert.equal(EditNLP.clean('Coração!'), 'coracao');

  const nike = EditNLP.thingAt(['wearing', 'nike', 'today'], 1);
  assert.equal(nike?.slug, 'nike');
  assert.equal(nike?.brand, true);

  const gucci = EditNLP.thingAt(['she', 'got', 'gucci', 'bag'], 2);
  assert.equal(gucci?.slug, 'gucci');

  const bolsa = EditNLP.thingAt(['minha', 'bolsa', 'nova'], 1);
  assert.equal(bolsa?.icon, 'handbag');

  const dinheiro = EditNLP.thingAt(['contando', 'dinheiro', 'hoje'], 1);
  assert.equal(dinheiro?.icon, 'cash');

  const coracao = EditNLP.thingAt(['meu', 'coração', 'partido', 'dói'], 1);
  assert.equal(coracao?.icon, 'broken_heart');
  assert.equal(coracao?.span, 2);

  const estrela = EditNLP.thingAt(['vi', 'uma', 'estrela', 'cadente'], 2);
  assert.equal(estrela?.icon, 'shooting_star');
  assert.equal(estrela?.span, 2);

  // Guardas contextuais
  assert.equal(EditNLP.thingAt(['drinking', 'iced', 'coffee'], 1), null);
  assert.equal(EditNLP.thingAt(['bag', 'it', 'up'], 0), null);

  // Rotação com recent evitando repetição no mesmo conceito
  const variant = EditNLP.thingAt(['counting', 'cash', 'now'], 1, { recent: ['cash', 'bill'] });
  assert.equal(variant?.icon, 'coin');
});

test('EditNLP em modo measured trata songBrands e songObjects específicos', () => {
  const measuredNlp = createEditNLP({ isMeasuredTrack: () => true });
  const threeStripes = measuredNlp.thingAt(['rocking', 'three', 'stripes'], 1);
  assert.equal(threeStripes?.slug, 'adidas');
  assert.equal(threeStripes?.span, 2);

  const wifeBeat = measuredNlp.thingAt(['white', 'wife', 'beat'], 1);
  assert.equal(wifeBeat?.icon, 'tank');

  const icedTea = measuredNlp.thingAt(['iced', 'tee'], 1);
  assert.equal(icedTea?.icon, 'cup');
});

test('WORD_FX, fluentUrl e editLogo resolvem recursos esperados', () => {
  assert.equal(WORD_FX.fogo, 'fogo');
  assert.equal(WORD_FX.gelo, 'gelo');
  assert.equal(WORD_FX.ouro, 'ouro');

  assert.equal(
    fluentUrl('diamond'),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Gem%20stone/3D/gem_stone_3d.png'
  );
  assert.equal(
    fluentUrl('pray'),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Folded%20hands/Default/3D/folded_hands_3d_default.png'
  );
  assert.equal(
    fluentUrl('shirt'),
    'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/T-shirt/3D/t-shirt_3d.png'
  );
  assert.equal(fluentUrl('inexistente_xyz'), null);

  assert.ok(editLogo('gucci')?.startsWith('data:image/svg+xml,'));
  assert.equal(editLogo('mercedes'), 'https://cdn.jsdelivr.net/npm/simple-icons@9/icons/mercedes.svg');
  assert.equal(editLogo('nike'), 'https://cdn.simpleicons.org/nike/white');
  assert.equal(editLogo(null), null);
});
