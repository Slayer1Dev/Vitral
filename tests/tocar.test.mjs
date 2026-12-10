import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { lerPedidoTocar } = require('../lib/tocar.js');

test('tocar: lê a consulta codificada e ignora quem não pediu', () => {
  assert.equal(lerPedidoTocar(['Vitral.exe', '--tocar=3333%20do%20Matu%C3%AA']), '3333 do Matuê');
  assert.equal(lerPedidoTocar(['Vitral.exe', '--tocar=']), '');
  assert.equal(lerPedidoTocar(['Vitral.exe', '--dev']), null);
  assert.equal(lerPedidoTocar(undefined), null);
});

test('tocar: limpa controle, junta espaços e corta em 200', () => {
  assert.equal(lerPedidoTocar(['--tocar=a%0Ab%09%09c']), 'a b c');
  assert.equal(lerPedidoTocar(['--tocar=' + 'x'.repeat(500)]).length, 200);
  assert.equal(lerPedidoTocar(['--tocar=100%']), '100%');
});
