'use strict';
// Controle local do Vitral pela linha de comando, usado pelo Nexus (assistente de voz do Lucas):
//   Vitral.exe --tocar=<consulta codificada com encodeURIComponent>
// Consulta vazia = retomar a faixa carregada ou tocar algo da página inicial do YouTube Music.
// Se o Vitral já está aberto, o pedido chega pela segunda instância (additionalData/argv).

const PREFIXO = '--tocar=';
const ARQUIVO_RESULTADO = 'vitral-tocar.json';

function lerPedidoTocar(argv) {
  if (!Array.isArray(argv)) return null;
  const arg = argv.find((a) => typeof a === 'string' && a.startsWith(PREFIXO));
  if (arg === undefined) return null;
  let consulta = arg.slice(PREFIXO.length);
  try { consulta = decodeURIComponent(consulta); } catch { /* usa o texto como veio */ }
  return consulta.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}

// Roda DENTRO da página do YouTube Music (webContents.executeJavaScript). Autocontida: não depende da pele.
async function tocarNaPagina(consulta) {
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const achar = (n, pred, d = 0) => {
    if (!n || typeof n !== 'object' || d > 22) return null;
    if (pred(n)) return n;
    for (const k in n) { const r = achar(n[k], pred, d + 1); if (r) return r; }
    return null;
  };
  let app = null;
  for (let i = 0; i < 60; i++) {
    const a = document.querySelector('ytmusic-app');
    if (a && a.networkManager && typeof a.networkManager.fetch === 'function' && typeof a.handleNavigateAction === 'function') { app = a; break; }
    await esperar(500);
  }
  if (!app) return { ok: false, motivo: 'player_nao_carregou' };
  const player = () => {
    const p = document.querySelector('#movie_player');
    return p && typeof p.getVideoData === 'function' ? p : null;
  };
  const confirmar = async (videoId) => {
    for (let i = 0; i < 24; i++) {
      const p = player();
      const d = p && p.getVideoData();
      // getPlayerState() devolve -1 em algumas versões do YTM: vale o <video> andando.
      const v = document.querySelector('#movie_player video') || document.querySelector('video');
      const andando = v && !v.paused && v.currentTime > 0;
      if (d && d.video_id && (!videoId || d.video_id === videoId) && andando) {
        return { tocando: true, videoId: d.video_id, titulo: d.title || '', artista: d.author || '' };
      }
      await esperar(500);
    }
    const d = player() && player().getVideoData();
    return { tocando: false, videoId: d && d.video_id || '', titulo: d && d.title || '', artista: d && d.author || '' };
  };
  const ir = (endpoint) => app.handleNavigateAction({ navigateAction: { endpoint } });

  if (!consulta) {
    const p = player();
    if (p && p.getVideoData() && p.getVideoData().video_id) {
      p.playVideo();
      return { ok: true, modo: 'retomar', ...(await confirmar()) };
    }
    const r = await app.networkManager.fetch('/browse', { browseId: 'FEmusic_home' });
    const ep = achar(r, (n) => n.watchEndpoint && n.watchEndpoint.videoId)
      || achar(r, (n) => n.watchPlaylistEndpoint && n.watchPlaylistEndpoint.playlistId);
    if (!ep) return { ok: false, motivo: 'inicial_vazia' };
    ir(ep.watchEndpoint ? { watchEndpoint: ep.watchEndpoint } : { watchPlaylistEndpoint: ep.watchPlaylistEndpoint });
    return { ok: true, modo: 'inicial', ...(await confirmar(ep.watchEndpoint && ep.watchEndpoint.videoId)) };
  }

  const r = await app.networkManager.fetch('/search', { query: consulta });
  // O primeiro watchEndpoint da busca é o do "melhor resultado" (ou a primeira música).
  const ep = achar(r, (n) => n.watchEndpoint && n.watchEndpoint.videoId);
  if (!ep) return { ok: false, motivo: 'nada_encontrado' };
  ir({ watchEndpoint: { videoId: ep.watchEndpoint.videoId, ...(ep.watchEndpoint.playlistId ? { playlistId: ep.watchEndpoint.playlistId } : {}) } });
  return { ok: true, modo: 'busca', ...(await confirmar(ep.watchEndpoint.videoId)) };
}

module.exports = { PREFIXO, ARQUIVO_RESULTADO, lerPedidoTocar, tocarNaPagina };
