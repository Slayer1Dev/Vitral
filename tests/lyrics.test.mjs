import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanMeta,
  parseLrc,
  distributePlainLyrics,
  computeLineTiming,
  createLruCache,
  fetchTimeout,
} from '../skin/src/lyrics-core.mjs';

test('cleanMeta remove ruídos comuns mantendo título e artista limpos', () => {
  assert.deepEqual(
    cleanMeta('FE!N (Official Music Video) ft. Playboi Carti | Circus Maximus', 'Travis Scott - Topic', false),
    { title: 'FE!N', artist: 'Travis Scott' }
  );
  assert.deepEqual(
    cleanMeta('Travis Scott - STARGAZING (Ao Vivo no Brasil) [4K]', 'Canal Qualquer', false),
    { title: 'STARGAZING', artist: 'Travis Scott' }
  );
  assert.deepEqual(
    cleanMeta('STARGAZING (Ao Vivo no Brasil) [4K]', 'TravisScottVEVO • 2M visualizações', true),
    { title: 'STARGAZING', artist: 'TravisScott' }
  );
  assert.deepEqual(
    cleanMeta('Money Trees (Remastered 2022) (Deluxe)', 'Kendrick Lamar feat. Jay Rock', true),
    { title: 'Money Trees', artist: 'Kendrick Lamar' }
  );
  assert.deepEqual(
    cleanMeta('Runaway (Visualizer) (Slowed + Reverb) (Explicit)', 'Kanye West', true),
    { title: 'Runaway', artist: 'Kanye West' }
  );
});

test('parseLrc suporta multi-timestamp, tags enhanced inline, cabeçalhos e ordenação', () => {
  const raw = [
    '[ar:Artista Exemplo]',
    '[ti:Música Exemplo]',
    '[00:25.50][01:10.00] Refrão <00:25.80> principal',
    '[00:10.25] Primeira linha',
    '[00:05.00] ',
  ].join('\n');

  const lines = parseLrc(raw);
  assert.equal(lines.length, 4);
  assert.deepEqual(lines.map((l) => l.t), [5, 10.25, 25.5, 70]);
  assert.equal(lines[1].s, 'Primeira linha');
  assert.equal(lines[2].s, 'Refrão principal');
  assert.equal(lines[3].s, 'Refrão principal');
});

test('distributePlainLyrics distribui texto na duração e marca estimated', () => {
  assert.deepEqual(distributePlainLyrics('a\nb', 0), []);
  assert.deepEqual(distributePlainLyrics('   \n  ', 180), []);

  const lines = distributePlainLyrics('Linha 1\n\nLinha 2\nLinha 3', 100);
  assert.equal(lines.length, 3);
  assert.ok(lines.every((l) => l.estimated === true));
  assert.ok(lines[0].t < lines[1].t && lines[1].t < lines[2].t);
  assert.ok(lines[2].end <= 100);
});

test('computeLineTiming respeita limite de passo e starts medidos', () => {
  const lines = [
    { t: 10, s: 'um dois tres quatro' },
    { t: 12, s: 'cinco seis', starts: [12.1, 12.6] },
  ];
  const tm0 = computeLineTiming(lines, 0);
  assert.ok(tm0.step <= 0.3);
  assert.equal(tm0.at(0), 10);
  assert.ok(tm0.at(1) > 10);

  const tm1 = computeLineTiming(lines, 1);
  assert.equal(tm1.at(0), 12.1);
  assert.equal(tm1.at(1), 12.6);
});

test('createLruCache evicta a entrada menos recentemente usada ao atingir 32 itens', () => {
  const cache = createLruCache(32);
  for (let i = 1; i <= 32; i++) cache.set('id-' + i, { i });
  assert.equal(cache.size, 32);
  // Acessar id-1 o promove para o mais recente
  assert.deepEqual(cache.get('id-1'), { i: 1 });
  // Inserir id-33 deve evictar id-2 (não id-1)
  cache.set('id-33', { i: 33 });
  assert.equal(cache.size, 32);
  assert.deepEqual(cache.get('id-1'), { i: 1 });
  assert.equal(cache.get('id-2'), null);
  assert.deepEqual(cache.get('id-33'), { i: 33 });
});

test('fetchTimeout cancela requisição quando AbortController aborta', async () => {
  const ac = new AbortController();
  let sawAborted = false;
  const mockFetch = (_url, { signal }) => new Promise((_res, rej) => {
    signal.addEventListener('abort', () => {
      sawAborted = true;
      rej(new Error('Aborted'));
    });
  });

  const p = fetchTimeout('https://lrclib.net/api/get/1', ac.signal, 5000, mockFetch);
  ac.abort();
  await assert.rejects(p, /Aborted/);
  assert.equal(sawAborted, true);
});
