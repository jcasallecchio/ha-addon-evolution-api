# Evolution API for Home Assistant — documentation

## English

### Current support

The packaged official image is pinned to `evoapicloud/evolution-api:v2.3.8` at manifest digest `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. The index includes Linux amd64 and arm64; this add-on currently declares only amd64 pending HAOS tests. No upstream activation system is patched. v2.4.0+ updates are blocked pending explicit owner approval.

### Database

Use a pre-created `evolution_api` database and dedicated user with schema/table migration privileges. Configure `mysql` for MySQL/MariaDB and `postgresql` for PostgreSQL. The add-on does not provision database users or databases. MariaDB 11.4.10 compatibility is unverified; no compatibility claim should be inferred from Prisma's MySQL provider. The entrypoint runs the upstream `deploy_database.sh` before `npm run start:prod`.

### Cache and storage

The default uses upstream local cache. External Redis mode needs an existing `redis://` or `rediss://` endpoint reachable from the add-on. The add-on does not run Redis. Session files in `/evolution/instances` are redirected to `/data/instances`; Supervisor backs `/data` up as add-on data.

### Manager, API, and reverse proxy

Manager: `/manager`; API: port `8080`; API authentication uses upstream `apikey` header. The API port is published for clients on the LAN. If exposing remotely, first terminate HTTPS and require authentication or source IP restrictions in Apache/Nginx. Set `server_url` to the public HTTPS origin. Ensure the reverse proxy forwards HTTP/1.1 upgrade headers for WebSocket. Ingress remains disabled until path-prefix assets, redirects, API fetches, WebSocket, authentication and QR activation are validated.

### Webhooks and Home Assistant

Configure webhook endpoints and event flags in Evolution's upstream Manager/API using a reachable HTTPS callback URL. This wrapper does not add another webhook layer or Home Assistant integration. API use from automations should store the API key in Home Assistant secrets and send it in `apikey`.

### Backup / rollback

Back up Home Assistant add-on data and the external database independently at the same maintenance point. `/data/instances` and add-on options are covered by Supervisor data backup; an external DB is not. Restore the DB and add-on data before start. A downgraded binary may not understand a newer database schema; rollback requires restoring the matching pre-upgrade database dump. End-to-end restore test is pending.

### Privacy and license

Stored WhatsApp messages/contacts may be personal data. Secure backups and network access. Baileys can result in account restrictions; use is subject to WhatsApp terms. Preserve the upstream console logo/copyright and display an administrator-visible notice that Evolution API is used, per additional upstream license conditions.

### Unverified items

HAOS boot/update/restart, Ingress, MariaDB 11.4.10 Prisma migrations, PostgreSQL integration, external Redis, backup restore, real Cloud API activation and real WhatsApp QR linking have not been tested here. CI must not use real accounts, credentials or license keys.

---

## Português brasileiro

### Suporte atual

A imagem oficial fixada é `evoapicloud/evolution-api:v2.3.8`, digest de manifesto `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. O índice tem Linux amd64 e arm64; o add-on declara somente amd64 até haver testes em HAOS. Nenhum mecanismo upstream de ativação é alterado. Atualizações 2.4.0+ ficam bloqueadas até autorização expressa do proprietário.

### Banco de dados

Crie antes o banco `evolution_api` e um usuário exclusivo com privilégios para migrations/tabelas. Use `mysql` para MySQL/MariaDB e `postgresql` para PostgreSQL. O add-on não cria banco nem usuário. MariaDB 11.4.10 ainda não foi verificado; não se deve inferir compatibilidade só por o Prisma usar o provider MySQL. O entrypoint executa o `deploy_database.sh` upstream e depois `npm run start:prod`.

### Cache e armazenamento

O padrão usa cache local upstream. O modo Redis externo requer endpoint existente `redis://` ou `rediss://`. O add-on não inicia Redis. Sessões em `/evolution/instances` são redirecionadas para `/data/instances`, incluído nos dados do add-on do Supervisor.

### Manager, API e proxy

Manager: `/manager`; API: porta `8080`; autenticação upstream pelo cabeçalho `apikey`. A porta fica acessível a clientes da rede local. Para acesso remoto, termine TLS e exija autenticação ou restrinja IPs no Apache/Nginx. Configure `server_url` com a origem HTTPS pública e encaminhe upgrade HTTP/1.1 para WebSocket. Ingress segue desabilitado até validar assets com prefixo, redirects, chamadas API, WebSocket, autenticação e QR.

### Webhooks e automações HA

Configure endpoints HTTPS e eventos no Manager/API upstream. Este empacotamento não adiciona outra camada de webhook nem integração personalizada com Home Assistant. Guarde a chave nas secrets do HA e envie-a no cabeçalho `apikey`.

### Backup e rollback

Faça backup dos dados do add-on e do banco externo, no mesmo ponto. `/data/instances` e opções entram no backup de dados do Supervisor; banco externo não. Restaure banco e dados do add-on antes de iniciar. Um binário antigo pode não aceitar schema novo; rollback exige restaurar o dump do banco correspondente à versão anterior. Teste integral de restauração pendente.

### Privacidade e licença

Mensagens e contatos podem conter dados pessoais; proteja backups e rede. Baileys pode resultar em restrição de conta e está sujeito às condições do WhatsApp. Preserve logo/créditos do console e disponibilize aviso visível a administradores de que Evolution API é utilizada, conforme condições adicionais da licença upstream.

### Itens não verificados

Inicialização/atualização/reinicialização no HAOS, Ingress, migrations Prisma no MariaDB 11.4.10, integração PostgreSQL/Redis, restauração, ativação Cloud API real e pareamento de WhatsApp real ainda não foram testados. CI jamais usa contas, credenciais ou licenças reais.
