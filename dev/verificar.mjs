// Verificação rápida de integridade da versão PC do Vitral.
//   node dev/verificar.mjs [--allow-dev-ext]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const allowDevExt = process.argv.includes('--allow-dev-ext');
const errors = [];
const ok = [];

const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
const targetVersion = pkg.version;

function walk(dir, predicate) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, predicate));
    else if (predicate(full, entry.name)) out.push(full);
  }
  return out;
}

// 1. Sintaxe JS / MJS
const jsFiles = [
  path.join(raiz, 'main.js'),
  path.join(raiz, 'preload.js'),
  path.join(raiz, 'skin', 'skin.js'),
  path.join(raiz, 'extensao', 'skin.js'),
  path.join(raiz, 'extensao', 'host.js'),
  path.join(raiz, 'extensao', 'bg.js'),
  ...walk(path.join(raiz, 'lib'), (_, n) => /\.(js|mjs|cjs)$/.test(n)),
  ...walk(path.join(raiz, 'skin', 'src'), (_, n) => /\.(js|mjs)$/.test(n)),
  ...walk(path.join(raiz, 'dev'), (_, n) => /\.mjs$/.test(n)),
  ...walk(path.join(raiz, 'tests'), (_, n) => /\.(js|mjs)$/.test(n)),
].filter((f) => fs.existsSync(f));

for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (e) {
    errors.push(`Erro de sintaxe em ${path.relative(raiz, file)}: ${e.stderr?.toString() || e.message}`);
  }
}
ok.push(`Sintaxe JS/MJS: ${jsFiles.length} arquivos OK`);

// 2. Verificação de 0 CRLF nos arquivos ativos PC
const TEXT_EXT = /\.(js|mjs|cjs|css|html|json|md|txt|svg)$/i;
const rootFiles = [
  '.gitignore', 'package.json', 'main.js', 'preload.js', 'offline.html', 'CHANGELOG.md',
].map((f) => path.join(raiz, f)).filter((f) => fs.existsSync(f));

const pcTextFiles = [
  ...rootFiles,
  ...walk(path.join(raiz, 'lib'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'skin'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'extensao'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'shared'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'tests'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'docs'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'build'), (_, n) => TEXT_EXT.test(n)),
  ...walk(path.join(raiz, 'dev'), (_, n) => TEXT_EXT.test(n) && !/^skin-(antes|astra)/.test(n)),
];

const crlfFiles = [];
for (const file of pcTextFiles) {
  const buf = fs.readFileSync(file);
  for (let i = 0; i < buf.length - 1; i++) {
    if (buf[i] === 13 && buf[i + 1] === 10) {
      crlfFiles.push(path.relative(raiz, file));
      break;
    }
  }
}
if (crlfFiles.length) errors.push(`CRLF encontrado em: ${crlfFiles.join(', ')}`);
else ok.push(`Quebras de linha LF: ${pcTextFiles.length} arquivos PC verificados (0 CRLF)`);

// 3. Trusted Types e proibição de HTML inseguro
const skinBundle = fs.readFileSync(path.join(raiz, 'skin', 'skin.js'), 'utf8');
const skinInnerMatches = [...skinBundle.matchAll(/\.innerHTML\b/g)];
if (skinInnerMatches.length !== 1) {
  errors.push(`Trusted Types: skin/skin.js possui ${skinInnerMatches.length} ocorrências de .innerHTML (esperado: 1 no wrapper H)`);
} else {
  const idx = skinInnerMatches[0].index;
  const line = skinBundle.slice(Math.max(0, skinBundle.lastIndexOf('\n', idx) + 1), skinBundle.indexOf('\n', idx));
  if (!/createHTML\(s\)\s*:\s*s/.test(line) && !/ttp\.createHTML/.test(line)) {
    errors.push(`Trusted Types: única ocorrência de .innerHTML em skin/skin.js não está no wrapper H: ${line.trim()}`);
  }
}

const skinSrcFiles = walk(path.join(raiz, 'skin', 'src'), (_, n) => /\.(js|mjs)$/.test(n));
let srcInnerTotal = 0;
for (const file of skinSrcFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  const m = [...txt.matchAll(/\.innerHTML\b/g)];
  srcInnerTotal += m.length;
  for (const hit of m) {
    const line = txt.slice(Math.max(0, txt.lastIndexOf('\n', hit.index) + 1), txt.indexOf('\n', hit.index));
    if (!/ttp\.createHTML/.test(line)) {
      errors.push(`Trusted Types: .innerHTML fora do wrapper H em ${path.relative(raiz, file)}: ${line.trim()}`);
    }
  }
}
if (skinSrcFiles.length && srcInnerTotal !== 1) {
  errors.push(`Trusted Types: skin/src/* possui ${srcInnerTotal} ocorrências de .innerHTML (esperado: 1)`);
}

for (const file of [path.join(raiz, 'skin', 'skin.js'), ...skinSrcFiles, path.join(raiz, 'offline.html')].filter((f) => fs.existsSync(f))) {
  const txt = fs.readFileSync(file, 'utf8');
  if (/\b(?:outerHTML|insertAdjacentHTML|document\.write)\b/.test(txt)) {
    errors.push(`Uso proibido de outerHTML/insertAdjacentHTML/document.write em ${path.relative(raiz, file)}`);
  }
}
ok.push('Trusted Types e segurança DOM: OK');

// 4. Sincronia skin/skin.js == extensao/skin.js
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const extSkinPath = path.join(raiz, 'extensao', 'skin.js');
if (!fs.existsSync(extSkinPath)) {
  errors.push('extensao/skin.js ausente');
} else if (sha(path.join(raiz, 'skin', 'skin.js')) !== sha(extSkinPath)) {
  errors.push('Dessincronia: skin/skin.js !== extensao/skin.js (rode node dev/montar-extensao.mjs)');
} else {
  ok.push('Sincronia skin/skin.js === extensao/skin.js: OK');
}

// 5. Manifesto da extensão e versão unificada
const manifestPath = path.join(raiz, 'extensao', 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  errors.push('extensao/manifest.json ausente');
} else {
  const rawMan = fs.readFileSync(manifestPath, 'utf8');
  if (!rawMan.endsWith('\n')) errors.push('extensao/manifest.json sem newline final');
  try {
    const man = JSON.parse(rawMan);
    if (man.version !== targetVersion) {
      errors.push(`Versão divergente no manifest.json (${man.version} !== ${targetVersion})`);
    }
    if (!allowDevExt) {
      if (fs.existsSync(path.join(raiz, 'extensao', 'bg.js'))) {
        errors.push('extensao/bg.js presente em build de produção');
      }
      if (man.background || (Array.isArray(man.permissions) && man.permissions.length)) {
        errors.push('manifest.json de produção não deve ter background nem permissions');
      }
      for (const sz of ['16', '48', '128']) {
        const iconRel = man.icons?.[sz];
        if (!iconRel || !fs.existsSync(path.join(raiz, 'extensao', iconRel))) {
          errors.push(`Ícone ${sz} ausente no manifest.json ou em disco (${iconRel || 'indefinido'})`);
        }
      }
    }
  } catch (e) {
    errors.push(`manifest.json inválido: ${e.message}`);
  }
}

const extHostPath = path.join(raiz, 'extensao', 'host.js');
if (fs.existsSync(extHostPath)) {
  const hostSrc = fs.readFileSync(extHostPath, 'utf8');
  if (!hostSrc.includes(targetVersion)) {
    errors.push(`extensao/host.js não expõe a versão ${targetVersion}`);
  }
}
if (!skinBundle.includes(`'${targetVersion}'`) && !skinBundle.includes(`"${targetVersion}"`)) {
  errors.push(`skin/skin.js não referencia a versão ${targetVersion}`);
}
const preloadSrc = fs.readFileSync(path.join(raiz, 'preload.js'), 'utf8');
if (!preloadSrc.includes(targetVersion) && !fs.readFileSync(path.join(raiz, 'main.js'), 'utf8').includes('pkg.version')) {
  errors.push(`preload.js/main.js não propagam a versão ${targetVersion}`);
}
ok.push(`Versão unificada ${targetVersion}: verificada`);

// 6. Garantir ausência da dependência morta @fontsource/antonio
if (pkg.dependencies?.['@fontsource/antonio']) {
  errors.push('@fontsource/antonio ainda presente em package.json');
}

for (const line of ok) console.log('[OK]', line);
if (errors.length) {
  for (const err of errors) console.error('[ERRO]', err);
  process.exit(1);
}
console.log('Verificação concluída com 0 erros.');
