# Contributing

Contributions must keep the Evolution API upstream image unmodified and preserve its licensing notices. Use synthetic data only. Do not submit secrets, WhatsApp account data, real QR codes, license keys, or personal server configuration.

Run `python -m unittest discover -s tests` and `bash -n evolution_api/rootfs/etc/cont-init.d/00-evolution evolution_api/rootfs/etc/services.d/evolution/run` before opening a PR. Integration coverage requiring Home Assistant OS, real activation, or an account is tracked separately and must never use personal credentials in public CI.
