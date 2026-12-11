# Evolution API for Home Assistant — documentation

## English

### Current support

The wrapper starts from the official `evoapicloud/evolution-api:v2.3.8` image pinned at manifest digest `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. To remediate confirmed critical dependencies without changing Evolution API source, the build upgrades Baileys to `7.0.0-rc12` and carries forward the v2.3.8 status stanza handler, pins fixed transitive npm package versions, upgrades Alpine FFmpeg to `8.1.4-r0`, and prunes development-only packages. Npm install scripts are strictly allowlisted by exact package version; the telemetry script and unused development compiler scripts are denied. Exact npm integrity values and overrides are recorded in [`upstream.lock`](../upstream.lock); the patched GHCR image will have its own digest at release. The index includes Linux amd64 and arm64; this add-on currently declares only amd64 pending HAOS tests. No upstream activation system is patched. v2.4.0+ updates are blocked pending explicit owner approval.

The GitHub Actions integration matrix has passed on amd64 with synthetic fixtures: MariaDB 11.4.10 and PostgreSQL 16, each with upstream local cache and external Redis 7. It also verified migrations, Manager HTML, API key enforcement, `/data/instances` surviving container recreation, and graceful shutdown. These Docker results do not certify HAOS/Supervisor operation.

CI scans the final amd64 image for critical OS/library CVEs with fixes available and checks tracked text files for common secret formats. An initial scan found fixed critical issues in upstream dependencies; the wrapper now applies the pinned remediation listed in [`upstream.lock`](../upstream.lock). The current patched-image scan must pass before release. The initial package findings and details are preserved in [`docs/security-findings-v2.3.8.md`](../docs/security-findings-v2.3.8.md). This bounded scanner check is not a complete security audit.

### Database

Create the database and a dedicated application user before starting the add-on. The add-on does not install, configure, or create database users/databases. The entrypoint runs the upstream `deploy_database.sh`, which applies the upstream migrations at startup. Use a strong password and do not commit it or paste it into public logs.

#### MySQL / MariaDB

Run this as a MariaDB/MySQL administrator. Replace the password placeholder with the same strong password in both statements. Avoid a single quote in the password, or escape it using the SQL engine's quoting rules.

```sql
CREATE DATABASE IF NOT EXISTS evolution_api
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'evolution_api'@'%'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';
ALTER USER 'evolution_api'@'%'
  IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';

GRANT ALL PRIVILEGES ON evolution_api.*
  TO 'evolution_api'@'%';
```

The grant is limited to this database and allows the upstream Prisma migrations to manage its schema. `%` permits connections from the add-on network; where the database network is fixed and its client host is known, replace `%` with that host. `FLUSH PRIVILEGES` is not required after `CREATE USER`, `ALTER USER`, or `GRANT`.

#### PostgreSQL

Run the first block in `psql` as a PostgreSQL administrator. `CREATE DATABASE` must be executed outside a transaction. Replace the password placeholder with a strong password.

```sql
CREATE ROLE evolution_api LOGIN PASSWORD 'REPLACE_WITH_A_STRONG_PASSWORD';
CREATE DATABASE evolution_api OWNER evolution_api ENCODING 'UTF8';
```

Connect to the new database (`\\connect evolution_api` in `psql`), then create the schema used by the add-on's Prisma connection URL and grant ownership:

```sql
CREATE SCHEMA IF NOT EXISTS evolution_api AUTHORIZATION evolution_api;
ALTER SCHEMA evolution_api OWNER TO evolution_api;
GRANT ALL PRIVILEGES ON SCHEMA evolution_api TO evolution_api;
```

If the role or database already exists, do not rerun the creation statements blindly. Set the role password with `ALTER ROLE evolution_api WITH LOGIN PASSWORD 'REPLACE_WITH_A_STRONG_PASSWORD';`, make the role owner of the database (`ALTER DATABASE evolution_api OWNER TO evolution_api;`), then run the schema statements while connected to that database. For a populated database, review existing object ownership/privileges before changing them.

#### Add-on settings

Set `database_provider` to `mysql` for MySQL/MariaDB or `postgresql` for PostgreSQL. Then set `database_host`, `database_port`, `database_name` (`evolution_api`), `database_user` (`evolution_api`), and `database_password` to the values created above. The host must be reachable from the add-on container; for the standard Home Assistant MariaDB add-on it is commonly `core-mariadb`, but confirm the actual add-on hostname in your installation. The add-on does not create or modify the external database. CI successfully applied the v2.3.8 Prisma migrations and started the API against MariaDB 11.4.10 and PostgreSQL 16 containers. Repeat validation against the target database add-on and HAOS before production use.

### Cache and storage

The default uses upstream local cache. External Redis mode needs an existing `redis://` or `rediss://` endpoint reachable from the add-on. The add-on does not run Redis. Session files in `/evolution/instances` are redirected to `/data/instances`; Supervisor backs `/data` up as add-on data.

### Manager, API, and reverse proxy

Manager: `/manager`; API: port `8080`; API authentication uses upstream `apikey` header. A small Node.js proxy listens on port 8080 and forwards HTTP plus WebSocket upgrades to the unmodified upstream API on container-local port 8081. The v2.3.8 CORS callback rejects requests with no `Origin`, including a browser's initial Manager navigation; the proxy supplies the configured `server_url` origin only when the incoming request has no Origin. Other origins remain governed by `cors_origins`. Set `server_url` to the exact scheme, host and port used to open the Manager, and list any other browser origins that need API access. The API port is published for clients on the LAN. If exposing remotely, terminate HTTPS and require authentication or source IP restrictions in Apache/Nginx. Ensure the reverse proxy forwards HTTP/1.1 upgrade headers. Ingress remains disabled until path-prefix assets, redirects, API fetches, WebSocket events and QR flow are validated in a browser.

Use the root hostname (no URL subpath), because Ingress/subpath behavior is unverified. Example Nginx server block (put the `map` in the `http` context and replace the backend and certificate paths):

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name evolution.example.invalid;
    ssl_certificate     /etc/letsencrypt/live/evolution.example.invalid/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/evolution.example.invalid/privkey.pem;

    auth_basic "Evolution API";
    auth_basic_user_file /etc/nginx/evolution.htpasswd;

    location / {
        proxy_pass http://HOME_ASSISTANT_HOST:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
}
```

For Apache 2.4.47 or later, enable `mod_proxy`, `mod_proxy_http`, `mod_ssl`, and `mod_auth_basic`, then use a TLS virtual host with an `AuthType Basic` / `Require valid-user` rule and `ProxyPass / http://HOME_ASSISTANT_HOST:8080/ upgrade=websocket` plus matching `ProxyPassReverse`. Protect the password file and use HTTPS. Apache's `upgrade=websocket` support is documented for 2.4.47+; older versions need their WebSocket proxy module configuration. [Apache proxy documentation](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html).

### Webhooks and Home Assistant

Configure `websocket_enabled` and `websocket_global_events` to expose the upstream WebSocket events. Set `webhook_enabled`, a reachable HTTPS `webhook_url`, and a comma-separated `webhook_events` list using the upstream uppercase event names (for example `QRCODE_UPDATED,MESSAGES_UPSERT,CONNECTION_UPDATE`). Both are disabled by default. API use from automations should store the API key in Home Assistant secrets and send it in `apikey`.

### Backup / rollback

Back up Home Assistant add-on data and the external database independently at the same maintenance point. `/data/instances` and add-on options are covered by Supervisor data backup; an external DB is not. Stop the add-on, take a Home Assistant backup, and dump the database. For MySQL/MariaDB use `mysqldump --single-transaction --routines --triggers -h DB_HOST -P DB_PORT -u BACKUP_USER -p evolution_api > evolution_api.sql`; for PostgreSQL use `pg_dump -Fc -h DB_HOST -p DB_PORT -U BACKUP_USER -d evolution_api -f evolution_api.dump`. Enter passwords at the prompt or through a protected client credential file; never put them in shell history or commit them. Restore the database and the Home Assistant add-on data backup before starting the add-on. Restore MySQL/MariaDB with `mysql -h DB_HOST -P DB_PORT -u RESTORE_USER -p evolution_api < evolution_api.sql`, or PostgreSQL with `pg_restore --clean --if-exists -h DB_HOST -p DB_PORT -U RESTORE_USER -d evolution_api evolution_api.dump` against a pre-created empty database. A downgraded binary may not understand a newer database schema; rollback requires restoring the matching pre-upgrade database dump and add-on backup as a pair. End-to-end restore test is pending.

### Privacy and license

Stored WhatsApp messages/contacts may be personal data. Secure backups and network access. Baileys can result in account restrictions; use is subject to WhatsApp terms. Preserve the upstream console logo/copyright and display an administrator-visible notice that Evolution API is used, per additional upstream license conditions.

### Unverified items

HAOS boot/update/restart, Ingress, WebSocket event delivery, real Cloud API activation, real WhatsApp QR linking and full backup/restore have not been tested here. CI must not use real accounts, credentials or license keys.

---

## Português brasileiro

### Suporte atual

O wrapper parte da imagem oficial `evoapicloud/evolution-api:v2.3.8`, fixada pelo digest de manifesto `sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`. Para corrigir dependências críticas confirmadas sem alterar o código-fonte Evolution API, o build atualiza Baileys para `7.0.0-rc12` e preserva o handler de status da v2.3.8, fixa versões corrigidas de dependências npm, atualiza FFmpeg Alpine para `8.1.4-r0` e remove dependências exclusivas de desenvolvimento. Os scripts de instalação npm têm allowlist estrita por versão; scripts de telemetria e compiladores dev não utilizados são negados. Integridades npm e versões estão registradas em [`upstream.lock`](../upstream.lock); a imagem GHCR empacotada terá seu próprio digest na release. O índice upstream inclui amd64 e arm64; o add-on declara somente amd64 até homologação HAOS. Nenhum mecanismo de ativação upstream é alterado. Atualizações 2.4.0+ ficam bloqueadas até autorização expressa do proprietário.

A matriz CI do GitHub passou em amd64 com dados sintéticos: MariaDB 11.4.10 e PostgreSQL 16, cada um com cache local upstream e Redis 7 externo. Também verificou migrations, HTML do Manager, autenticação por API Key, persistência de `/data/instances` após recriação e encerramento gracioso. Esses resultados em Docker não comprovam operação em HAOS/Supervisor.

O CI também verifica CVEs críticos corrigíveis em bibliotecas/sistema da imagem amd64 e formatos comuns de segredos nos arquivos versionados. O gate Trivy atual falha na imagem fixada; findings e versões corrigidas estão em [`docs/security-findings-v2.3.8.md`](../docs/security-findings-v2.3.8.md). A publicação aguarda revisão do proprietário. Essa varredura tem escopo limitado e não substitui auditoria de segurança completa.

### Banco de dados

Crie o banco e um usuário exclusivo antes de iniciar o add-on. Ele não instala nem cria usuários/bancos. Na inicialização, o entrypoint executa o `deploy_database.sh` upstream, que aplica as migrations oficiais. Use uma senha forte e não a publique em logs, issues ou no repositório.

#### MySQL / MariaDB

Execute como administrador do MariaDB/MySQL. Substitua o marcador pela mesma senha forte nos dois comandos. Evite apóstrofo na senha ou escape-o conforme as regras do banco.

```sql
CREATE DATABASE IF NOT EXISTS evolution_api
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'evolution_api'@'%'
  IDENTIFIED BY 'SUBSTITUA_POR_UMA_SENHA_FORTE';
ALTER USER 'evolution_api'@'%'
  IDENTIFIED BY 'SUBSTITUA_POR_UMA_SENHA_FORTE';

GRANT ALL PRIVILEGES ON evolution_api.*
  TO 'evolution_api'@'%';
```

A permissão fica restrita a esse banco e permite que as migrations Prisma oficiais gerenciem o schema. `%` permite conexões vindas da rede dos add-ons; se a rede for fixa e o host cliente do add-on for conhecido, substitua `%` por esse host. `FLUSH PRIVILEGES` não é necessário após `CREATE USER`, `ALTER USER` ou `GRANT`.

#### PostgreSQL

Execute o primeiro bloco no `psql` como administrador. `CREATE DATABASE` deve ser executado fora de uma transação. Substitua o marcador por uma senha forte.

```sql
CREATE ROLE evolution_api LOGIN PASSWORD 'SUBSTITUA_POR_UMA_SENHA_FORTE';
CREATE DATABASE evolution_api OWNER evolution_api ENCODING 'UTF8';
```

Conecte-se ao banco recém-criado (`\\connect evolution_api` no `psql`) e crie o schema utilizado pela URL Prisma do add-on, atribuindo sua propriedade ao usuário:

```sql
CREATE SCHEMA IF NOT EXISTS evolution_api AUTHORIZATION evolution_api;
ALTER SCHEMA evolution_api OWNER TO evolution_api;
GRANT ALL PRIVILEGES ON SCHEMA evolution_api TO evolution_api;
```

Se o usuário ou banco já existir, não execute os comandos de criação sem verificar o estado atual. Altere a senha com `ALTER ROLE evolution_api WITH LOGIN PASSWORD 'SUBSTITUA_POR_UMA_SENHA_FORTE';`, atribua o banco ao usuário (`ALTER DATABASE evolution_api OWNER TO evolution_api;`) e execute os comandos de schema conectado a esse banco. Em banco com dados existentes, revise propriedade e permissões dos objetos antes de alterá-las.

#### Configuração no add-on

Defina `database_provider` como `mysql` para MySQL/MariaDB ou `postgresql` para PostgreSQL. Preencha `database_host`, `database_port`, `database_name` (`evolution_api`), `database_user` (`evolution_api`) e `database_password` com os dados criados. O host precisa ser acessível pelo container do add-on; no add-on MariaDB padrão do Home Assistant, costuma ser `core-mariadb`, mas confirme o hostname real da sua instalação. O add-on não cria nem modifica o banco externo. O CI aplicou as migrations Prisma da v2.3.8 e iniciou a API em containers MariaDB 11.4.10 e PostgreSQL 16; ainda é necessário validar no add-on de banco e no HAOS de destino antes de usar em produção.

### Cache e armazenamento

O padrão usa cache local upstream. O modo Redis externo requer endpoint existente `redis://` ou `rediss://`. O add-on não inicia Redis. Sessões em `/evolution/instances` são redirecionadas para `/data/instances`, incluído nos dados do add-on do Supervisor.

### Manager, API e proxy

Manager: `/manager`; API: porta `8080`; autenticação upstream pelo cabeçalho `apikey`. Um proxy Node.js pequeno escuta na porta 8080 e encaminha HTTP e upgrades WebSocket para a API upstream sem modificações na porta interna 8081. O callback CORS da v2.3.8 rejeita requisições sem `Origin`, incluindo a navegação inicial do navegador ao Manager; o proxy adiciona a origem configurada em `server_url` somente quando o cabeçalho não existe. As demais origens seguem limitadas por `cors_origins`. Configure `server_url` com esquema, host e porta usados para abrir o Manager e liste outras origens que precisam acessar a API. Para acesso remoto, termine TLS e exija autenticação ou restrinja IPs no Apache/Nginx. Encaminhe upgrades HTTP/1.1. Ingress segue desabilitado até validar assets com prefixo, redirects, chamadas API, eventos WebSocket e QR em navegador.

Use o hostname na raiz (sem subcaminho), pois Ingress/subcaminhos não foram homologados. O exemplo Nginx acima encaminha HTTP e WebSocket, usa TLS e autenticação básica; coloque o `map` no contexto `http`, substitua host/certificados e proteja o arquivo de senhas. No Apache 2.4.47 ou superior, habilite `mod_proxy`, `mod_proxy_http`, `mod_ssl` e `mod_auth_basic`; use VirtualHost TLS com `AuthType Basic` / `Require valid-user`, além de `ProxyPass / http://HOME_ASSISTANT_HOST:8080/ upgrade=websocket` e `ProxyPassReverse` correspondente. Proteja o arquivo de senhas e use HTTPS. O parâmetro `upgrade=websocket` está documentado para Apache 2.4.47+; versões anteriores exigem configuração do módulo proxy WebSocket. [Documentação do proxy Apache](https://httpd.apache.org/docs/2.4/mod/mod_proxy.html).

### Webhooks e automações HA

Configure `websocket_enabled` e `websocket_global_events` para habilitar eventos WebSocket upstream. Defina `webhook_enabled`, uma `webhook_url` HTTPS acessível e uma lista `webhook_events` separada por vírgulas, usando nomes upstream em maiúsculas (por exemplo `QRCODE_UPDATED,MESSAGES_UPSERT,CONNECTION_UPDATE`). Ambos ficam desabilitados por padrão. Em automações, guarde a API Key nas secrets do HA e envie-a no cabeçalho `apikey`.

### Backup e rollback

Faça backup dos dados do add-on e do banco externo no mesmo ponto. Pare o add-on, faça um backup do Home Assistant e exporte o banco. Para MySQL/MariaDB: `mysqldump --single-transaction --routines --triggers -h DB_HOST -P DB_PORT -u BACKUP_USER -p evolution_api > evolution_api.sql`. Para PostgreSQL: `pg_dump -Fc -h DB_HOST -p DB_PORT -U BACKUP_USER -d evolution_api -f evolution_api.dump`. Digite senhas no prompt ou use arquivo de credenciais protegido; não as coloque no histórico do shell nem no repositório. O backup de dados do Supervisor inclui `/data/instances` e opções, mas não o banco externo. Restaure o banco e o backup de dados do add-on antes de iniciar. Para MySQL/MariaDB: `mysql -h DB_HOST -P DB_PORT -u RESTORE_USER -p evolution_api < evolution_api.sql`. Para PostgreSQL, restaure em um banco vazio previamente criado: `pg_restore --clean --if-exists -h DB_HOST -p DB_PORT -U RESTORE_USER -d evolution_api evolution_api.dump`. Um binário antigo pode não aceitar schema novo; rollback exige restaurar juntos o dump pré-atualização e o backup do add-on correspondente. Teste integral de restauração pendente.

### Privacidade e licença

Mensagens e contatos podem conter dados pessoais; proteja backups e rede. Baileys pode resultar em restrição de conta e está sujeito às condições do WhatsApp. Preserve logo/créditos do console e disponibilize aviso visível a administradores de que Evolution API é utilizada, conforme condições adicionais da licença upstream.

### Itens não verificados

Inicialização/atualização/reinicialização no HAOS, Ingress, entrega de eventos WebSocket, ativação Cloud API real, pareamento real de WhatsApp e backup/restauração completos ainda não foram testados. CI jamais usa contas, credenciais ou licenças reais.
