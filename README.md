# Vitral

Player desktop **Liquid Glass** para o YouTube Music (Windows x64, Electron) e extensão de navegador **Manifest V3** (Chrome, Edge e Brave) para o YouTube Music (`music.youtube.com`) e o Spotify Web (`open.spotify.com`).

> **Projeto independente.** O Vitral não é afiliado, endossado ou patrocinado por Google LLC, YouTube ou Spotify AB. Ele **não bloqueia anúncios** e **não baixa músicas ou streams**.

## Recursos

- **Liquid Glass** com refração nas bordas e 5 temas: Claro, Cristal, Fumê, Noite e Aurora.
- **Relógio de vidro refratado**, **Ambilight** dinâmico da capa/vídeo e **6 modos de luz de borda**, incluindo espectro de áudio de 64 barras no YouTube Music.
- **Letras sincronizadas** (LRCLIB + YouTube Music, com fallback para letra estática), 9 estilos animados (Edit, Impacto, Cinema, Cartaz, Editorial, Neon, Karaokê, Limpo e Máquina) e ajuste fino de sincronia.
- **Modo Edit 3D**: tipografia cinematográfica, análise de texto EN/PT-BR, emojis 3D, logos cromados e efeitos por palavra.
- **Cartão 3D giratório** com os créditos da faixa.
- **Equalizador de 10 bandas** via Web Audio (no Spotify Web fica desativado, com aviso, por causa do DRM).
- **Modo Limpo** (`C`), guia de atalhos (`?`) e botão para alternar em 1 clique para o site original.
- **Integração com o Windows**: bandeja do sistema, controles de mídia na prévia da barra de tarefas (Thumbar), ícone oficial e tela de recuperação offline.

## Download

Os arquivos ficam na página de [Releases](../../releases/latest):

| Arquivo | Descrição |
| --- | --- |
| `Vitral-Setup-1.2.0-x64.exe` | Instalador Windows x64 |
| `Vitral-Portable-1.2.0-x64.exe` | Versão portátil Windows x64 |
| `vitral-extensao-v1.2.0.zip` | Extensão MV3 para Chrome, Edge e Brave |
| `SHA256SUMS.txt` | Hashes SHA-256 dos arquivos acima |

### Aviso do Windows SmartScreen

Os executáveis **não têm assinatura digital paga (OV/EV)**. Na primeira execução, o Windows SmartScreen pode mostrar *"O Windows protegeu o computador"*. Se você confia nesta origem, clique em **Mais informações → Executar assim mesmo**.

Para conferir a integridade, compare o hash com o do `SHA256SUMS.txt`:

```powershell
Get-FileHash .\Vitral-Setup-1.2.0-x64.exe -Algorithm SHA256
```

```
43e749675291a18849656c06c5cc24bfadd36f2881fd4810d630ea2c3d9e5dc7  Vitral-Setup-1.2.0-x64.exe
75b56ddce8b6404d8afa0639c1067021542c49470a3509a21bc7f68573550f97  Vitral-Portable-1.2.0-x64.exe
c7d1ce1fda0213a114db7afeb84e1a573f060a6fc111828d3b680080e97ee368  vitral-extensao-v1.2.0.zip
```

### Extensão (instalação manual)

1. Baixe e extraia `vitral-extensao-v1.2.0.zip`.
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
