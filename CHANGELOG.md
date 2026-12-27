# Changelog

## 0.1.3

- Preserve the provenance of archive observations from Baileys app-state.
- Ignore inferred archive flags and await conversation persistence in event order.

## 0.1.2

- Persist and expose optional archive observations through findChats.

## 0.1.1

- Handle cancelled HTTP responses without crashing the internal proxy.
- Cover concurrent cancellations, upstream failures and WebSocket upgrades in CI.
- Evolution API remains pinned to v2.3.8.

## 0.1.0 - 2026-12-10

- Initial packaging for Evolution API v2.3.8.
- Upstream image pinned by multi-architecture manifest digest.
- Direct Manager/API integration verified in CI with synthetic MariaDB 11.4.10 and PostgreSQL 16 fixtures.
- Added a local CORS compatibility proxy plus configurable webhook and WebSocket settings.
- Added pinned Trivy critical-CVE scanning and tracked-file secret-format checks to CI.
- Applied pinned security updates for Baileys, XML/protobuf/network dependencies, and Alpine FFmpeg; removed development-only packages from the runtime image.
- Automated upstream monitor restricted to the 2.3.x line.
- HAOS, Ingress, browser QR flow, WebSocket delivery, and complete backup/restore remain unhomologated.
