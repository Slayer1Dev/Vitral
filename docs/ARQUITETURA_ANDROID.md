# Arquitetura e Viabilidade — Vitral para Android

> **Documento técnico de engenharia** · Projeto Vitral (`D:\Apps\Vitral`)  
> **Objetivo:** Avaliar estratégias, riscos, stack e roadmap para transpor a experiência audiovisual *Liquid Glass*, letras sincronizadas, áudio reativo e *Modo Edit* 3D do Vitral para Android.

---

## 1. Mapa de Requisitos Técnicos do Vitral no Mobile

Para manter a identidade do Vitral no Android — e não reduzi-lo a um player genérico com fundo desfocado — a arquitetura precisa resolver **seis pilares técnicos**:

1. **Sessão, Catálogo e Streaming (YouTube Music):** Acesso à biblioteca autenticada do usuário, busca, fila ("A seguir"), créditos da faixa, áudio de alta qualidade (`Opus 160 kbps` / `AAC 256 kbps` para Premium) e, opcionalmente, videoclipes em background.
2. **Reprodução em Segundo Plano e Integração com o SO:** Áudio contínuo com tela bloqueada, `MediaSessionService` (notificação de mídia, controles na tela de bloqueio, Bluetooth, fones, Android Auto), foco de áudio (`AudioFocus`) e zero pausa involuntária.
3. **Motor Óptico *Liquid Glass* (60–120 fps):** Refração de borda por mapa de distância assinalada (equivalente ao `lensMap()` + `feDisplacementMap` do desktop), desfoque gaussiano atrás de componentes flutuantes (*backdrop blur*), aro especular e relógio com lente óptica — inclusive **refratando o vídeo em movimento**, sem drenar a bateria.
4. **Pipeline de Áudio Reativo e EQ de 10 Bandas:** Análise FFT de baixa latência para pulso de graves (`beat`), espectro de barras e energia vocal (`--signal`), mais equalizador paramétrico de 10 bandas (`32 Hz` a `16 kHz`) com pré-ganho anti-clipping.
5. **Sincronização de Letras e Motor Semântico (`EditNLP`):** Fontes em cascata (`MEDIDOS` / `WORD_SCORE` → legendas do vídeo → letras cronometradas YTM → `LRCLIB.net`), além do motor bilíngue `EditNLP`, catálogo 3D (`FLUENT`, 200+ assets) e logos metálicas 3D (`BRAND_SVGS` + SimpleIcons).
6. **Ergonomia Mobile (Portrait + Landscape):** A pele desktop assume tela `16:9` com 3 colunas simultâneas (fila à esquerda, capa central com hover 3D e letra à direita). No smartphone, a experiência precisa ser redesenhada para toque, giroscópio/acelerômetro (substituindo o tilt 3D do mouse) e navegação por gestos/bottom sheets.

---

## 2. Análise das Três Abordagens Arquiteturais

### Abordagem A — App Híbrido (Kotlin + `WebView` / `GeckoView` + Skin Injetada)

Um shell nativo em Kotlin hospeda `music.youtube.com` em um motor web embarcado, injeta `skin.js` + `skin.css` (adaptados com layout responsivo mobile) e expõe uma ponte `JavascriptInterface` (análogo ao `preload.js` do Electron) para `MediaSessionService` e controles nativos.

#### Como funcionaria a reprodução e sessão
- **Sessão:** O usuário faz login no Google dentro de um `WebView` dedicado com User-Agent limpo (ou Custom Tabs + compartilhamento de cookies onde viável) — o mesmo truque de `LOGIN_UA` usado em `main.js`.
- **Background Play:** O `WebView` padrão do Android congela timers, `rAF` e pausa `<video>` ao perder foco ou desligar a tela. É necessário executar um `ForegroundService` (`foregroundServiceType="mediaPlayback"`), injetar um polyfill sobrescrevendo `document.hidden = false` / `visibilityState = "visible"` para o player do YTM não se auto-pausar, e em muitos aparelhos manter a `WebView` anexada com `onWindowVisibilityChanged` tratado cuidadosamente.
- **Mídia/Controles:** Uma ponte JS ↔ Kotlin repassa metadados (`navigator.mediaSession.metadata`) para o `MediaSession` do Android e encaminha comandos `play/pause/next/prev/seek` de volta para `#movie_player`.

#### Gargalos críticos no Android
- **Renderização Liquid Glass (`backdrop-filter: url(#svg-filter)`):**
  - No `GeckoView` (Firefox), `backdrop-filter` com filtros SVG (`feDisplacementMap`) **não é suportado** — perde-se a refração óptica.
  - No `WebView` (Chromium), combinar `feDisplacementMap` + `blur()` + `<video>` em GPUs mobile (Adreno/Mali) dispara múltiplos *render passes* caros, aquecimento perceptível e quedas para 25–40 fps em aparelhos intermediários.
- **Captura de áudio (`captureStream`):** No Chromium mobile/WebView, `video.captureStream()` sobre mídia decodificada em hardware frequentemente retorna faixa silenciosa ou falha com CORS/EME, comprometendo o pulso na batida e o espectro.
- **Gestão de memória:** Um processo Chromium completo + SPA do YouTube Music consome facilmente **250–450 MB de RAM**, ficando sob alto risco de ser morto pelo LMK (*Low Memory Killer*) do Android em segundo plano.

---

### Abordagem B — App 100% Nativo (Kotlin + Jetpack Compose + Media3 + InnerTube + AGSL)

Um cliente Android nativo que desacopla completamente o **motor de mídia** da **camada visual Liquid Glass**, consumindo o catálogo do YouTube Music via API interna **InnerTube** (mesma linha de *OuterTune*, *Metrolist* e *SimpMusic*), reproduzindo com **Media3/ExoPlayer** e renderizando o vidro líquido diretamente na GPU com **shaders AGSL** (Android 13+).

```mermaid
flowchart TD
    subgraph UI["Camada Visual — Jetpack Compose + AGSL (60-120fps)"]
        BG["Backdrop Layer (GraphicsLayer)\nVideo TextureView / Capa Blur"]
        AGSL["AGSL RuntimeShader\nRefração SDF + Specular Rim + Aberração Cromática"]
        LYR["Motor de Letras + EditNLP (Kotlin)\nAnimações 3D + Fluent PNG + Chrome Shader"]
        BG --> AGSL
        AGSL --> LYR
    end

    subgraph CORE["Core Compartilhado (Domain / Data)"]
        NLP["EditNLP + Catálogo JSON\n(extraído de skin.js)"]
        LRC["LyricsRepository\nMEDIDOS → Captions → YTM → LRCLIB"]
        AUTH["Session & PO Token Bridge\nWebView Headless (Auth + BotGuard)"]
        IT["InnerTube Client (Ktor)\n/browse · /search · /next · /player"]
        AUTH --> IT
    end

    subgraph AUDIO["Motor de Áudio — AndroidX Media3 (ForegroundService)"]
        EXO["ExoPlayer (Media3)"]
        PROC["VitralAudioProcessor (PCM)\nFFT Baixa Latência + EQ 10 Bandas"]
        MS["MediaSessionService\nLockscreen · Bluetooth · Android Auto"]
        EXO --> PROC
        EXO <--> MS
    end

    IT --> EXO
    PROC -->|"beat · spectrum · signal (StateFlow)"| UI
    LRC --> LYR
    NLP --> LYR
```

#### Como resolve os desafios críticos
1. **Sessão e PO Token (realidade 2025/2026):**
   - Desde 2024–2026, o Google passou a exigir **PO Token (*Proof of Origin*)** gerado por BotGuard/DroidGuard e decifração de parâmetros de assinatura (`n`-param / `sig`) em requisições `/player` da API InnerTube — sem isso, streams retornam **HTTP 403 Forbidden**.
   - A solução consolidada no ecossistema atual (*OuterTune* / *Metrolist* / *NewPipeExtractor*):
     - **Login:** O usuário autentica sua conta Google uma única vez em um `WebView` isolado (somente para capturar os cookies `SAPISID` / `SID` / `HSID` e `visitorData`, armazenados criptografados no `Android Keystore`).
     - **Geração de PO Token:** Um `WebView` invisível/sob demanda executa o script oficial do BotGuard para mintar o `poToken` da sessão e cacheá-lo (válido por horas), combinado com um `PlaybackResolver` com fallback entre perfis de cliente InnerTube (`WEB_REMIX`, `ANDROID_VR`, `IOS`, `TVHTML5`).
     - **Desacoplamento obrigatório:** Todo o código InnerTube deve viver em um módulo Gradle isolado (`:innertube`), preferencialmente reaproveitando ou acompanhando upstream ativo (ex.: fork modular do pacote `innertube` do *Metrolist* / *OuterTune* ou `NewPipeExtractor`), para absorver quebras da Google em horas sem tocar na UI do Vitral.
2. **Liquid Glass Real em GPU (AGSL + `GraphicsLayer`):**
   - **Atenção crítica do pipeline Compose:** `Modifier.graphicsLayer { renderEffect = ... }` transforma o *conteúdo* do composable, não o que está *atrás* dele. Para replicar `backdrop-filter` do CSS, o fundo (capa animada ou vídeo em **`TextureView`**) é desenhado em uma `GraphicsLayer` compartilhada (`rememberGraphicsLayer()`). Cada painel de vidro recorta a região correspondente dessa camada e aplica um `RenderEffect.createChainEffect(refractionShaderEffect, blurEffect)`!
   - **Por que `TextureView` e não `SurfaceView` para vídeo ao fundo:** `SurfaceView` usa um *overlay* separado do Hardware Composer que não pode ser amostrado pelo Skia/AGSL. Com `PlayerSurface(SURFACE_TYPE_TEXTURE_VIEW)` do Media3, os quadros do clipe entram na mesma árvore GPU e são **refratados em tempo real** pelo relógio, cartão e dock de vidro!
   - **Fallback Android < 13 (API 26–32):** Em dispositivos abaixo do Android 13 (sem `RuntimeShader`), degrada graciosamente para blur (`RenderEffect.createBlurEffect` no Android 12 / API 31, ou glass translúcido com gradiente especular na API 26–30).
3. **Áudio Reativo e EQ 10 Bandas sem permissão `RECORD_AUDIO`:**
   - Diferente da API legada `android.media.audiofx.Visualizer` (que exige permissão assustadora de microfone `RECORD_AUDIO` e sofre bugs de fabricantes), um **`AudioProcessor` customizado no `ExoPlayer`** intercepta os buffers PCM 16-bit/float antes da saída:
     - Calcula **FFT em tempo real** (ex.: janela de 256 amostras em thread de áudio, zero alocação por buffer, publicando `beat` e 64 bandas em `FloatArray` atômico/lock-free para a UI a 60–120 fps).
     - Aplica **10 filtros Biquad** (low-shelf 32 Hz, 8 peaking, high-shelf 16 kHz + ganho de compensação anti-clipping) exatamente com a mesma matemática de `EQ_F` e `EQ_PRE` do Vitral Desktop!
4. **Cromo 3D e Emojis 3D no Compose:**
   - **Logos em cromo 3D:** Em vez de empilhar 6 elementos DOM com `mask` + `translateZ` como no CSS, um único shader AGSL ou `Canvas` com profundidade extrudada + gradiente metálico + *glint* animado + giroscópio renderiza a logo a 120 fps com custo ínfimo.
   - **Emojis 3D (Microsoft Fluent):** Carregados via **Coil 3** com cache em disco persistente (LRU 150 MB), eliminando re-downloads constantes na rede móvel.

---

### Abordagem C — Extensão Móvel em Navegadores Android / PWA

Empacotar a pasta `extensao/` existente (já MV3) adaptando `skin.css` para telas estreitas e toque, rodando sobre navegadores Android com suporte a extensões.

- **Situação real do ecossistema (2025–2026):**
  - O **Kiwi Browser foi descontinuado/arquivado** em janeiro de 2025 (não deve ser alvo estratégico).
  - **Firefox for Android** possui suporte oficial e estável a extensões MV3 via AMO (inclusive sideload via coleção customizada), **porém não suporta `backdrop-filter: url(#svg-filter)`**, destruindo o efeito de refração óptica do vidro líquido.
  - **Microsoft Edge Android** (e navegadores Chromium alternativos como *Lemur* / *Quetta*) suportam extensões Chromium, mas com ecossistema fragmentado, limitações de background play e zero integração nativa com EQ de sistema ou giroscópio consistente.
  - **PWA puro** não é viável porque não pode injetar código no domínio `music.youtube.com` nem fazer proxy autenticado do catálogo do usuário devido à política de mesma origem (CORS/SameSite) e termos do YouTube.

---

## 3. Comparativo Técnico das Abordagens

| Critério | Abordagem A (Híbrida WebView) | Abordagem B (100% Nativo Compose + AGSL) | Abordagem C (Extensão Mobile) |
| :--- | :---: | :---: | :---: |
| **Fidelidade Visual Liquid Glass** | Média (pesado no WebView; sem refração no GeckoView) | **Excelente** (AGSL 60–120 fps, refração real + aberração cromática + giroscópio) | Baixa/Média (sem refração no Firefox; UI desktop adaptada) |
| **Reprodução em Background / Lockscreen** | Frágil (depende de workarounds de WebView + risco LMK) | **Nativa / Perfeita** (`Media3 MediaSessionService`, Bluetooth, Android Auto) | Frágil (depende de hack de navegador) |
| **Consumo de Bateria e RAM** | Ruim (~300–450 MB RAM, GPU alta, aquecimento) | **Ótimo** (~90–160 MB RAM, shaders GPU nativos, pausa total com tela apagada) | Ruim (navegador completo + DOM do YTM) |
| **Áudio Reativo (FFT) & EQ 10 Bandas** | Quebrado/instável (`captureStream` falha em HW video mobile) | **Perfeito** (`ExoPlayer AudioProcessor` em PCM real, sem `RECORD_AUDIO`) | Muito limitado / instável |
| **Risco de Quebra pela Google** | Baixo/Médio (mudanças no DOM web do YTM) | **Alto na camada de stream** (PO Token / InnerTube exige manutenção contínua) | Baixo/Médio (mudanças no DOM web do YTM) |
| **Publicação na Google Play** | Não permitida (overlay/background play sobre YTM viola ToS) | Não permitida (InnerTube não-oficial viola ToS) — **Distribuição via APK/GitHub/Obtainium** | Possível via loja de extensões (AMO Firefox) |
| **Esforço Inicial até MVP** | **Baixo–Médio** (3–5 semanas) | **Médio–Alto** (8–12 semanas) | **Muito Baixo** (1–2 semanas) |
| **Manutenção a Longo Prazo** | Média (hacks de WebView a cada atualização do Android/YTM) | Média (atualizar `:innertube` com comunidade open-source) | Baixa |

### Veredito Arquitetural

> **Recomendação principal: Abordagem B (100% Nativo em Kotlin + Jetpack Compose + Media3 + AGSL)** como produto definitivo, opcionalmente precedida por uma **entrega rápida de CSS responsivo na Abordagem C (1 semana)** apenas se houver desejo imediato de testar o Vitral no celular via navegador enquanto o app nativo é construído.
>
> **Por que descartar a Abordagem A como arquitetura principal?** Ela combina o pior dos dois mundos no mobile: exige código Kotlin nativo complexo para contornar bloqueios de background/login do `WebView`, ainda assim falha em `captureStream()` / EQ, consome 3× mais bateria e memória e entrega fps inferior ao nativo. Se já vai investir em um app Android em Kotlin, investir direto na **Abordagem B** entrega uma experiência verdadeiramente digna da estética *Liquid Glass* do Vitral.

---

## 4. Stack Tecnológica Recomendada (Abordagem B)

| Camada | Tecnologia Recomendada | Papel no Vitral Android |
| :--- | :--- | :--- |
| **Linguagem & Concorrência** | **Kotlin 2.1+** · Coroutines + `StateFlow` | Assincronismo limpo, áudio lock-free e reatividade da UI |
| **UI & Animações** | **Jetpack Compose** (BOM atual) + `GraphicsLayer` | UI declarativa 120 fps, animações de mola (*spring*) para palavras e 3D |
| **Shaders & Vidro Líquido** | **AGSL (`RuntimeShader`)** + `RenderEffect` (API 33+) | Refração de borda SDF equivalente ao `lensMap()`, relógio de vidro e cromo 3D |
| **Áudio & Vídeo** | **AndroidX Media3 (`ExoPlayer` + `MediaSessionService`)** | Streaming Opus/AAC/MP4, cache offline, tela de bloqueio, Android Auto |
| **DSP (FFT + EQ 10 Bandas)** | **`AudioProcessor` customizado** (Kotlin / JNI opcional) | FFT para pulso/espectro/signal + 10 biquads IIR sem `RECORD_AUDIO` |
| **Rede & InnerTube** | **Ktor Client (OkHttp)** + `kotlinx.serialization` + módulo `:innertube` | Chamadas `/browse`, `/search`, `/next`, `/player`, `LRCLIB.net` |
| **Sessão & PO Token** | **WebView isolado efêmero** + `EncryptedSharedPreferences`/Keystore | Login Google legítimo + geração de PO Token (BotGuard) em cache |
| **Imagens & Paleta Dinâmica** | **Coil 3** + `Palette` / extrator HSV customizado (porta de `accentFrom()`) | Capas HD, cache em disco dos 200+ PNGs Fluent 3D e ambilight |
| **Banco Local & Preferências** | **Room** + **Proto DataStore** | Cache de letras, offsets `[` / `]`, histórico, créditos e `cfg` |
| **Sensores** | `SensorManager` (`TYPE_ROTATION_VECTOR`) | Inclinação 3D física do cartão da capa e brilho especular reativo à mão |
| **Target / Min SDK** | `minSdk = 26` (Android 8) · `targetSdk = 35/36` · **Tier Óptico Completo: API 33+ (Android 13+)** | Cobre ~95% dos aparelhos com fallback limpo e 100% Liquid Glass nos modernos |

---

## 5. Equivalência Direta dos Subsistemas do Vitral (Web → Android)

### 5.1. Refração Liquid Glass em AGSL (equivalente ao `lensMap()` de `skin.js`)

Enquanto o Vitral Web precisa gerar um `<canvas>` PNG na CPU para cada painel e alimentar um `<feDisplacementMap>` SVG, no Android 13+ o **mesmo cálculo de SDF de retângulo arredondado** roda nativamente na GPU por pixel em **< 0.3 ms** — inclusive suportando aberração cromática sutil nas bordas e resposta ao giroscópio sem recriar nenhuma textura:

```glsl
// LiquidGlassPanel.agsl — equivalente GPU direto do lensMap() do Vitral
uniform shader backdrop;      // Camada de fundo já capturada (capa ou TextureView do vídeo)
uniform float2 resolution;    // Dimensão do painel em pixels
uniform float radius;         // Raio de borda arredondada (px)
uniform float bezel;          // Espessura da borda refrativa (px)
uniform float refraction;     // Intensidade do deslocamento (equivalente ao scale)
uniform float2 tilt;          // Giroscópio normalizado (-1..1) para aro especular dinâmico

float sdRoundedBox(float2 p, float2 b, float r) {
    float2 q = abs(p) - b + float2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 fragCoord) {
    float2 halfSize = resolution * 0.5;
    float2 p = fragCoord - halfSize;
    float dist = sdRoundedBox(p, halfSize, radius);
    if (dist > 0.0) return half4(0.0);

    float depth = -dist;
    float2 sampleCoord = fragCoord;

    if (depth < bezel) {
        // Gradiente numérico da SDF -> normal de refração na borda do vidro
        float eps = 1.0;
        float nx = sdRoundedBox(p + float2(eps, 0.0), halfSize, radius) - sdRoundedBox(p - float2(eps, 0.0), halfSize, radius);
        float ny = sdRoundedBox(p + float2(0.0, eps), halfSize, radius) - sdRoundedBox(p - float2(0.0, eps), halfSize, radius);
        float2 normal = normalize(float2(nx, ny) + float2(1e-5));
        float t = 1.0 - clamp(depth / bezel, 0.0, 1.0);
        float mag = pow(t, 1.72) * refraction; // mesmo expoente óptico 1.72 do Vitral!
        sampleCoord = clamp(fragCoord - normal * mag, float2(0.0), resolution - float2(1.0));
    }

    // Amostragem com leve aberração cromática na borda (vidro grosso)
    float chroma = (depth < bezel) ? (1.0 - depth / bezel) * 1.8 : 0.0;
    half r = backdrop.eval(sampleCoord + float2(chroma, 0.0)).r;
    half g = backdrop.eval(sampleCoord).g;
    half b = backdrop.eval(sampleCoord - float2(chroma, 0.0)).b;

    // Aro especular dinâmico respondendo à inclinação do celular
    float rim = smoothstep(2.2, 0.0, depth);
    float lightDir = clamp(dot(normalize(p), normalize(float2(-0.7, -0.7) + tilt * 0.5)), 0.0, 1.0);
    half3 spec = half3(1.0) * half(rim * (0.18 + 0.58 * lightDir));

    return half4(clamp(half3(r, g, b) + spec, half3(0.0), half3(1.0)), 1.0);
}
```

### 5.2. Relógio de Vidro (`clockClip` / `clockLens` → Android)
Em vez de gerar `ImageData` na CPU a cada minuto:
1. Renderiza o texto do relógio (`HH:mm` em *Sofia Sans Extra Condensed*) em um `Bitmap` alfa 1× (só 1 vez por minuto, quando o texto muda).
2. Passa esse `BitmapShader` + `backdrop` para um shader AGSL que calcula o gradiente alfa (normal de curvatura), aplica a refração interna e pinta o brilho superior-esquerdo + sombra inferior-direita direto na GPU!

### 5.3. Compartilhamento do Motor Semântico (`EditNLP`) e Roteiros
Para evitar duplicação e divergência entre Vitral Desktop/Extensão e Vitral Android:
- Extrair os mapas declarativos (`FLUENT`, `EDIT_BRANDS`, `WIDE_LOGOS`, `SI9_SLUGS`, `OBJECT_CAT`, `CONCEPT_VARIANTS`, `CONCEPT_LEXICON`, `LEXICON_PHRASES`, `WORD_FX`, `MEDIDOS`, `WORD_SCORE`, `TRACK_ART`) para arquivos JSON versionados em `shared/catalog/`.
- Um pequeno script de build gera o bundle para `skin/` (mantendo zero bundler em runtime!) e copia os mesmos JSONs para `android/app/src/main/assets/catalog/`.
- A lógica de `EditNLP.thingAt()` (~55 linhas puras) é portada 1:1 para Kotlin com a mesma suíte de testes unitários compartilhada (JSON de casos de teste EN/PT-BR).

---

## 6. Roadmap de Execução — Plano de Ação para MVP Funcional

### Fase 0 — Desacoplamento de Dados no Repositório Atual (1 semana)
- [ ] Extrair o catálogo declarativo (`EditNLP`, `FLUENT`, `EDIT_BRANDS`, `MEDIDOS`, `WORD_SCORE`, `TRACK_ART`) para `shared/catalog/*.json` + suíte de testes em JSON consumível por Node e Kotlin.
- [ ] (Opcional, ganho imediato) Adicionar media queries portrait em `skin/skin.css` para validar o layout vertical no celular via Firefox/Edge Android.

### Fase 1 — Fundação de Áudio e Sessão Android (Semanas 1–3)
- [ ] Criar projeto Gradle multi-módulo: `:app`, `:core:audio`, `:core:innertube`, `:core:lyrics`, `:core:nlp`, `:core:glass`.
- [ ] Integrar cliente `:core:innertube` com login via `WebView` isolado (armazenando cookies em Keystore) + serviço sob demanda de `poToken` (BotGuard).
- [ ] Implementar `VitralPlaybackService` (`Media3 MediaSessionService`) com fila, seek, controle na tela de bloqueio, controles Bluetooth e cache de áudio `SimpleCache`.
- [ ] Implementar `VitralAudioProcessor` (Media3) com **EQ de 10 bandas** e **FFT lock-free** expondo `beat` e 64 bandas de espectro em tempo real.
- **Critério de aceite Fase 1:** Tocar músicas da conta YTM autenticada com tela apagada, trocar faixas pelo fone Bluetooth, alternar presets do EQ e ver telemetria de `beat`/FFT viva sem `RECORD_AUDIO`.

### Fase 2 — Motor Óptico *Liquid Glass* e UI Principal (Semanas 4–6)
- [ ] Implementar arquitetura de captura de backdrop (`GraphicsLayer` + `PlayerSurface(TEXTURE_VIEW)` para videoclipes opcionais + fallback capa desfocada animada).
- [ ] Implementar shaders AGSL: `LiquidGlassPanel.agsl` (cartão, dock, bottom sheets, fila), `LiquidClock.agsl` (relógio com refração), `EdgeGlow.agsl` (pulso, respirar, órbita, arco-íris, ambilight) e fallback limpo para API 26–32.
- [ ] Implementar layout responsivo **Portrait + Landscape**:
  - **Portrait:** Relógio no topo, cartão da capa centralizado com tilt via giroscópio + gesto de virar para créditos, faixa de letra dinâmica logo abaixo/sobreposta com legibilidade garantida, dock flutuante na base e fila/busca/configurações em *glass bottom sheets*.
  - **Landscape / Tablet:** Layout fiel em 3 colunas igual ao Vitral Desktop.
- **Critério de aceite Fase 2:** 60 fps estáveis (90/120 fps em aparelhos compatíveis) com vídeo ao fundo rodando sob vidro refrativo e consumo de GPU/bateria estável (zero animação com tela apagada).

### Fase 3 — Letras Sincronizadas e *Modo Edit* 3D Nativo (Semanas 7–9)
- [ ] Implementar `LyricsRepository` em cascata (`MEDIDOS`/`WORD_SCORE` → captions → timed lyrics YTM → `LRCLIB.net`) com cache Room e ajuste fino de offset (`-0.25s / +0.25s`).
- [ ] Portar `EditNLP` para Kotlin consumindo os JSONs de `shared/catalog/` e validar 100% dos casos de teste bilíngues.
- [ ] Implementar os estilos de letra (`Edit`, `Impacto`, `Cinema`, `Cartaz`, `Editorial`, `Neon`, `Karaokê`, `Limpo`, `Máquina`) e os 6 efeitos `WORD_FX` (`fogo`, `fumaca`, `flash`, `gelo`, `choque`, `ouro` via AGSL/Compose).
- [ ] Implementar *Modo Edit* 3D: Coil 3 com cache em disco para Microsoft Fluent 3D, shader de cromo 3D metálico para `BRAND_SVGS` + SimpleIcons, coreografias (`vehicle`, `air`, `gem`, `pendulum`, `float`, `flip`) e chuva de notas.
- **Critério de aceite Fase 3:** Reproduzir *HELICOPTER* e *FRANCHISE* com sincronia palavra-a-palavra medida, logos em cromo 3D e emojis 3D batendo exatamente no tempo da voz.

### Fase 4 — Polimento, Estabilidade e Distribuição (Semanas 10–11)
- [ ] Profiling de memória/bateria com Android Studio Profiler + Macrobenchmark (Frame Timing P95 < 12 ms em 60 Hz / < 8 ms em 120 Hz).
- [ ] Modo "Economia de Bateria / Lite Glass" automático abaixo de 20% de bateria ou thermal throttling (`PowerManager.addThermalStatusListener`).
- [ ] Pipeline de build release (R8/ProGuard) gerando APK assinado (arm64-v8a) com atualização automática via GitHub Releases / Obtainium.

---

## 7. Riscos Críticos e Mitigações

| Risco | Impacto | Mitigação Concreta |
| :--- | :---: | :--- |
| **Google altera InnerTube / endurece PO Token** | Alto (streaming para com 403) | Isolar `:core:innertube` como módulo substituível, manter fallback entre múltiplos clientes InnerTube e suportar atualização do script/estratégia de PO Token sem mexer no resto do app. |
| **Thermal throttling / drenagem de bateria com AGSL + Vídeo** | Médio/Alto | Monitorar `PowerManager.thermalStatus`, pausar toda renderização quando `Lifecycle.State < STARTED`, limitar FPS do Ambilight a 10 Hz e oferecer opção de desativar vídeo em dados móveis/bateria baixa. |
| **Incompatibilidade de `backdrop` em Android < 13** | Médio | Feature-flag por `Build.VERSION.SDK_INT >= 33`: AGSL completo no Android 13+, `RenderEffect` blur no Android 12, vidro translúcido especular no Android 8–11. |
| **Conteúdo DRM Widevine L1 em `TextureView`** | Baixo (YTM áudio/clipes comuns não exigem L1) | Detectar falha de surface DRM e alternar automaticamente o fundo para capa animada desfocada + Ambilight. |
| **Restrições da Google Play Store** | Alto (rejeição de app) | Assumir distribuição independente (APK direto / GitHub Releases / Obtainium) voltada para uso pessoal ou comunidade open-source. |
