# Guia de Publicação — Vitral PC v1.2.0

Checklist e textos prontos para publicação da versão PC do Vitral (**App Windows** via GitHub Releases e **Extensão MV3** via Chrome Web Store / Edge Add-ons).

> **Aviso de projeto independente:** O Vitral é uma interface independente de terceiros sobre os players web oficiais do YouTube Music e do Spotify. Não é afiliado, endossado ou patrocinado por Google LLC, YouTube ou Spotify AB.

---

## 1. Chrome Web Store e Microsoft Edge Add-ons (Extensão MV3)

### Artefato pronto para envio
- Pasta compilada: `extensao/`
- Pacote ZIP de produção: `dist/vitral-extensao-v1.2.0.zip`
- Para regerar em modo produção limpo:
  ```powershell
  node dev/build-skin.mjs
  node dev/montar-extensao.mjs
  node dev/verificar.mjs
  ```

### Metadados sugeridos (PT-BR)
- **Nome:** Vitral — Liquid Glass para YouTube Music e Spotify
- **Descrição curta (até 132 caracteres):**
  > Transforme o YouTube Music e o Spotify Web em um reprodutor Liquid Glass com letras animadas, Modo Edit 3D, Ambilight e equalizador.
- **Categoria sugerida:** Entretenimento / Música e Áudio (ou Acessibilidade / Aparência)
- **Política de Privacidade:** hospedar `docs/PRIVACY_POLICY_PC.md` (ex.: página no GitHub / GitHub Pages) e informar o link público no painel da loja.

### Descrição longa sugerida (PT-BR)
> O **Vitral** aplica uma camada visual *Liquid Glass* elegante sobre as páginas oficiais do YouTube Music (`music.youtube.com`) e do Spotify Web (`open.spotify.com`), mantendo sua conta, biblioteca e reprodução oficiais intactas.
>
> **Principais recursos:**
> - **Vidro líquido real:** refração de borda, desfoque dinâmico, 5 temas (*Claro*, *Cristal*, *Fumê*, *Noite* e *Aurora*) e relógio em vidro refratado.
> - **Letras sincronizadas com 9 estilos visuais:** *Edit*, *Impacto*, *Cinema*, *Cartaz*, *Editorial*, *Neon*, *Karaokê*, *Limpo* e *Máquina*, com busca automática no YouTube Music e LRCLIB, fallback para letras simples e ajuste fino de tempo (`[` e `]` ou painel de Configurações).
> - **Modo Edit 3D:** destaque contextual de palavras e exibição de objetos 3D (*Fluent Emoji 3D*) e logotipos estilizados sincronizados com a letra.
> - **Cor dinâmica, Ambilight e luz de borda:** extrai a paleta da capa do álbum ou das cenas do clipe, com 6 efeitos de borda incluindo espectro de 64 barras (no YouTube Music).
> - **Equalizador de 10 bandas** com 10 predefinições no YouTube Music (*no Spotify Web, o áudio protegido por DRM não permite equalização na página*).
> - **Atalhos rápidos (`?`) e Modo Limpo (`C`):** controle completo por teclado e alternância com 1 clique para a interface original do site.
>
> *Aviso:* o Vitral não bloqueia anúncios, não baixa streams e não possui afiliação com Google/YouTube ou Spotify.

### Justificativas para revisão das lojas (`manifest.json`)
- **Host permissions / `matches` (`https://music.youtube.com/*`, `https://open.spotify.com/*`):** estritamente limitado aos dois players web suportados para renderizar o overlay Liquid Glass, sincronizar metadados de reprodução e controlar o player oficial na página. Nenhum outro site é acessado ou modificado.
- **Uso de `world: "MAIN"`:** necessário no YouTube Music para ler o estado interno da instância do player (`#movie_player` / `ytmusic-app` / `ytmusic-player-bar`), controlar qualidade de vídeo de fundo, capturar stream do `<video>` da própria página para o espectro/equalizador Web Audio e acionar navegação interna sem recarregar a aba. Todo código HTML dinâmico interno passa exclusivamente por política Trusted Types (`trustedTypes.createPolicy('vitral', ...)`), sem `eval`, sem código remoto e sem coleta de dados.
- **Permissões:** a versão de produção não declara nenhuma permissão (`permissions` omitido) nem `background` service worker.

### Checklist de captura de screenshots (para as lojas)
- [ ] **1280×800 ou 640×400** (mínimo 1, ideal 3–5 imagens sem bordas de navegador pessoais):
  1. Tela principal no YouTube Music (capa + fila + relógio + dock + letra em destaque).
  2. Modo Edit 3D em ação com clipe/Ambilight ao fundo.
  3. Painel de Configurações aberto mostrando Temas, Estilos de Letra e Equalizador.
  4. Vitral funcionando no Spotify Web (`open.spotify.com`) com o selo verde de alternância.
  5. Painel de Busca / Biblioteca aberto.
- [ ] Ícone promocional da loja **300×300** ou **440×280** se solicitado (pode exportar a partir de `build/icon.svg` / `build/icon.png`).

---

## 2. GitHub Releases (App Windows Electron)

### Artefatos gerados em `dist/`
- `Vitral-Setup-1.2.0-x64.exe` (instalador NSIS Windows x64)
- `Vitral-Portable-1.2.0-x64.exe` (versão portátil Windows x64)
- `vitral-extensao-v1.2.0.zip` (extensão MV3 para sideload / Chrome / Edge / Brave)
- `SHA256SUMS.txt` (hashes SHA-256 para conferência de integridade)

### Nota honesta sobre Windows SmartScreen (assinatura de código)
- Sem um certificado de **Code Signing (OV/EV)** pago (ou integração futura com programa gratuito como SignPath.io para projetos open-source), o Windows Defender SmartScreen exibirá o aviso azul *"O Windows protegeu o computador"* na primeira execução de executáveis baixados da internet até o binário ganhar reputação ou ser assinado.
- **Mitigação imediata no Release:** publique o arquivo `SHA256SUMS.txt` junto dos executáveis e instrua o usuário no texto do release a conferir o hash (`Get-FileHash`) e clicar em **Mais informações → Executar assim mesmo** se confiar na origem oficial do repositório.
