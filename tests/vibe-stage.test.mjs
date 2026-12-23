import test from 'node:test';
import assert from 'node:assert/strict';
import { VIBES, VIBE_LIST, classifyTrackVibe, createVibeEngine } from '../skin/src/vibe-engine.mjs';
import { deriveSecondaryAccent } from '../skin/src/glass-core.mjs';
import { STAGE_WORD_FX } from '../skin/src/edit-director.mjs';

test('classifyTrackVibe identifica corretamente a vibe de faixas e artistas variados', () => {
  assert.equal(classifyTrackVibe('$100,000,000', 'Don Toliver'), 'hype');
  assert.equal(classifyTrackVibe('Murder In My Mind (Phonk)', 'Kordhell'), 'drift');
  assert.equal(classifyTrackVibe('One More Time', 'Daft Punk'), 'neon');
  assert.equal(classifyTrackVibe('Interstellar Main Theme (OST)', 'Hans Zimmer'), 'cinema');
  assert.equal(classifyTrackVibe('Rainy Night Lo-Fi Study', 'Lofi Girl'), 'chill');
  assert.deepEqual(VIBE_LIST, ['auto', 'hype', 'neon', 'cinema', 'drift', 'chill']);
  assert.ok(VIBES.hype && VIBES.neon && VIBES.cinema && VIBES.drift && VIBES.chill);
});

test('createVibeEngine analisa bandas, detecta kick, drop e suporta modo sintético', () => {
  const ve = createVibeEngine();
  ve.resetTrack('$100,000,000', 'Don Toliver');
  assert.equal(ve.state.activeVibe, 'hype');

  // Simula build-up calmo
  const quiet = new Uint8Array(128).fill(18);
  let t = 1000;
  for (let i = 0; i < 45; i++) {
    ve.update(quiet, t, { playing: true, forcedVibe: 'auto' });
    t += 16;
  }
  assert.ok(ve.state.energy < 0.2);

  // Simula explosão de grave/drop
  const dropSpec = new Uint8Array(128).fill(95);
  for (let i = 1; i <= 8; i++) dropSpec[i] = 245;
  for (let i = 20; i <= 50; i++) dropSpec[i] = 190;
  ve.update(dropSpec, t + 16, { playing: true, forcedVibe: 'auto' });

  assert.equal(ve.state.isKick, true);
  assert.equal(ve.state.isDropStart, true);
  assert.ok(ve.state.drop >= 0.9);
  assert.ok(ve.state.bass > 0.45);
  assert.equal(ve.state.sectionIntensity, 'drop');

  // Trigger manual por palavra da letra
  ve.triggerCue('impact', 1);
  assert.equal(ve.state.cueKind, 'impact');
  assert.ok(ve.state.cueFlash >= 0.9);

  // Vibe forçada e modo sintético (Spotify)
  ve.update(null, t + 500, { playing: true, forcedVibe: 'neon', synthetic: true });
  assert.equal(ve.state.activeVibe, 'neon');
  assert.ok(ve.state.energy > 0);
});

test('deriveSecondaryAccent gera contraste harmônico e resgata capas monocromáticas', () => {
  const mono = deriveSecondaryAccent({ ac: [225, 225, 235], acl: [245, 245, 250] }, 'hype');
  assert.equal(mono.monochrome, true);
  assert.deepEqual(mono.ac2, [155, 205, 255]);

  const monoDrift = deriveSecondaryAccent({ ac: [225, 225, 235], acl: [245, 245, 250] }, 'drift');
  assert.equal(monoDrift.monochrome, true);
  assert.deepEqual(monoDrift.ac2, [255, 58, 92]);

  const monoNeon = deriveSecondaryAccent({ ac: [225, 225, 235], acl: [245, 245, 250] }, 'neon');
  assert.equal(monoNeon.monochrome, true);
  assert.deepEqual(monoNeon.ac2, [0, 232, 255]);

  const sat = deriveSecondaryAccent({ ac: [235, 50, 140], acl: [246, 142, 192] }, 'hype');
  assert.equal(sat.monochrome, false);
  assert.equal(sat.ac2.length, 3);
});

test('STAGE_WORD_FX mapeia gatilhos semânticos EN e PT-BR para eventos de palco', () => {
  assert.equal(STAGE_WORD_FX.clap, 'impact');
  assert.equal(STAGE_WORD_FX.drop, 'drop');
  assert.equal(STAGE_WORD_FX.fire, 'fire');
  assert.equal(STAGE_WORD_FX.fogo, 'fire');
  assert.equal(STAGE_WORD_FX.ice, 'ice');
  assert.equal(STAGE_WORD_FX.diamante, 'ice');
  assert.equal(STAGE_WORD_FX.million, 'wealth');
  assert.equal(STAGE_WORD_FX.drift, 'speed');
  assert.equal(STAGE_WORD_FX.thunder, 'electric');
  assert.equal(STAGE_WORD_FX.sonho, 'dream');
});
