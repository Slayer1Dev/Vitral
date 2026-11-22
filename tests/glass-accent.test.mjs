import test from 'node:test';
import assert from 'node:assert/strict';
import { fillLensPixels, createLensMapper, accentFromImageData } from '../skin/src/glass-core.mjs';

test('fillLensPixels mantém miolo neutro (128,128,128,255) e refrata as bordas', () => {
  const w = 120, h = 80;
  const buf = new Uint8ClampedArray(w * h * 4);
  fillLensPixels(buf, w, h, 18, 22);

  // Centro do painel deve ser neutro (128, 128, 128, 255)
  const midIdx = (Math.floor(h / 2) * w + Math.floor(w / 2)) * 4;
  assert.equal(buf[midIdx], 128);
  assert.equal(buf[midIdx + 1], 128);
  assert.equal(buf[midIdx + 2], 128);
  assert.equal(buf[midIdx + 3], 255);

  // Borda esquerda central deve puxar R != 128 e manter G == 128
  const leftEdgeIdx = (Math.floor(h / 2) * w + 1) * 4;
  assert.notEqual(buf[leftEdgeIdx], 128);
  assert.equal(buf[leftEdgeIdx + 1], 128);
  assert.equal(buf[leftEdgeIdx + 3], 255);

  // Borda superior central deve puxar G != 128
  const topEdgeIdx = (1 * w + Math.floor(w / 2)) * 4;
  assert.equal(buf[topEdgeIdx], 128);
  assert.notEqual(buf[topEdgeIdx + 1], 128);
});

test('createLensMapper faz cache hit e evicta por LRU ao exceder 32 entradas', () => {
  let renders = 0;
  const docStub = {
    createElement() {
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData() {},
          };
        },
        toDataURL() {
          renders++;
          return 'data:image/png;base64,render-' + renders;
        },
      };
    },
  };
  const lensMap = createLensMapper(docStub);
  const a1 = lensMap(100, 60, 14, 20);
  const a2 = lensMap(100, 60, 14, 20);
  assert.equal(a1, a2);
  assert.equal(renders, 1);

  for (let i = 1; i <= 32; i++) lensMap(100 + i, 60, 14, 20);
  assert.equal(renders, 33);
  // A primeira entrada (100x60) foi removida pelo LRU e deve renderizar novamente
  lensMap(100, 60, 14, 20);
  assert.equal(renders, 34);
});

test('accentFromImageData extrai cor saturada predominante e faz fallback em cinza', () => {
  // Imagem 28x28 magenta saturada (~#ff2e96)
  const mag = new Uint8ClampedArray(28 * 28 * 4);
  for (let i = 0; i < mag.length; i += 4) {
    mag[i] = 240; mag[i + 1] = 40; mag[i + 2] = 150; mag[i + 3] = 255;
  }
  const resMag = accentFromImageData(mag);
  assert.ok(resMag.ac[0] > resMag.ac[1] && resMag.ac[2] > resMag.ac[1]);
  assert.ok(resMag.acl[1] > resMag.ac[1]);

  // Imagem 28x28 escala de cinza -> fallback neutro [225, 225, 235]
  const gray = new Uint8ClampedArray(28 * 28 * 4);
  for (let i = 0; i < gray.length; i += 4) {
    gray[i] = gray[i + 1] = gray[i + 2] = 128; gray[i + 3] = 255;
  }
  assert.deepEqual(accentFromImageData(gray), { ac: [225, 225, 235], acl: [245, 245, 250] });
});
