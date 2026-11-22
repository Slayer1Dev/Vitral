const marca = async () => {
  let t = '';
  for (const f of ['skin.js', 'skin.css', 'host.js']) t += await (await fetch(chrome.runtime.getURL(f), { cache: 'no-store' })).text();
  let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return t.length + ':' + (h >>> 0);
};
const conferir = async () => {
  try {
    const agora = await marca(); const { vitralMarca } = await chrome.storage.local.get('vitralMarca');
    if (!vitralMarca) return chrome.storage.local.set({ vitralMarca: agora });
    if (vitralMarca !== agora) { await chrome.storage.local.set({ vitralMarca: agora }); chrome.runtime.reload(); }
  } catch {}
};
const ligar = () => chrome.alarms.create('vitral', { periodInMinutes: 0.5 });
chrome.runtime.onInstalled.addListener(async () => { ligar(); try { await chrome.storage.local.set({ vitralMarca: await marca() }); } catch {} });
chrome.runtime.onStartup.addListener(() => { ligar(); conferir(); });
chrome.alarms.onAlarm.addListener(conferir);
