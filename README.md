# Evolution API for Home Assistant

Unofficial community packaging of the official [Evolution API](https://github.com/evolution-foundation/evolution-api), including its upstream Manager. Independent from Evolution Foundation and the Home Assistant project.

> This repository is a packaging layer, not a fork. The initial upstream image is pinned to v2.3.8. Automatic upgrades are limited to stable 2.3.x patches/minors after CI; 2.4.0+ is blocked pending owner authorization.

## Status

Pre-release MVP. Only `amd64` is declared. The upstream image has an arm64 manifest, but this add-on has not been homologated on HAOS arm64. Direct Manager access is provided on port 8080. Ingress is not advertised because it has not been validated against Manager assets, API requests, WebSocket and QR flow. MariaDB 11.4.10 and full HAOS backup/restore are not yet homologated.

## Install

1. In Home Assistant, open **Settings → Add-ons → Add-on Store → ⋮ → Repositories**.
2. Add `https://github.com/jcasallecchio/ha-addon-evolution-api`.
3. Install **Evolution API for Home Assistant**.
4. Configure a long random API key, allowed CORS origins, database connection, and public URL only if one is configured behind HTTPS.
5. Start the add-on and use `http://HOME_ASSISTANT_HOST:8080/manager` on a trusted network.

[![Open your Home Assistant instance and show the add-on store](https://my.home-assistant.io/badges/supervisor_addon_store.svg)](https://my.home-assistant.io/redirect/supervisor_addon_store/)

The repository button above opens the store; add this repository manually as listed above.

## Configuration

The database must already exist and use a dedicated, least-privilege user. For MariaDB/MySQL, select provider `mysql`; MariaDB 11.4.10 compatibility is pending upstream Prisma migration testing. PostgreSQL is the alternate provider. Use a reachable host/port from the add-on network; no database is installed or modified by this add-on.

`cache_mode: local` uses the upstream in-process cache. `cache_mode: external` enables an existing Redis URI. No Redis server is bundled.

The Manager is served by upstream at `/manager`. A stable URL and direct TCP access are used; the default Supervisor Ingress proxy path is not enabled pending browser-level validation. For public use, configure Apache/Nginx TLS termination and authentication/allowlisting before forwarding to port 8080. Do not expose the API or Manager without explicit network controls.

## API example

```sh
curl -H 'apikey: YOUR_CONFIGURED_API_KEY' http://HOME_ASSISTANT_HOST:8080/instance/fetchInstances
```

Consult the version-matched [upstream docs](https://github.com/evolution-foundation/docs-evolution) for endpoints, Baileys and Cloud API behavior.

## Backups and recovery

Home Assistant add-on backups include `/data` (including local instance/session files and add-on options). An external PostgreSQL/MySQL database is not included and must be backed up separately with the database vendor's tooling. Keep the database backup and add-on backup from the same maintenance point. Restore both before starting the add-on. Do not downgrade over a database schema migrated by a newer Evolution API version; restore a matching database backup first. This procedure has not yet been validated end-to-end on HAOS.

## Security and privacy

Messages, contacts, and session data may contain personal information. Restrict access, encrypt backups, rotate credentials, and limit logs. Baileys is an unofficial WhatsApp Web integration and WhatsApp may restrict accounts using it. Cloud API usage remains subject to Meta's official requirements. The upstream license has additional conditions: retain the Manager's logo/copyright and notify system administrators in project documentation/settings that Evolution API is used.

## Upstream and licensing

Upstream: [Evolution API v2.3.8 release](https://github.com/evolution-foundation/evolution-api/releases/tag/v2.3.8). See [upstream LICENSE](https://github.com/evolution-foundation/evolution-api/blob/v2.3.8/LICENSE). The upstream image and manager assets are redistributed without modification. This packaging is MIT licensed.

## Tests and limitations

See [English docs](evolution_api/DOCS.md), [Portuguese docs](README.pt-BR.md), and [changelog](CHANGELOG.md). CI covers static checks, configuration tests, amd64 image build, and synthetic MariaDB/PostgreSQL/Redis integration runs; MariaDB 11.4.10, HAOS ingress, real activation, real WhatsApp accounts and full restore remain unverified.
