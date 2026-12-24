import { APP_VERSION } from './version.mjs';
import { CFG_DEF, THEMES, EQ_F, EQ_PRE, hexRgb } from './config.mjs';
import { deriveSecondaryAccent } from './glass-core.mjs';
import { VIBES, VIBE_LIST } from './vibe-engine.mjs';

export function createSettingsPanel({
  V, S, cfg, SP, host, ui, glass, clock, audio, lyrics, edit, visualStage, SOURCES, saveCfg, setLyr,
}) {
  const { el, btn, root, bFull, fxGroup, bEdit, vibePill, lyrics: lyrEl, toast, pulseAnim, setClean, cleanSyncers, setHelpOpen } = ui;

  let lastAcStr = '', lastAclStr = '', lastAc2Str = '', lastMono = null;
  function applyAccent() {
    let col = V.ambiOn && V.vidAc ? { ac: V.vidAc.ac.map(Math.round), acl: V.vidAc.acl.map(Math.round) } : V.autoAc;
    if (cfg.colorMode === 'fixa') {
      const ac = hexRgb(cfg.color);
      col = { ac, acl: ac.map((v) => Math.round(v + (255 - v) * 0.45)) };
    }
    if (!col) col = { ac: [225, 225, 235], acl: [245, 245, 250] };
    const activeVibe = audio.vibeEngine.state.activeVibe || (cfg.vibe !== 'auto' ? cfg.vibe : 'hype');
    const sec = deriveSecondaryAccent(col, activeVibe);
    const acStr = col.ac.join(',');
    const aclStr = col.acl.join(',');
    const ac2Str = sec.ac2.join(',');
    if (acStr !== lastAcStr) { lastAcStr = acStr; root.style.setProperty('--ac', acStr); }
    if (aclStr !== lastAclStr) { lastAclStr = aclStr; root.style.setProperty('--acl', aclStr); }
    if (ac2Str !== lastAc2Str) { lastAc2Str = ac2Str; root.style.setProperty('--ac2', ac2Str); }
    if (sec.monochrome !== lastMono) {
      lastMono = sec.monochrome;
      root.classList.toggle('vt-mono', sec.monochrome);
    }
    audio.setLastAcStr(acStr, ac2Str);
    visualStage?.setPalette(acStr, ac2Str, sec.monochrome);
  }
  audio.setAccentApplier(applyAccent);

  let vibeHintEl = null;
  let lastVibeBadge = '';
  let lastEditOn = null;
  function syncVibeReadout(vs) {
    const cur = vs || audio.vibeEngine.state;
    const activeMeta = VIBES[cur.activeVibe] || VIBES.hype;
    const pillSpan = vibePill?.querySelector?.('span');
    if (pillSpan && activeMeta.badge !== lastVibeBadge) {
      const hadPrev = !!lastVibeBadge;
      lastVibeBadge = activeMeta.badge;
      pillSpan.textContent = activeMeta.badge;
      if (hadPrev && cfg.editMode) {
        pulseAnim?.(pillSpan, 'vt-vibe-swap');
        pulseAnim?.(vibePill, 'vt-vibe-bump');
      }
    }
    if (vibePill) {
      const on = !!cfg.editMode;
      vibePill.classList.toggle('on', on);
      vibePill.tabIndex = on ? 0 : -1;
      vibePill.setAttribute('aria-hidden', String(!on));
      vibePill.title = cfg.vibe === 'auto'
        ? `Vibe: Auto (${activeMeta.label} · ~${cur.bpm} BPM) — clique ou aperte V`
        : `Vibe: ${activeMeta.label} (~${cur.bpm} BPM) — clique ou aperte V`;
    }
    if (vibeHintEl) {
      vibeHintEl.textContent = cfg.vibe === 'auto'
        ? `Detectado ao vivo: ${activeMeta.label} · ~${cur.bpm} BPM`
        : `Vibe travada em ${activeMeta.label} · ~${cur.bpm} BPM`;
    }
    applyAccent();
  }

  function syncQuickControls() {
    const on = !!cfg.editMode;
    if (lastEditOn !== null && on !== lastEditOn) {
      pulseAnim?.(bEdit, on ? 'vt-spark-on' : 'vt-spark-off');
    }
    lastEditOn = on;
    fxGroup?.classList?.toggle('open', on);
    bEdit?.classList?.toggle('on', on);
    bEdit?.setAttribute?.('aria-pressed', String(on));
    if (vibePill) {
      vibePill.classList.toggle('on', on);
      vibePill.tabIndex = on ? 0 : -1;
      vibePill.setAttribute('aria-hidden', String(!on));
    }
  }

  function applyCfg() {
    root.dataset.tema = cfg.theme;
    Object.assign(glass.GT, THEMES[cfg.theme] || THEMES.claro);
    glass.glassList.forEach((f) => f());
    root.dataset.luz = cfg.glow ? cfg.glowFx : 'off';
    root.style.setProperty('--glow-k', cfg.glowAmount);
    root.style.setProperty('--lyr-k', cfg.lyricSize);
    root.style.setProperty('--bg-dim', cfg.bgDim);
    root.style.setProperty('--bg-blur', cfg.bgBlur + 'px');
    root.style.setProperty('--fx-k', cfg.fxIntensity ?? 1);
    root.classList.toggle('vt-bgblur', cfg.bgBlur > 0);
    root.classList.toggle('vt-noclock', !cfg.clock);
    root.classList.toggle('vt-cam-on', !!(cfg.editMode && cfg.cameraFx));
    root.classList.toggle('vt-cinema-on', !!(cfg.editMode && cfg.cinemaFx));
    if (cfg.clock) clock.tickClock(true);
    if (lyrEl.dataset.estilo !== cfg.lyricStyle) {
      lyrEl.dataset.estilo = cfg.lyricStyle;
      lyrics.L.idx = -2;
      if (!S.playing) lyrics.syncLyrics();
    }
    edit.setEditMode(!!cfg.editMode);
    if (!cfg.editMode || !cfg.stageFx) visualStage?.clear();
    root.classList.toggle('vt-autohide', !!cfg.autoHide);
    syncQuickControls();
    syncVibeReadout();
    audio.applyEq();
    audio.setGlowBeatFallback();
    audio.wakePulse();
  }

  const cfgSheet = glass.glass(el('div', 'vt-cfg vt-smoke'), { blur: 20, scale: 70, bezel: 26, bright: 0.98 });
  cfgSheet.setAttribute('role', 'dialog');
  cfgSheet.setAttribute('aria-label', 'Configurações');
  const cfgScroll = el('div', 'vt-cfg-scroll');
  cfgSheet.append(cfgScroll);
  root.append(cfgSheet);

  const bCfg = btn('vt-bcfg', 'cfg', 'Configurações');
  bCfg.setAttribute('aria-pressed', 'false');
  bFull.before(bCfg);
  bCfg.onclick = () => {
    const open = root.classList.toggle('vt-cfg-open');
    bCfg.classList.toggle('on', open);
    bCfg.setAttribute('aria-pressed', String(open));
  };

  const changed = (after) => { saveCfg(); applyCfg(); after?.(); };
  let secIdx = 0;
  const section = (title) => {
    const s = el('div', 'vt-cs');
    s.style.setProperty('--si', String(secIdx++));
    s.append(el('h4', '', title));
    cfgScroll.append(s);
    return s;
  };
  const line = (parent, label, control, hint, col) => {
    const r = el('div', 'vt-cr' + (col ? ' col' : ''));
    const l = el('div', 'vt-cl');
    l.append(el('b', '', label));
    if (hint) l.append(el('span', '', hint));
    r.append(l, control);
    parent.append(r);
    if (control?.matches?.('button, .vt-tg') && !control.getAttribute('aria-label')) control.setAttribute('aria-label', label);
    const rng = control?.querySelector?.('input[type="range"]');
    if (rng && !rng.getAttribute('aria-label')) rng.setAttribute('aria-label', label);
    return r;
  };
  const syncers = [];
  const toggle = (key, after) => {
    const b = el('button', 'vt-tg');
    b.setAttribute('role', 'switch');
    const sync = () => { const on = !!cfg[key]; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); };
    b.onclick = () => { cfg[key] = !cfg[key]; sync(); changed(after); };
    sync();
    syncers.push(sync);
    return b;
  };
  const slider = (key, min, max, step, fmtVal) => {
    const w = el('div', 'vt-sl');
    const i = el('input');
    i.type = 'range'; i.min = min; i.max = max; i.step = step;
    const o = el('em');
    const sync = () => { i.value = cfg[key]; o.textContent = fmtVal(cfg[key]); };
    i.oninput = () => { cfg[key] = +i.value; o.textContent = fmtVal(cfg[key]); changed(); };
    sync();
    syncers.push(sync);
    w.append(i, o);
    return w;
  };
  const chips = (key, opts, after) => {
    const w = el('div', 'vt-chips');
    const sync = () => [...w.children].forEach((c) => {
      const on = c.dataset.v === String(cfg[key]);
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
    });
    for (const [v, label] of opts) {
      const c = el('button', 'vt-chip', label);
      c.dataset.v = v;
      c.onclick = () => { cfg[key] = v; sync(); changed(after); };
      w.append(c);
    }
    sync();
    syncers.push(sync);
    return w;
  };
  const pct = (v) => Math.round(v * 100) + '%';

  const head = el('div', 'vt-cfg-head');
  head.append(el('b', '', 'Configurações'));
  const bX = btn('', 'back', 'Fechar (Esc)');
  bX.onclick = () => bCfg.click();
  head.prepend(bX);
  cfgScroll.append(head);

  let s = section('Cena Viva & Edit 2.0');
  line(s, 'Modo Edit & Cena Viva (E)', toggle('editMode'), 'Motor visual completo: palco 60fps, câmera Edit, drops, flares e efeitos na letra');
  const vibeRow = line(s, 'Vibe da Cena (V)', chips('vibe', [
    ['auto', 'Auto'],
    ['hype', 'Hype / Trap'],
    ['neon', 'Club / Neon'],
    ['cinema', 'Cinema'],
    ['drift', 'Phonk / Drift'],
    ['chill', 'Sonho / Chill'],
  ], () => {
    if (cfg.vibe !== 'auto') audio.vibeEngine.state.activeVibe = cfg.vibe;
    visualStage?.triggerEvent('impact', 0.8);
    syncVibeReadout();
  }), 'Detecta automaticamente a energia, BPM e clima da música', true);
  vibeHintEl = vibeRow.querySelector('.vt-cl span');
  line(s, 'Intensidade dos efeitos', slider('fxIntensity', 0.25, 1.8, 0.05, pct), 'Controla a força do palco, câmera, partículas e flares');
  line(s, 'Palco Visual GPU (Shader)', toggle('stageFx'), 'Fluido líquido 60fps em WebGL, ondas de choque ópticas, túnel 3D, aurora e flares');
  line(s, 'Câmera Edit (B)', toggle('cameraFx'), 'Punch-zoom na batida, micro-shake, split cromático RGB e flash nos drops');
  line(s, 'Cinema & Granulação', toggle('cinemaFx'), 'Granulação orgânica de filme e barras anamórficas reativas');
  line(s, 'Objetos 3D & Logos', toggle('editObjects'), 'Logos cromadas 3D e ícones saltando embaixo da letra');
  line(s, 'Esconder controles sozinho', toggle('autoHide'), 'Sem mexer o mouse, somem a fila e a barra: ficam só o clipe, o relógio e os efeitos');
  const tgClean = el('button', 'vt-tg');
  tgClean.setAttribute('role', 'switch');
  const syncClean = () => { tgClean.classList.toggle('on', S.clean); tgClean.setAttribute('aria-checked', String(S.clean)); };
  tgClean.onclick = () => setClean(!S.clean);
  syncClean();
  cleanSyncers.push(syncClean);
  line(s, 'Modo limpo (C)', tgClean, 'Oculta barra, fila e botões até você sair com C ou Esc');

  s = section('Tema');
  line(s, 'Vidro', chips('theme', [
    ['claro', 'Claro'], ['cristal', 'Cristal'], ['fume', 'Fumê'], ['noite', 'Noite'],
    ['aurora', 'Aurora'], ['prisma', 'Prisma'], ['cinema', 'Cinema'],
  ]), null, true);
  line(s, 'Relógio', toggle('clock'));

  s = section('Cor');
  line(s, 'Cor de destaque', chips('colorMode', [['auto', 'Automática (capa ou vídeo)'], ['fixa', 'Fixa']]), 'Com vídeo, a luz copia as cores da cena (ambilight); sem vídeo, usa a capa + cor secundária', true);
  const sw = el('div', 'vt-sw');
  const pick = el('input');
  pick.type = 'color'; pick.value = cfg.color; pick.title = 'Escolher outra cor'; pick.setAttribute('aria-label', 'Escolher cor personalizada');
  const setColor = (hex) => { cfg.color = hex; cfg.colorMode = 'fixa'; pick.value = hex; syncers.forEach((f) => f()); changed(); };
  for (const hex of ['#ff4fa3', '#ff5a3c', '#ffb02e', '#b8ff3c', '#2bffb0', '#35c8ff', '#7a6bff', '#d65bff', '#ffffff']) {
    const b = el('button');
    b.style.background = hex; b.title = hex; b.setAttribute('aria-label', 'Cor ' + hex);
    b.onclick = () => setColor(hex);
    sw.append(b);
  }
  pick.oninput = () => setColor(pick.value);
  sw.append(pick);
  line(s, 'Cor fixa', sw, null, true);

  s = section('Luz da borda');
  line(s, 'Luz em volta da tela', toggle('glow'));
  line(s, 'Efeito', chips('glowFx', [
    ['palco', 'Palco (2.0)'], ['pulso', 'Pulso na batida'], ['laser', 'Laser duplo'],
    ['respirar', 'Respirar'], ['fixa', 'Fixa'], ['orbita', 'Órbita'], ['arco', 'Arco-íris'], ['espectro', 'Espectro'],
  ]), null, true);
  line(s, 'Intensidade', slider('glowAmount', 0.2, 2.5, 0.05, pct));

  s = section('Fundo');
  line(s, 'Vídeo ao fundo', toggle('bgVideo'), 'Desligado: capa desfocada em movimento');
  line(s, 'Escurecer', slider('bgDim', 0, 0.85, 0.01, pct));
  line(s, 'Desfocar', slider('bgBlur', 0, 40, 1, (v) => v + ' px'));

  s = section('Letra');
  const tgLyr = el('button', 'vt-tg');
  tgLyr.setAttribute('role', 'switch');
  const syncLyr = () => { tgLyr.classList.toggle('on', S.lyrOn); tgLyr.setAttribute('aria-checked', String(S.lyrOn)); };
  tgLyr.onclick = () => setLyr(!S.lyrOn);
  syncLyr();
  lyrics.lyrSyncers.push(syncLyr);
  line(s, 'Mostrar a letra', tgLyr, 'Ajuste fino do tempo: controles abaixo ou teclas [ e ]');
  line(s, 'Estilo', chips('lyricStyle', [
    ['edit', 'Edit'], ['clipe', 'Clipe'], ['chrome', 'Cromo 3D'], ['glitch', 'Glitch'],
    ['impacto', 'Impacto'], ['cinema', 'Cinema'], ['cartaz', 'Cartaz'], ['editorial', 'Editorial'],
    ['neon', 'Neon'], ['karaoke', 'Karaokê'], ['limpo', 'Limpo'], ['maquina', 'Máquina'],
  ]), null, true);
  line(s, 'Tamanho', slider('lyricSize', 0.6, 1.6, 0.05, pct));
  const lyrReloadBtn = el('button', 'vt-chip', 'Recarregar letra');
  lyrReloadBtn.onclick = () => { if (S.id) lyrics.loadLyrics({ force: true }); };
  const lyrSourceRow = line(s, 'Fonte da letra', lyrReloadBtn, 'Nenhuma faixa tocando');
  const lyrSourceHint = lyrSourceRow.querySelector('.vt-cl span');
  const lyrTools = el('div', 'vt-lyr-tools');
  const lyrOffsetLbl = el('span', 'vt-lyr-offset-val', '0,00 s');
  for (const [delta, label, abs] of [[-0.5, '-0,5s', false], [-0.25, '-0,25s', false], [0, '0s', true], [0.25, '+0,25s', false], [0.5, '+0,5s', false]]) {
    const b = el('button', 'vt-chip', label);
    b.onclick = () => lyrics.adjustLyricOffset(delta, abs);
    lyrTools.append(b);
  }
  lyrTools.append(lyrOffsetLbl);
  line(s, 'Sincronia da letra', lyrTools, 'Atrasa (-) ou adianta (+) a letra para a faixa atual', true);
  const refreshLyrMeta = () => {
    const off = lyrics.L.offset || 0;
    lyrOffsetLbl.textContent = (off > 0 ? '+' : '') + off.toFixed(2).replace('.', ',') + ' s';
    lyrSourceHint.textContent = S.id ? (lyrics.L.source || (lyrics.L.lines ? 'Letra carregada' : 'Buscando ou sem letra')) : 'Nenhuma faixa tocando';
    lyrReloadBtn.disabled = !S.id;
  };
  lyrics.lyrMetaSyncers.push(refreshLyrMeta);
  refreshLyrMeta();

  s = section('Equalizador');
  const eqBox = el('div', 'vt-eq');
  const eqIn = [];
  const eqToggle = toggle('eqOn', () => { if (cfg.eqOn && audio.eqHook()) audio.applyEq(); eqSync(); });
  const eqPreChips = chips('eqPreset', [
    ['plano', 'Plano'], ['graves', 'Graves'], ['subgrave', 'Subgrave'], ['voz', 'Voz'], ['agudos', 'Agudos'],
    ['rock', 'Rock'], ['hiphop', 'Hip-hop'], ['eletronica', 'Eletrônica'], ['acustico', 'Acústico'], ['loudness', 'Loudness'],
  ], () => { cfg.eq = [...(EQ_PRE[cfg.eqPreset] || EQ_PRE.plano)]; saveCfg(); eqSync(); audio.applyEq(); });
  const eqSync = () => {
    eqIn.forEach((i, k) => { i.value = cfg.eq[k]; i.disabled = SP; });
    eqBox.classList.toggle('off', SP || !cfg.eqOn);
    if (SP) {
      eqToggle.setAttribute('disabled', '');
      eqToggle.setAttribute('aria-disabled', 'true');
      [...eqPreChips.children].forEach((c) => c.setAttribute('disabled', ''));
    }
  };
  line(s, 'Equalizador', eqToggle);
  line(s, 'Predefinição', eqPreChips, null, true);
  EQ_F.forEach((f, k) => {
    const lab = el('label');
    const i = el('input');
    i.type = 'range'; i.min = -12; i.max = 12; i.step = 0.5;
    const freqLbl = f < 1000 ? f + ' Hz' : f / 1000 + ' kHz';
    i.title = freqLbl;
    i.setAttribute('aria-label', 'Banda ' + freqLbl);
    i.oninput = () => { cfg.eq[k] = +i.value; cfg.eqPreset = 'manual'; syncers.forEach((fn) => fn()); saveCfg(); audio.applyEq(); };
    eqIn.push(i);
    lab.append(i, el('span', '', f < 1000 ? String(f) : f / 1000 + 'k'));
    eqBox.append(lab);
  });
  s.append(eqBox);
  if (SP) s.append(el('p', 'vt-cfg-note', 'No Spotify Web o áudio protegido não permite equalizador na página.'));
  eqSync();
  syncers.push(eqSync);

  s = section('Fonte de música');
  const srcChips = el('div', 'vt-chips');
  for (const [id, src] of Object.entries(SOURCES)) {
    const on = id === (SP ? 'spotify' : 'ytmusic');
    const ok = src.ready && (on || id !== 'spotify' || host.browser);
    const c = el('button', 'vt-chip' + (on ? ' on' : ''), ok ? src.name : src.name + ' · só na extensão');
    c.setAttribute('aria-pressed', String(on));
    if (!ok) c.setAttribute('disabled', '');
    c.onclick = () => { if (!on) location.href = 'https://' + src.host + '/'; };
    srcChips.append(c);
  }
  line(s, 'Tocando de', srcChips, null, true);

  const foot = el('div', 'vt-cfg-foot');
  const reset = el('button', 'vt-chip', 'Restaurar padrão');
  reset.onclick = () => {
    Object.assign(cfg, JSON.parse(JSON.stringify(CFG_DEF)));
    pick.value = cfg.color;
    syncers.forEach((f) => f());
    changed();
    toast('Configurações restauradas');
  };
  const helpBtn = el('button', 'vt-chip', 'Atalhos (?)');
  helpBtn.onclick = () => setHelpOpen(true);
  foot.append(reset, helpBtn, el('span', '', 'Vitral ' + (host.version || APP_VERSION)));
  cfgScroll.append(foot);

  const quickActions = {
    toggleEdit() {
      cfg.editMode = !cfg.editMode;
      syncers.forEach((f) => f());
      changed();
      if (cfg.editMode) visualStage?.triggerEvent('impact', 0.9);
      toast(cfg.editMode ? 'Cena Viva & Edit FX ligados' : 'Cena Viva & Edit FX desligados');
    },
    cycleVibe() {
      if (!cfg.editMode) cfg.editMode = true;
      const curIdx = VIBE_LIST.indexOf(cfg.vibe || 'auto');
      const next = VIBE_LIST[(curIdx + 1) % VIBE_LIST.length];
      cfg.vibe = next;
      if (next !== 'auto') audio.vibeEngine.state.activeVibe = next;
      syncers.forEach((f) => f());
      changed();
      visualStage?.triggerEvent('impact', 0.85);
      const label = VIBES[next]?.label || next;
      toast('Vibe da Cena: ' + label);
    },
    toggleCamera() {
      cfg.cameraFx = !cfg.cameraFx;
      syncers.forEach((f) => f());
      changed();
      toast(cfg.cameraFx ? 'Câmera Edit ligada' : 'Câmera Edit desligada');
    },
  };

  return { bCfg, applyAccent, applyCfg, syncVibeReadout, quickActions };
}
