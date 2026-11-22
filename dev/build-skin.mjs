// Compila skin/src/index.mjs -> skin/skin.js (IIFE compatível com main.js e Chrome MV3 world: "MAIN").
//   node dev/build-skin.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entry = path.join(raiz, 'skin', 'src', 'index.mjs');
const outFile = path.join(raiz, 'skin', 'skin.js');

const result = await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome130'],
  minify: false,
  charset: 'utf8',
  legalComments: 'inline',
  write: false,
});

const rawCode = result.outputFiles[0].text.replace(/\r\n/g, '\n');
const banner = '// Vitral — bundle gerado a partir de skin/src/* por dev/build-skin.mjs.\n';
const finalCode = banner + rawCode;

fs.writeFileSync(outFile, finalCode, 'utf8');
console.log(`skin/skin.js compilado (${Buffer.byteLength(finalCode, 'utf8')} bytes, LF)`);
