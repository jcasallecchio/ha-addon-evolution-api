# Security policy

Please report vulnerabilities privately using GitHub's Security Advisories for this repository. Do not include API keys, passwords, QR codes, WhatsApp identifiers, message content, database dumps, or personal URLs in public issues.

The add-on runs without privileged mode, Docker socket access, host networking, or Home Assistant configuration access. It exposes the API only on the configured add-on port; protect remote access with HTTPS and an authenticated reverse proxy.
