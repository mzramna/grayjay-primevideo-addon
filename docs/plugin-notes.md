# Prime Video: notas de pesquisa

Estado: pesquisa feita em dezembro de 2026. Nada foi executado no app.

Amazon nao publica uma API estavel do Prime Video. Os dados abaixo vem de addons Kodi de comunidade, que fazem engenharia reversa. Hosts e parametros podem mudar por regiao e por conta.

> **Aviso:** os endpoints do cliente mais recente migraram para PRS. O fluxo CDP legado abaixo e a versao do `GetAppStartupConfig` (v2 vs v3) precisam ser validados com HAR sanitizado antes de qualquer implementacao.

## Fluxo de reproducao observado

1. Descobrir regiao e marketplace:
   `GET https://atv-ps.primevideo.com/cdp/usage/v2/GetAppStartupConfig`
   - Parametros base: `deviceID`, `deviceTypeId`, `format=json`, `version=1`, `firmware=1`.
   - A resposta traz `territoryConfig.defaultVideoWebsite` e `customerConfig.marketplaceId`.
   - O host da API vira `atv-ps{regiao}.{site}`. Sem regiao para `na`.
2. Pedir o manifesto:
   `GET https://{apiHost}/cdp/catalog/GetPlaybackResources`
   - `asin`, `marketplaceID`, `desiredResources=PlaybackUrls,SubtitleUrls,ForcedNarratives,TransitionTimecodes`, `videoMaterialType=Feature`.
   - Capacidades: `consumptionType=Streaming`, `resourceUsage=ImmediateConsumption`, `deviceDrmOverride=CENC`, `deviceStreamingTechnologyOverride=DASH`, `deviceProtocolOverride=Https`, `audioTrackId=all`, `subtitleFormat=TTMLv2`, `supportedDRMKeyScheme=DUAL_KEY`.
   - Manifesto em `playbackUrls.urlSets[defaultUrlSetId].urls.manifest.url`.
   - Conferir `drm == CENC` e `streamingTechnology == DASH`.
3. Pedir a licenca Widevine no mesmo endpoint, com `desiredResources=Widevine2License`.
   - Corpo: `widevine2Challenge=<base64>&includeHdcpTestKeyInLicense=true`.
   - Cabecalho: `Content-Type: application/x-www-form-urlencoded`.

## Autenticacao

- O login abre `https://www.primevideo.com/` e guarda cookies. O Grayjay gerencia os cookies; o plugin usa o cliente autenticado (`useAuth=true`).
- Cookie usado na config: `session-id`. A lista exata de cookies necessarios nao foi confirmada. `at-main` e `sess-at-main` podem ser necessarios.
- Alternativa: fluxo de dispositivo da app Android (`api.{domain}/auth/register`, `/auth/token`) com `Authorization: Bearer`. Isso depende de registro de aparelho e de Widevine no hardware.

## Tipos do Grayjay usados

- `DashWidevineSource({ url, licenseUri, requestModifier: { headers }, getLicenseRequestExecutor })`.
- `getLicenseRequestExecutor` devolve `{ executeRequest(url, headers, method, data) }`. O retorno pode ser `Uint8Array`, `ArrayBuffer` ou string base64.
- `http.POST(url, body, headers, useAuth, useByteResponse)`: o quinto argumento pede bytes na resposta.
- `http.batch()` aceita `.GET(url, headers, useAuth)` e `.execute()`; as respostas vem na mesma ordem.

## Riscos conhecidos

- Widevine no Prime Video costuma exigir L1/HDCP para HD e UHD. Um plugin de terceiro pode receber so SD, ou nada.
- A licenca pode exigir credenciais de aparelho registrado. Cookies de navegador talvez nao bastem.
- `allowUrls` precisa cobrir o host regional e os CDNs. Ajuste depois do primeiro teste real.
- Nao existe plugin oficial de Prime Video na lista publica do Grayjay.

## Fontes

- Sandmann79, plugin.video.amazon-test: https://github.com/Sandmann79/xbmc
- StollD, plugin.video.tmsp-amazon: https://github.com/StollD/plugin.video.tmsp-amazon
- Docs Grayjay: https://gitlab.futo.org/videostreaming/grayjay/-/blob/master/plugin-development.md
