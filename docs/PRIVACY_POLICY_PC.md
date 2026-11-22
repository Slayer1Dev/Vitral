# Política de Privacidade — Vitral PC (App Desktop e Extensão MV3)

**Última atualização:** 22 de novembro de 2026

O **Vitral** é um projeto independente que adiciona uma interface visual (*Liquid Glass*, relógio, letras sincronizadas, efeitos visuais e equalizador) sobre os players web oficiais do **YouTube Music** (`https://music.youtube.com/`) e do **Spotify** (`https://open.spotify.com/`). O Vitral não possui afiliação, patrocínio nem vínculo com Google/YouTube ou Spotify.

## 1. Dados coletados pelo desenvolvedor
- **Coleta zero:** o Vitral **não** possui servidores próprios, **não** coleta, **não** vende e **não** transmite dados pessoais, histórico de reprodução, credenciais ou telemetria ao desenvolvedor ou a terceiros de análise/publicidade.

## 2. Armazenamento local
- **Preferências da interface e ajustes de sincronia:** tema de vidro, cor fixa, estilo/tamanho da letra, ajustes de tempo de letra por faixa, equalizador e opções visuais são gravados exclusivamente no armazenamento local do próprio navegador/Electron (`localStorage` da origem do player).
- **Estado da janela e sessão (somente App Desktop Windows):** posição, tamanho, maximizado/tela cheia e cookies normais da sessão web ficam armazenados apenas na pasta local de dados do usuário do sistema operacional (`userData` do Electron).
- Você pode apagar esses dados a qualquer momento limpando os dados do site no navegador ou removendo a pasta de dados locais do app.

## 3. Conexões externas realizadas pela interface
Para funcionar, o navegador/app realiza requisições diretas a serviços públicos e oficiais a partir da própria máquina do usuário:
- **YouTube Music (`music.youtube.com`) / Contas Google (`accounts.google.com`, `accounts.youtube.com`, `myaccount.google.com`) / CDNs de capa (`ytimg.com`, `googleusercontent.com`, `ggpht.com`):** reprodução, metadados, fila, busca e autenticação da conta oficial do usuário.
- **Spotify (`open.spotify.com`):** leitura/controle da reprodução na própria aba oficial do usuário quando a extensão está ativa no Spotify.
- **LRCLIB (`https://lrclib.net/api/...`):** busca automática de letras sincronizadas (ou texto) enviando apenas nome da faixa, artista e duração para consulta pública da letra.
- **jsDelivr (`cdn.jsdelivr.net`) e Simple Icons (`cdn.simpleicons.org`):** carregamento opcional de ícones 3D (*Fluent Emoji 3D*) e logotipos vetoriais quando o **Modo Edit** está ligado.

## 4. Permissões da Extensão de Navegador (MV3)
- A versão de produção da extensão **não solicita permissões extras** (`permissions` vazio) nem executa *service worker* em segundo plano.
- O script de conteúdo atua exclusivamente nas origens `https://music.youtube.com/*` e `https://open.spotify.com/*`.

## 5. Contato
Dúvidas ou solicitações relacionadas à privacidade podem ser abertas diretamente no repositório oficial do projeto no GitHub.
