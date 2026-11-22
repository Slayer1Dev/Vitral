// Ferramenta de desenvolvimento: fala com o Vitral aberto com --dev (porta 9333).
//   node dev/cdp.mjs eval "<js>"        avalia na página e imprime o resultado
//   node dev/cdp.mjs file <arquivo.js>  avalia o conteúdo do arquivo
//   node dev/cdp.mjs shot <saida.png>   captura a tela
//   node dev/cdp.mjs key <tecla>        (não usado)
import fs from 'node:fs';

const [, , cmd, arg] = process.argv;
setTimeout(() => { console.error('tempo esgotado'); process.exit(2); }, 60000).unref();
const porta = process.argv[4] || '9333'; // 4º argumento: porta (9334 = navegador de teste da extensão)
const list = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
const page = list.find((p) => p.type === 'page' && p.url.startsWith('https://music.youtube.com/') && !p.url.endsWith('sw.js'))
  || list.find((p) => p.type === 'page' && p.url.startsWith('https://open.spotify.com/')) || list.find((p) => p.type === 'page');
if (!page) { console.error('nenhuma página'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

if (cmd === 'eval' || cmd === 'file') {
  const expression = cmd === 'file' ? fs.readFileSync(arg, 'utf8') : arg;
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.result?.exceptionDetails) console.log('ERRO:', r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
  else console.log(typeof r.result?.result?.value === 'string' ? r.result.result.value : JSON.stringify(r.result?.result?.value, null, 1));
} else if (cmd === 'click') {
  // clique de verdade (confiável para a página) nas coordenadas "x,y"
  const [x, y] = arg.split(',').map(Number);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  console.log('clicado', x, y);
} else if (cmd === 'reload') {
  // recarrega aceitando o aviso "Sair do site?" que o navegador mostra enquanto toca
  await send('Page.enable');
  const prev = ws.onmessage;
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }); prev(m); };
  send('Page.handleJavaScriptDialog', { accept: true }); // se já houver um aviso aberto
  await Promise.race([send('Page.reload'), new Promise((r) => setTimeout(r, 4000))]);
  console.log('recarregado');
} else if (cmd === 'shot') {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  fs.writeFileSync(arg, Buffer.from(r.result.data, 'base64'));
  console.log('ok', arg, 'url:', page.url);
}
ws.close();
