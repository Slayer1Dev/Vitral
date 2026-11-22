// Escuta por alguns segundos os erros da página (porta no 1º argumento).
const porta = process.argv[2] || '9333';
const list = await (await fetch(`http://127.0.0.1:${porta}/json`)).json();
const page = list.find((p) => p.type === 'page' && (p.url.startsWith('https://music.youtube.com/') || p.url.startsWith('https://open.spotify.com/')) && !p.url.endsWith('sw.js'));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
const seen = new Set();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  let t = null;
  if (d.method === 'Runtime.exceptionThrown') t = 'EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') t = 'ERR ' + d.params.args.map((a) => a.description || a.value).join(' ');
  if (t && /vitral|vt-|skin\.js/i.test(t) && !seen.has(t.slice(0, 200))) { seen.add(t.slice(0, 200)); console.log(t.slice(0, 600)); }
};
ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));
setTimeout(() => { console.log('fim, erros distintos:', seen.size); ws.close(); process.exit(0); }, 4000);
