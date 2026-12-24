# Changelog — Vitral PC

Todas as mudanças notáveis da versão de PC do Vitral (App Desktop Windows em Electron + Extensão MV3 para Chrome/Edge/Brave) são documentadas aqui.

## [2.2.1] - 2026-12-24

### Salto Extremo de Performance (144 FPS cravados no PC)
- **Fim do gargalo de recálculo CSS em `#vt-root`**: removidas todas as 11 escritas por frame de variáveis CSS em `#vt-root` (`--beat`, `--cam-*`, `--cinema-bars`, `--grain-op`, `--sub/high/drop`) que forçavam o Blink a recalcular estilos em 150+ nós DOM a cada frame. Transforms e opacidades agora vão direto nos nós folha isolados (`.vt-bg`, `.vt-stage`, `.vt-cinema-bar`, `.vt-film-grain`, `.vt-glow`, `.vt-lyrics`).
- **Fim dos repaints de `box-shadow` e `filter: drop-shadow` por frame**: substituídos os raios dinâmicos em `.vt-card` e `.vt-time-txt` por sombras cacheadas na GPU (a aura reativa ao grave já é renderizada nativamente no shader WebGL).
- **Shader WebGL até ~20× mais leve na GPU** (`skin/src/visual-stage.mjs`): eliminada a tripla execução de `sampleWorld()` por pixel no split cromático RGB (substituída por dispersão prismática analítica em 1 passada), `worldHype` reduzido de 60 para 9 avaliações de ruído por pixel (`fbm2`/`fbm3` + normal em 2 taps), framebuffer interno inteligente com teto de `640px` + upscaling bilinear de hardware e cadência travada a 60 fps no shader (liberando a UI para rodar a 120–144 fps nativos).
- **Composição de fundo e vidro acelerados por hardware**: sem videoclipe, `.vt-stage-bg` usa composição direta (`mix-blend-mode: normal`) e oculta os 2 blurs gigantes redundantes de `.vt-artbg`; durante reprodução ao vivo (shader ou vídeo), os painéis periféricos (`.vt-dock`, `.vt-queue`, `.vt-time-glass`, `.vt-cfg`, etc.) usam `backdrop-filter` GPU puro em passagem única (mantendo a refração SVG `feDisplacementMap` no cartão central `.vt-card`). Benchmark 1080p no Electron saltou de **~25–39 FPS (`39 ms`)** para **143,9 FPS cravados (`6,95 ms`, P95 `7,0 ms`)**.

## [2.2.0] - 2026-12-24

### Sistema de Micro-Animações & Motion Pixel-Perfect (PC)
- **Cápsula Edit FX ↔ Vibe na barra inferior**: ao desligar o Modo Edit, o badge de Vibe (`HYPE`, `NEON`, `AUTO`, etc.) desliza suavemente para dentro do botão spark recolhendo a largura sem saltos (`grid-template-columns: 0fr → 1fr` com curva assimétrica de mola e desfoque óptico); ao ligar, emerge lateralmente de dentro do botão com giro luminoso do ícone e cápsula unificada Liquid Glass. A troca de Vibe anima o texto verticalmente com micro-pulso da cápsula.
- **Micro-interações táteis na barra inferior**: física de mola unificada (`--ease-spring` / `--ease-fluid`), ponto indicador `.vt-btn::after` com escala suave, pop de ícone ao alternar Play/Pause/Mudo/Repetir, impulso direcional em Anterior/Próxima, celebração elástica no coração ao curtir, rotação 90° no botão de Configurações, crossfade suave de capa/título em `.vt-now`, controle de volume elástico e barra de progresso/tooltip com resposta de mola.
- **Coreografia de painéis e modos**:
  - **Auto-ocultar & Modo Limpo**: barra desliza para baixo, fila recolhe em perspectiva 3D, pílula `Letra` e topo saem com movimento coordenado em vez de apenas apagar opacidade.
  - **Configurações**: entrada fluida em cascata das seções (`.vt-cs`), switches estilo Liquid Glass com *squash-and-stretch* ao pressionar, chips com elevação tátil e sliders com halo no foco/arraste.
  - **Busca, Biblioteca, Créditos 3D, Toast e Atalhos**: abertura coreografada de busca + painel, animação de navegação entre páginas da biblioteca, entrada em cascata das linhas de crédito ao virar o cartão 3D, entrada escalonada dos botões de janela no canto superior, barra original com slide-down e re-pulso no Toast HUD para comandos consecutivos.
  - Cobertura integral de `prefers-reduced-motion: reduce`.

## [2.1.2] - 2026-12-23

### Correção Crítica do Cartão 3D, WebGL & Contraste
- **Corrigido desaparecimento do cartão da capa durante reprodução**: o pulso na batida foi movido de `.vt-card` (`transform: scale(...)`) para `.vt-stage` (`scale`), o `transform-style: preserve-3d` redundante em `.vt-card` foi removido e o brilho reativo restrito a `.vt-card:not(.vt-credits)`, eliminando o conflito de especificidade com `.vt-credits` (`rotateY(180deg)`) e o bug de culling do Chromium (`preserve-3d` + `backface-visibility: hidden` + SVG `backdrop-filter`).
- **Inicialização WebGL 100% limpa**: corrigido `ReferenceError` de ordem de declaração (`glW`) em `initWebGL()` no boot de `visual-stage.mjs`.
- **Contraste aprimorado em capas brancas/claras**: reduzido o brilho da capa desfocada atrás do shader WebGL (`mix-blend-mode: screen`), mantendo profundidade obsidiana/cromo nítida mesmo em capas totalmente brancas.

## [2.1.1] - 2026-12-23

### Estabilidade, Velocidade & Polimento de Design
- **Recuperação automática de contexto WebGL** (`webglcontextlost` / `webglcontextrestored`) com liberação de shaders intermediários (`deleteShader`) após o link, evitando perda definitiva do palco GPU após suspensão do Windows ou troca de monitor/HDR.
- **Zero gasto de GPU em pausa e teto inteligente em 4K**: o shader pausa o loop de desenho após assentar efeitos quando a música está pausada, evita reescritas de `opacity` por frame e aplica teto de 1120 px internos com upscaling bilinear de hardware (60fps liso até em monitores 4K ultrawide).
- **Redução de CPU na main thread**: `ambiSample` otimizado (~40% menos leituras de canvas por segundo), `renderQueue` pausado quando em Modo Limpo ou com Configurações abertas, guardas de estado `AudioContext !== 'closed'` e reset do tilt 3D ao virar o cartão de créditos.
- **Correções de design e responsividade**:
  - Notificações **Toast** reposicionadas acima da barra inferior (estilo HUD), sem nunca sobrepor a data/relógio no topo.
  - Contraste reforçado atrás da tipografia cinética (`.vt-lyr-text`) sobre flares/auroras claras.
  - Barra de rolagem sutil no painel de Configurações (`.vt-cfg-scroll`), duplo-clique na faixa superior para maximizar/restaurar janela e ajuste responsivo da barra inferior/cartão em janelas compactas (`900×560` a `1080px`).
  - Fallback de versão atualizado no `preload.js` e tecla `Enter` para reconectar em `offline.html`.

## [2.1.0] - 2026-12-23

### Motor GPU WebGL GLSL 60fps & Letra Limpa
- **Removida a prévia pequena da próxima linha** embaixo da letra principal — o palco tipográfico agora fica 100% limpo e focado no verso cinético atual.
- **Novo Motor de Shaders WebGL GLSL em tempo real (`skin/src/visual-stage.mjs`)**: substitui as formas 2D planas do fundo por **5 mundos procedurais acelerados em GPU** a 60fps:
  - **Hype / Trap**: cromo líquido fundido (*domain-warped FBM* com normal shading especular metálico), veios de cáustica que acendem no grave e brasas com bloom gaussiano.
  - **Club / Neon**: ondas de interferência prismática + feixes volumétricos suaves de arena.
  - **Cinema / Noir**: fumaça volumétrica 35mm, light leaks anamórficos e bokeh orgânico profundo.
  - **Phonk / Drift**: túnel 3D infinito contínuo em 360° acelerando no BPM e no grave + scanlines sutis.
  - **Sonho / Chill**: fitas de aurora líquida e poeira estelar.
- **Pós-FX ópticos na GPU**: ondas de choque com distorção física real no fluido, split cromático RGB, lens flares horizontais suaves, pulso semântico de cor por palavra (`fogo`, `gelo`, `ouro`, `trovão`), tone-mapping HDR cinematográfico e transparência automática quando há videoclipe rodando.

## [2.0.1] - 2026-12-23

### Correções & Evolução Visual
- **Correção definitiva de sobreposição na letra**: a prévia da próxima linha (`.vt-lyr-next`) agora flui em pilha vertical abaixo do verso atual (e dos objetos 3D), com respiro garantido (26 px+), borda de destaque lateral e corte elegante sem colidir com letras de múltiplas linhas ou serifas itálicas.
- **Controles 2.0 movidos para a barra inferior**: removidas as pílulas extras debaixo do álbum (mantendo apenas o botão limpo **Letra** sob a capa); o botão **Edit FX** e o seletor compacto de **Vibe** (`HYPE` / `NEON` / `CINEMA` / `DRIFT` / `CHILL` com LED vivo) agora vivem integrados na barra inferior.
- **Refino visual do Palco Cena Viva**: substituídos os raios circulares atrás da capa por **ecos cristalinos na silhueta exata do cartão**, **campo 3D Hyperspace Warp** em profundidade Z, **god-rays volumétricos de show**, **onda líquida dual-layer** no horizonte inferior e **resgate editorial obsidiana/platina** para capas monocromáticas (sem colorir artificialmente capas preto e branco).

## [2.0.0] - 2026-12-23

### Cena Viva & Edit Engine 2.0 (Maior atualização visual do Vitral)
- **Vibe Engine DSP em tempo real (`skin/src/vibe-engine.mjs`)**: análise espectral de 5 bandas (`sub`, `bass`, `mid`, `high`, `air`), fluxo espectral, detecção real de **Kick**, **Snare/Clap** e **Drop explosivo** (build-up → clímax), estimativa dinâmica de **BPM** e classificação automática de **Vibe da Cena** (`Auto`, `Hype / Trap`, `Club / Neon`, `Cinema / Noir`, `Phonk / Drift`, `Sonho / Chill`), com modo sintético orgânico para Spotify Web.
- **Palco Visual 60fps (`skin/src/visual-stage.mjs`)**: compositor Canvas2D em duas camadas (backdrop atmosférico + foreground Edit/Clipe) com:
  - Spotlights volumétricos vivos e paleta dual-color (`--ac` + `--ac2`) com **resgate cinematográfico de capas monocromáticas** (capas brancas/P&B ganham contraste editorial + brilho da vibe).
  - Assinatura visual própria por Vibe: feixes/lasers volumétricos de palco (`Club / Neon` e drops `Hype`), túnel geométrico em perspectiva (`Phonk / Drift`), fitas de aurora líquida (`Sonho / Chill`), bokeh anamórfico (`Cinema / Noir`) e partículas físicas (brasas, faíscas, cristais de gelo, speed-lines e raios elétricos).
  - **Halo Radial de Áudio** elíptico de 68 raios abraçando simetricamente o cartão da capa no ritmo do espectro.
  - **Ondas de choque (Shockwaves)** estilo After Effects Saber com aura + núcleo especular e **Anamorphic Horizontal Lens Flares**.
- **Câmera Edit Real & Pós-FX de Clipe**: punch-zoom na batida, micro-roll/micro-shake nos drops, **split cromático RGB** em tempo real nos snares e palavras de impacto, **granulação orgânica de filme** (pré-renderizada em textura 128×128 sem custo de CPU) e **barras anamórficas 2.39:1** reativas.
- **Tipografia Cinética 2.0 & Gatilhos de Palco**:
  - Detecção automática de **Hero Punch** em linhas curtas explosivas (1–2 palavras, como `"CLAP"`, `"DROP"`, `"FE!N"`): impacto ampliado + eco cinético + shockwave + lens flare.
  - Prévia suave da próxima linha (`nextLinePreview`) abaixo do verso atual.
  - 3 novos estilos de letra: **Clipe**, **Cromo 3D** (metálico com reflexo animado) e **Glitch / VHS** (totalizando 12 estilos).
  - Gatilhos semânticos EN/PT-BR no palco (`STAGE_WORD_FX`) para impacto, fogo, gelo/diamante, dinheiro/ouro, velocidade/drift, elétrico e sonho.
- **Novos Temas, Luzes de Borda & Controles Rápidos**:
  - 2 novos temas de vidro: **Prisma** (iridescente dual-accent) e **Cinema** (obsidiana de estúdio).
  - 2 novos efeitos de luz na borda: **Palco (2.0)** (dual-color multi-banda, novo padrão) e **Laser duplo**.
  - Pílulas rápidas sob a capa (**Letra**, **Edit FX**, **Vibe ao vivo com LED**) e botão **Edit FX** + mini barras equalizadoras vivas na barra inferior.
  - Novos atalhos de teclado: `E` (Cena Viva & Edit FX), `V` (trocar Vibe) e `B` (Câmera Edit), documentados no modal `?`.
  - Migração automática v1.x → v2.0 ativando Cena Viva & luz Palco na primeira abertura, com suíte expandida para 29 testes automatizados.

## [1.2.1] - 2026-12-10

### Controle pelo Nexus
- `Vitral.exe --tocar=<consulta>` (codificada com encodeURIComponent) busca no YouTube Music e toca o primeiro resultado; consulta vazia retoma a faixa ou toca algo da página inicial. Com o Vitral já aberto, o pedido chega pela segunda instância sem roubar o foco. O resultado fica em `%APPDATA%\Vitral\vitral-tocar.json` para o Nexus confirmar o que tocou (`lib/tocar.js`).
- O instalador não cria mais atalho na área de trabalho (só no menu Iniciar).

## [1.2.0] - 2026-11-22

### Segurança & Estabilidade (Electron Windows)
- Validação estrita de origem e frame (`event.sender` + `senderFrame.url`) em todos os canais `ipcMain`, separando ações da janela (YTM + tela offline) de ações exclusivas do player (`vitral:login`, `vitral:playback-state`).
- Hardening de `loginWin` e navegação principal com allowlist explícita por `new URL(url).hostname` (`accounts.google.com`, `accounts.youtube.com`, `myaccount.google.com` + fluxos 2FA/Passkey), abrindo links externos `http`/`https` no navegador padrão.
- Bloqueio explícito de permissões web desnecessárias (câmera, microfone, geolocalização, notificações web, USB, MIDI) via `setPermissionRequestHandler` e `setPermissionCheckHandler`.
- Tela Liquid Glass de erro/offline e recuperação de renderer (`offline.html`) ao capturar `did-fail-load` e `render-process-gone`, evitando janela escura sem saída.

### Integração Nativa Windows & Empacotamento
- Identidade de aplicativo Windows (`com.vitral.player` via `AppUserModelId`), ícone multi-resolução oficial (`build/icon.ico` + `build/icon.png` + `extensao/icons/icon-{16,48,128}.png`), `ready-to-show` sem flash preto inicial e salvamento de geometria com debounce.
- Bandeja do sistema (System Tray) com Mostrar/Ocultar, Tocar/Pausar, Próxima, Anterior e Sair, além de Windows Thumbar Buttons na prévia da barra de tarefas.
- Empacotamento Windows (`electron-builder`) gerando instalador NSIS e executável portátil `x64`, excluindo arquivos de desenvolvimento e módulos externos ao desktop.
- Extensão MV3 de produção limpa em `dev/montar-extensao.mjs` (sem `bg.js`, `alarms` nem `storage`), mantendo modo `--dev` separado para desenvolvimento local, e geração de `.zip` com caminhos POSIX em `dist/`.

### Motor de Letras, Áudio, Spotify & UX
- Melhorias em `cleanMeta` (remoção de `- Topic`, `VEVO`, `•`, `| ...`, `(Ao Vivo)`, `(Remastered)`, `(Deluxe)`, `(Visualizer)`, `(Slowed)`, `(Explicit)`, `feat./ft./part.`), suporte a LRC com múltiplos timestamps e tags `<mm:ss.xx>`, fallback para letras simples distribuídas na duração, cache LRU de 32 faixas, retry automático quando a duração carrega após a troca de faixa e timeout/abort em `measuredLyrics`.
- Controles visuais de ajuste fino da sincronia da letra (`-0,5s`, `-0,25s`, `0s`, `+0,25s`, `+0,5s`), exibição da fonte atual e botão **Recarregar letra** nas Configurações.
- Equalizador de 10 bandas protegido por `WeakMap` na troca do `<video>` e desabilitado com aviso claro no Spotify Web.
- Atalho `C` / toggle para **Modo limpo**, despertar do `autoHide` por teclado e clique, estado visual do botão Embaralhar (`bShuf`), redução de navegação automática para `/queue` no Spotify durante interação recente, e guia rápido de atalhos (`?`).

### Performance, Acessibilidade & Arquitetura
- Reutilização de canvases persistentes em `clockLens()`, cache de seletores DOM quentes em `tick()`, pausa de `.vt-artbg` e `.vt-ring` quando pausado e consolidação de `prefers-reduced-motion: reduce`.
- Restauração de anéis `:focus-visible`, atributos ARIA completos (`switch`, `slider`, `dialog`, `status`, `aria-pressed`, `aria-label`), navegação por teclado na fila/busca/seekbar e ajustes responsivos de `900×560` até ultrawide (`2560×1080`).
- Modularização do código da pele em `skin/src/*` compilada via `esbuild` (`dev/build-skin.mjs`) para IIFE compatível com Trusted Types e MV3 `world: "MAIN"`.
- Suíte de testes automatizados (`node --test tests/*.test.mjs`) e utilitário de verificação `dev/verificar.mjs`.

## [1.1.0] - 2026-11-18
- Otimizações iniciais de CPU/GPU/memória (`lensMap`, `rAF` em repouso, deduplicação de `tickClock`), cartão 3D com flip para créditos e suporte ao Spotify Web na extensão MV3.

## [1.0.0]
- Lançamento inicial do Vitral para PC (Electron wrapper sobre YouTube Music + pele Liquid Glass + Modo Edit 3D + equalizador de 10 bandas + extensão MV3).
