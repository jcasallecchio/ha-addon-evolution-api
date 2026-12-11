# Changelog do add-on

## 0.1.0

- Primeiro empacotamento da Evolution API upstream v2.3.8.
- Sessões encaminhadas a `/data/instances`.
- Sem Redis embutido; cache local por padrão ou Redis externo opcional.
- Manager/API, migrations MariaDB 11.4.10 e PostgreSQL 16 testados em CI com dados sintéticos.
- Proxy local contorna a rejeição CORS de requisições sem `Origin`; eventos webhook e WebSocket configuráveis.
- CI inclui varredura Trivy para CVEs críticos e formatos comuns de segredos.
- Ingress desabilitado até homologação.
