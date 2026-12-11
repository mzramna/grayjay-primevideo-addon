# Branch: feat/playback-mvp

Objetivo: tocar um titulo do Prime Video dentro do Grayjay, por link.

## O que a branch faz

- Descobre host regional e marketplace com `GetAppStartupConfig`.
- Pede `GetPlaybackResources` com `PlaybackUrls,SubtitleUrls,...`.
- Usa `DashWidevineSource` com licenca no mesmo endpoint (`Widevine2License`).
- `getHome` e `search` ficam vazios de proposito.

## Como testar

1. `npx serve` na raiz da branch.
2. No Grayjay, abra o DevServer e carregue o config desta branch.
3. Faca login no Prime Video pelo app.
4. Abra um link `/detail/<ASIN>` no Grayjay.

A reproducao Widevine precisa do app Android ou de um build desktop com Widevine.

## O que nao funciona ou nao foi confirmado

- Nada foi executado. Nenhum teste real foi feito.
- Nao ha feed nem busca, entao nao da para navegar pelo catalogo.
- Titulo, duracao, capa e descricao ficam vazios ou iguais ao ASIN.
- Legendas nao foram implementadas.
- O perfil de aparelho e de navegador. O Prime Video pode devolver so SD, ou recusar.
- A licenca pode exigir aparelho registrado. Cookies de navegador talvez nao bastem.
- `allowUrls` ainda nao foi validado contra os hosts reais do CDN.

## Proximos passos

1. Testar o `GetAppStartupConfig` e ver o host devolvido.
2. Testar o manifesto. Se vier `drm != CENC`, ajustar os overrides.
3. Testar a licenca e ver se o player abre o video.
4. So depois criar feed, busca e pagina de serie em branches novas.
