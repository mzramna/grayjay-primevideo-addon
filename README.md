# grayjay-primevideo-addon

Add-on de Grayjay para Amazon Prime Video. Projeto novo, separado do add-on de Crunchyroll.

## Status

Esqueleto. So a base esta aqui. Nada foi executado nem testado no app Grayjay. O computador de desenvolvimento estava desligado durante a criacao.

## Como o plugin deve funcionar

1. O usuario faz login no Prime Video dentro do app (cookies gerenciados pelo Grayjay).
2. O plugin descobre o host regional e o marketplace com `GetAppStartupConfig`.
3. Para um link de detalhe, o plugin pede `GetPlaybackResources` e recebe o MPD (DASH).
4. A licenca Widevine vem do mesmo endpoint com `desiredResources=Widevine2License`.

Detalhes de endpoints, cookies e riscos: [docs/plugin-notes.md](docs/plugin-notes.md).

## Estrutura

- `PrimeVideoConfig.json`: configuracao do plugin.
- `PrimeVideoScript.js`: script do plugin (esqueleto).
- `docs/plugin-notes.md`: pesquisa e limites conhecidos.
- `CONTRIBUTING.md`: regra de branches.

## Como testar (quando o Desktop estiver ligado)

1. `npx serve` na raiz do repositorio.
2. No Grayjay: Ajustes, toque varias vezes em "Version Code", abra Developer Settings, Start Server.
3. Abra `http://<ip-do-celular>:11337/dev` no computador.
4. Carregue `http://<ip-do-pc>:3000/PrimeVideoConfig.json` e clique em Load Plugin.
5. Use a aba Testing, depois Inject Plugin na aba Integration.

A reproducao Widevine precisa do app Android, ou de um build desktop com Widevine.

## Decisões do projeto

- Uso pessoal. O dono aceita o risco de violar os termos de uso do Prime Video e da Amazon.
- User-Agent: UA generico de Chrome mantido por decisao do dono. O risco esta ligado as regras de "Agentes" das Condicoes de Uso da Amazon.
- O HAR sera sanitizado antes de uso (sem cookies, tokens, IDs de conta ou aparelho).
- Publicacao no catalogo da comunidade e decisao futura, com gate na ultima fase.
- Desktop alvo: Linux, com CDM do sistema ou `--widevine-cdm-path`.
- Fora de escopo: download, cast, falsificar dispositivo ou capacidade, automatizar login, 2FA ou captcha.

## Aviso legal

Projeto nao oficial. Nao afiliado a Amazon. Prime Video e marca da Amazon. Use so com uma conta que voce possui.