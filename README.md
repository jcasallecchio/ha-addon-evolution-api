# Evolution API for Home Assistant

[![CI](https://github.com/jcasallecchio/ha-addon-evolution-api/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/jcasallecchio/ha-addon-evolution-api/actions/workflows/ci.yaml)
[![Latest release](https://img.shields.io/github/v/release/jcasallecchio/ha-addon-evolution-api?display_name=tag)](https://github.com/jcasallecchio/ha-addon-evolution-api/releases/latest)
![Architecture: amd64 (Docker CI)](https://img.shields.io/badge/architecture-amd64%20%28Docker%20CI%29-blue)

Unofficial community packaging of the official [Evolution API](https://github.com/evolution-foundation/evolution-api), including its upstream Manager. Independent from Evolution Foundation and the Home Assistant project.

> This repository is a packaging layer, not a fork. The initial upstream image is pinned to v2.3.8. Automatic upgrades are limited to stable 2.3.x patches/minors after CI; 2.4.0+ is blocked pending owner authorization.

## Status

Initial release **0.1.0** is public. The published image is `ghcr.io/jcasallecchio/ha-addon-evolution-api-amd64:0.1.0` (digest `sha256:f643250ac8bac323209183fb9bdd316d7cec7c6288bd03ad8fad45732fc7303a`). Only `amd64` is declared. CI passed the image build and critical-vulnerability scan, plus Manager/API authentication, MariaDB 11.4.10, PostgreSQL 16, Redis, migrations, `/data` recreation, and graceful stop with synthetic fixtures. These are Docker CI results, not HAOS homologation. The wrapper applies pinned security dependency updates to the official v2.3.8 image; the original scan and fixes are documented in [the findings log](docs/security-findings-v2.3.8.md). HAOS behavior, browser QR flow, WebSocket event delivery, and full backup/restore remain pending. Ingress is disabled.

## Install

1. In Home Assistant, open **Settings → Add-ons → Add-on Store → ⋮ → Repositories**.
2. Add `https://github.com/jcasallecchio/ha-addon-evolution-api`.
3. Install **Evolution API for Home Assistant**.
4. Configure a long random API key, CORS origins, the existing database, and `server_url` to match the URL used to open the Manager. Set up webhooks or WebSocket events if needed.
5. Start the add-on and use `http://HOME_ASSISTANT_HOST:8080/manager` on a trusted network.

[![Add this repository to Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fjcasallecchio%2Fha-addon-evolution-api)

## Configuration

The database must already exist and use a dedicated user with migration privileges. Select provider `mysql` for MySQL/MariaDB or `postgresql` for PostgreSQL. The add-on does not create databases or users; SQL setup commands for both providers and the matching add-on fields are in the [database guide](evolution_api/DOCS.md#database). CI has applied the upstream Prisma migrations against MariaDB 11.4.10 and PostgreSQL 16 containers. Validation against the target Home Assistant MariaDB add-on and HAOS remains pending. Use a host/port reachable from the add-on network.

`cache_mode: local` uses the upstream in-process cache. `cache_mode: external` enables an existing Redis URI. No Redis server is bundled.

The Manager is served by upstream at `/manager`. A stable URL and direct TCP access are used; the default Supervisor Ingress proxy path is not enabled pending browser-level validation. For public use, configure Apache/Nginx TLS termination and authentication/allowlisting before forwarding to port 8080. Do not expose the API or Manager without explicit network controls.

`websocket_enabled` and `websocket_global_events` enable upstream WebSocket events. Webhooks are opt-in: set `webhook_enabled`, a reachable HTTPS `webhook_url`, and uppercase comma-separated `webhook_events`. Both features are disabled by default. The wrapper's local proxy preserves WebSocket upgrades and handles the upstream v2.3.8 CORS behavior for browser navigation while keeping the configured origin allowlist.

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

See [English docs](evolution_api/DOCS.md), [Portuguese docs](README.pt-BR.md), and [changelog](CHANGELOG.md). CI uses synthetic fixtures only. HAOS, Ingress, browser QR linking, WebSocket event delivery, real accounts, activation, and full restore are not claimed as tested.
