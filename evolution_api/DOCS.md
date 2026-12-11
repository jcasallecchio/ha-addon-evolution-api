# Evolution API for Home Assistant — documentation

## English

### Current support

The packaged official image is pinned to `evoapicloud/evolution-api:v2.3.8` at manifest digest `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. The index includes Linux amd64 and arm64; this add-on currently declares only amd64 pending HAOS tests. No upstream activation system is patched. v2.4.0+ updates are blocked pending explicit owner approval.

The GitHub Actions integration matrix has passed on amd64 with synthetic fixtures: MariaDB 11.4.10 and PostgreSQL 16, each with upstream local cache and external Redis 7. It also verified migrations, Manager HTML, API key enforcement, `/data/instances` surviving container recreation, and graceful shutdown. These Docker results do not certify HAOS/Supervisor operation.

CI also scans the built amd64 image for critical OS/library CVEs with fixes available and checks tracked text files for common secret formats. The current Trivy gate is failing on the pinned image; findings and fixed-version data are listed in [`docs/security-findings-v2.3.8.md`](../docs/security-findings-v2.3.8.md). Release remains blocked pending owner review. This bounded scanner check is not a complete security audit.

### Database

Use a pre-created `evolution_api` database and dedicated user with schema/table migration privileges. Configure `mysql` for MySQL/MariaDB and `postgresql` for PostgreSQL. The add-on does not provision database users or databases. CI successfully applied the v2.3.8 Prisma migrations and started the API against the pinned MariaDB 11.4.10 image and PostgreSQL 16 image. Repeat validation against the target MariaDB add-on and HAOS before production use. The entrypoint runs the upstream `deploy_database.sh` before starting the API.

### Cache and storage

The default uses upstream local cache. External Redis mode needs an existing `redis://` or `rediss://` endpoint reachable from the add-on. The add-on does not run Redis. Session files in `/evolution/instances` are redirected to `/data/instances`; Supervisor backs `/data` up as add-on data.

### Manager, API, and reverse proxy

Manager: `/manager`; API: port `8080`; API authentication uses upstream `apikey` header. A small Node.js proxy listens on port 8080 and forwards HTTP plus WebSocket upgrades to the unmodified upstream API on container-local port 8081. The v2.3.8 CORS callback rejects requests with no `Origin`, including a browser's initial Manager navigation; the proxy supplies the configured `server_url` origin only when the incoming request has no Origin. Other origins remain governed by `cors_origins`. Set `server_url` to the exact scheme, host and port used to open the Manager, and list any other browser origins that need API access. The API port is published for clients on the LAN. If exposing remotely, terminate HTTPS and require authentication or source IP restrictions in Apache/Nginx. Ensure the reverse proxy forwards HTTP/1.1 upgrade headers. Ingress remains disabled until path-prefix assets, redirects, API fetches, WebSocket events and QR flow are validated in a browser.

### Webhooks and Home Assistant

Configure `websocket_enabled` and `websocket_global_events` to expose the upstream WebSocket events. Set `webhook_enabled`, a reachable HTTPS `webhook_url`, and a comma-separated `webhook_events` list using the upstream uppercase event names (for example `QRCODE_UPDATED,MESSAGES_UPSERT,CONNECTION_UPDATE`). Both are disabled by default. API use from automations should store the API key in Home Assistant secrets and send it in `apikey`.

### Backup / rollback

Back up Home Assistant add-on data and the external database independently at the same maintenance point. `/data/instances` and add-on options are covered by Supervisor data backup; an external DB is not. Restore the DB and add-on data before start. A downgraded binary may not understand a newer database schema; rollback requires restoring the matching pre-upgrade database dump. End-to-end restore test is pending.

### Privacy and license

Stored WhatsApp messages/contacts may be personal data. Secure backups and network access. Baileys can result in account restrictions; use is subject to WhatsApp terms. Preserve the upstream console logo/copyright and display an administrator-visible notice that Evolution API is used, per additional upstream license conditions.

### Unverified items

HAOS boot/update/restart, Ingress, WebSocket event delivery, real Cloud API activation, real WhatsApp QR linking and full backup/restore have not been tested here. CI must not use real accounts, credentials or license keys.

---

## Português brasileiro

### Suporte atual

A imagem oficial fixada é `evoapicloud/evolution-api:v2.3.8`, digest de manifesto `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. O índice tem Linux amd64 e arm64; o add-on declara somente amd64 até haver testes em HAOS. Nenhum mecanismo upstream de ativação é alterado. Atualizações 2.4.0+ ficam bloqueadas até autorização expressa do proprietário.

A matriz CI do GitHub passou em amd64 com dados sintéticos: MariaDB 11.4.10 e PostgreSQL 16, cada um com cache local upstream e Redis 7 externo. Também verificou migrations, HTML do Manager, autenticação por API Key, persistência de `/data/instances` após recriação e encerramento gracioso. Esses resultados em Docker não comprovam operação em HAOS/Supervisor.

O CI também verifica CVEs críticos corrigíveis em bibliotecas/sistema da imagem amd64 e formatos comuns de segredos nos arquivos versionados. O gate Trivy atual falha na imagem fixada; findings e versões corrigidas estão em [`docs/security-findings-v2.3.8.md`](../docs/security-findings-v2.3.8.md). A publicação aguarda revisão do proprietário. Essa varredura tem escopo limitado e não substitui auditoria de segurança completa.

### Banco de dados

Crie antes o banco `evolution_api` e um usuário exclusivo com privilégios para migrations/tabelas. Use `mysql` para MySQL/MariaDB e `postgresql` para PostgreSQL. O add-on não cria banco nem usuário. CI aplicou com sucesso as migrations Prisma da v2.3.8 e iniciou a API com a imagem MariaDB 11.4.10 e PostgreSQL 16 fixadas. Repita a verificação no add-on de banco e HAOS de destino antes de produção. O entrypoint executa o `deploy_database.sh` upstream antes de iniciar a API.

### Cache e armazenamento

O padrão usa cache local upstream. O modo Redis externo requer endpoint existente `redis://` ou `rediss://`. O add-on não inicia Redis. Sessões em `/evolution/instances` são redirecionadas para `/data/instances`, incluído nos dados do add-on do Supervisor.

### Manager, API e proxy

Manager: `/manager`; API: porta `8080`; autenticação upstream pelo cabeçalho `apikey`. Um proxy Node.js pequeno escuta na porta 8080 e encaminha HTTP e upgrades WebSocket para a API upstream sem modificações na porta interna 8081. O callback CORS da v2.3.8 rejeita requisições sem `Origin`, incluindo a navegação inicial do navegador ao Manager; o proxy adiciona a origem configurada em `server_url` somente quando o cabeçalho não existe. As demais origens seguem limitadas por `cors_origins`. Configure `server_url` com esquema, host e porta usados para abrir o Manager e liste outras origens que precisam acessar a API. Para acesso remoto, termine TLS e exija autenticação ou restrinja IPs no Apache/Nginx. Encaminhe upgrades HTTP/1.1. Ingress segue desabilitado até validar assets com prefixo, redirects, chamadas API, eventos WebSocket e QR em navegador.

### Webhooks e automações HA

Configure `websocket_enabled` e `websocket_global_events` para habilitar eventos WebSocket upstream. Defina `webhook_enabled`, uma `webhook_url` HTTPS acessível e uma lista `webhook_events` separada por vírgulas, usando nomes upstream em maiúsculas (por exemplo `QRCODE_UPDATED,MESSAGES_UPSERT,CONNECTION_UPDATE`). Ambos ficam desabilitados por padrão. Em automações, guarde a API Key nas secrets do HA e envie-a no cabeçalho `apikey`.

### Backup e rollback

Faça backup dos dados do add-on e do banco externo, no mesmo ponto. `/data/instances` e opções entram no backup de dados do Supervisor; banco externo não. Restaure banco e dados do add-on antes de iniciar. Um binário antigo pode não aceitar schema novo; rollback exige restaurar o dump do banco correspondente à versão anterior. Teste integral de restauração pendente.

### Privacidade e licença

Mensagens e contatos podem conter dados pessoais; proteja backups e rede. Baileys pode resultar em restrição de conta e está sujeito às condições do WhatsApp. Preserve logo/créditos do console e disponibilize aviso visível a administradores de que Evolution API é utilizada, conforme condições adicionais da licença upstream.

### Itens não verificados

Inicialização/atualização/reinicialização no HAOS, Ingress, entrega de eventos WebSocket, ativação Cloud API real, pareamento real de WhatsApp e backup/restauração completos ainda não foram testados. CI jamais usa contas, credenciais ou licenças reais.
