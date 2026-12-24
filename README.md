# Vitral

Player desktop **Liquid Glass** para o YouTube Music (Windows x64, Electron) e extensão de navegador **Manifest V3** (Chrome, Edge e Brave) para o YouTube Music (`music.youtube.com`) e o Spotify Web (`open.spotify.com`).

> **Projeto independente.** O Vitral não é afiliado, endossado ou patrocinado por Google LLC, YouTube ou Spotify AB. Ele **não bloqueia anúncios** e **não baixa músicas ou streams**.

## Recursos

- **Cena Viva & Edit Engine 2.0**: motor visual em tempo real a 60fps com detecção de **Vibe** (`Auto`, `Hype / Trap`, `Club / Neon`, `Cinema / Noir`, `Phonk / Drift`, `Sonho / Chill`), análise espectral de 5 bandas, detecção de **Kick / Snare / Drop** e estimativa dinâmica de **BPM**.
- **Palco Visual GPU (WebGL GLSL 60fps) & Câmera Edit real**: 5 mundos procedurais acelerados em GPU (cromo líquido fundido, arena prismática, fumaça/bokeh 35mm, túnel 3D 360° e aurora líquida), ondas de choque ópticas, lens flares anamórficos, punch-zoom na batida, micro-shake, split cromático RGB, granulação de filme e barras anamórficas 2.39:1.
- **Liquid Glass** com refração nas bordas e 7 temas: Claro, Cristal, Fumê, Noite, Aurora, **Prisma** e **Cinema**, com paleta dual-color e resgate cinematográfico para capas monocromáticas.
- **Relógio de vidro refratado**, **Ambilight** dinâmico da capa/vídeo e **8 modos de luz de borda** (incluindo **Palco 2.0**, **Laser duplo** e espectro de áudio de 64 barras).
- **Letras sincronizadas** (LRCLIB + YouTube Music, com fallback para letra estática), **12 estilos animados** (Edit, **Clipe**, **Cromo 3D**, **Glitch**, Impacto, Cinema, Cartaz, Editorial, Neon, Karaokê, Limpo e Máquina), Hero Punch com eco cinético e ajuste fino de sincronia.
- **Modo Edit 3D**: análise semântica EN/PT-BR com gatilhos de palco, emojis 3D, logos cromados e efeitos por palavra.
- **Cartão 3D giratório** com os créditos da faixa e controles rápidos de **Edit FX** e **Vibe ao vivo** integrados na barra inferior.
- **Equalizador de 10 bandas** via Web Audio (no Spotify Web fica desativado, com aviso, por causa do DRM).
- **Modo Limpo** (`C`), atalhos rápidos (`E` Edit FX, `V` Vibe, `B` Câmera Edit, `?` guia completo) e botão para alternar em 1 clique para o site original.
- **Integração com o Windows**: bandeja do sistema, controles de mídia na prévia da barra de tarefas (Thumbar), comando `--tocar` (Nexus), ícone oficial e tela de recuperação offline.

## Download

Os arquivos ficam na página de [Releases](../../releases/latest):

| Arquivo | Descrição |
| --- | --- |
| `Vitral-Setup-2.2.0-x64.exe` | Instalador Windows x64 |
| `Vitral-Portable-2.2.0-x64.exe` | Versão portátil Windows x64 |
| `vitral-extensao-v2.2.0.zip` | Extensão MV3 para Chrome, Edge e Brave |
| `SHA256SUMS.txt` | Hashes SHA-256 dos arquivos acima |

### Aviso do Windows SmartScreen

Os executáveis **não têm assinatura digital paga (OV/EV)**. Na primeira execução, o Windows SmartScreen pode mostrar *"O Windows protegeu o computador"*. Se você confia nesta origem, clique em **Mais informações → Executar assim mesmo**.

Para conferir a integridade, compare o hash com o do `SHA256SUMS.txt`:

```powershell
Get-FileHash .\Vitral-Setup-2.2.0-x64.exe -Algorithm SHA256
```

```
7a16de2208253d09b7135df82beeec1a43d266c46dadb30c6b509c1b48def273  Vitral-Setup-2.2.0-x64.exe
405556f8463df394825764f1c6c8e32c406b2ad480d8697784ec076c658f84dd  Vitral-Portable-2.2.0-x64.exe
f235fb16ace80c576c6338010a4ffab5cbecfae382663f83d6e7870e5d5c7e2e  vitral-extensao-v2.2.0.zip
```

### Extensão (instalação manual)

1. Baixe e extraia `vitral-extensao-v2.2.0.zip`.
2. Abra `chrome://extensions` (ou `edge://extensions`) e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta extraída.

A extensão só atua em `music.youtube.com` e `open.spotify.com` e não declara nenhuma permissão adicional.

## Privacidade

Zero telemetria e zero coleta de dados: todas as preferências ficam apenas no seu computador. Veja a [Política de Privacidade](docs/PRIVACY_POLICY_PC.md).

## Desenvolvimento

```powershell
npm install
npm start          # abre o app
npm run dev        # modo desenvolvimento
npm test           # testes automatizados
npm run build      # compila a pele e monta a extensão
npm run pack:win   # gera instalador e portátil em dist/
```

Mais detalhes em [docs/PUBLICACAO_PC.md](docs/PUBLICACAO_PC.md). Histórico de versões em [CHANGELOG.md](CHANGELOG.md).

## Licença

[A DEFINIR] — o `package.json` declara ISC, mas ainda não há arquivo `LICENSE` no repositório.
