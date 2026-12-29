# Changelog

## 0.2.5

- Normalize incoming direct-chat pin targets from the sender's perspective.

## 0.2.4

- Decode protobuf Long timestamps in stored JSON when recovering pin history.

## 0.2.3

- Recover validated pin observations from stored phone-originated and incoming
  protocol messages. Exclude locally generated web sends from recovery.

## 0.2.2

- Add authenticated message pin, unpin and observed-pin queries.
- Persist remote pin observations with expiration for MySQL and PostgreSQL.
- Preserve the existing archive synchronization and proxy fixes.

- Prefer decoded remote archive events and coalesce fallback snapshot reads.
- Serialize full app-state snapshot decoding and avoid redundant chat writes.
- Start the API directly to reduce process overhead.


## 0.2.1

- Build Evolution 2.3.8 from pinned source with Baileys 7.3.1.
- Persist remote archive observations and retain the proxy cancellation fix.
- Test MariaDB 11.8.9 upgrades and PostgreSQL in CI.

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
