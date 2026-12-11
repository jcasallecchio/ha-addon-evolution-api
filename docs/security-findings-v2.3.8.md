# Baseline Trivy findings for Evolution API v2.3.8

This report records the scan of the unmodified pinned upstream image before packaging-layer remediations. The add-on now refreshes the affected runtime packages, removes development-only packages, and reruns Trivy against the final image. Publication remains gated on that final scan passing; no finding is silently suppressed.

Scan date: 2026-12-11. Image: `evoapicloud/evolution-api@sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3`, plus the Home Assistant wrapper. Scanner: Trivy, OS and library scanners, `CRITICAL`, fixed versions only.

The amd64 image build gate reported critical findings. The summary below preserves Trivy's detected package/version data; it is not an exploitability assessment.

| Component detected | Installed version | Finding | Fixed version reported by Trivy |
| --- | --- | --- | --- |
| FFmpeg / Alpine subpackages | `8.1.3-r0` | [CVE-2026-135736](https://nvd.nist.gov/vuln/detail/CVE-2026-135736) | `8.1.4-r0` |
| Baileys | `7.0.0-rc.9` | [CVE-2026-48063](https://nvd.nist.gov/vuln/detail/CVE-2026-48063) | `7.0.0-rc.12` / `6.7.22` |
| cross-spawn | `7.0.6` | [CVE-2026-137199](https://nvd.nist.gov/vuln/detail/CVE-2026-137199) | `7.1.0` / `6.0.7` |
| fast-xml-parser | `4.5.3`, `5.2.5` | [CVE-2026-25896](https://nvd.nist.gov/vuln/detail/CVE-2026-25896) | `4.5.4` / `5.3.5` |
| protobufjs | `6.8.8`, `7.5.4` | [CVE-2026-41242](https://nvd.nist.gov/vuln/detail/CVE-2026-41242) | `6.11.6` / `7.5.5` / `8.0.1` |
| proxy-addr | `2.0.7` | [CVE-2026-90711](https://nvd.nist.gov/vuln/detail/CVE-2026-90711) | `2.0.8` |
| esbuild Go binary | Go stdlib `v1.23.12` | [CVE-2025-68121](https://nvd.nist.gov/vuln/detail/CVE-2025-68121) | `1.24.13`, `1.25.7`, `1.26.0-rc.3` |

Trivy counted split FFmpeg subpackages separately. The CI run reported 8 critical OS package entries, 7 Node package entries, and 1 Go standard-library entry. Some Node findings cover multiple installed versions; the table groups them by CVE.

The remediation retains Evolution API source v2.3.8 and does not change its source or licensing/activation behavior. It updates only the listed package versions and preserves the upstream status-stanza patch when upgrading Baileys. The final wrapper image is scanned with the same critical severity gate. Any remaining critical finding keeps publication blocked. No GHCR release image has been published yet.

The integration matrix (database migrations, Manager HTML, API-key enforcement, persistence marker, and graceful shutdown) passed separately. It does not override this failed security gate or certify HAOS.
