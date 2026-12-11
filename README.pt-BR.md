# Evolution API para Home Assistant

[![CI](https://github.com/jcasallecchio/ha-addon-evolution-api/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/jcasallecchio/ha-addon-evolution-api/actions/workflows/ci.yaml)
[![Última release](https://img.shields.io/github/v/release/jcasallecchio/ha-addon-evolution-api?display_name=tag)](https://github.com/jcasallecchio/ha-addon-evolution-api/releases/latest)
![Arquitetura: amd64 (Docker CI)](https://img.shields.io/badge/architecture-amd64%20%28Docker%20CI%29-blue)

Empacotamento comunitário não oficial da [Evolution API oficial](https://github.com/evolution-foundation/evolution-api), incluindo o Manager upstream. Projeto independente, sem vínculo com Evolution Foundation ou Home Assistant.

> Este repositório é uma camada de empacotamento, não um fork. A imagem inicial é fixada na v2.3.8. Atualizações automáticas ficam limitadas à linha estável 2.3.x e dependem do CI; versões 2.4.0 ou superiores ficam bloqueadas até autorização do proprietário.

## Situação

A versão inicial **0.1.0** está publicada. A imagem pública é `ghcr.io/jcasallecchio/ha-addon-evolution-api-amd64:0.1.0` (digest `sha256:f643250ac8bac323209183fb9bdd316d7cec7c6288bd03ad8fad45732fc7303a`). Apenas `amd64` está declarado. O CI aprovou build e scan de vulnerabilidades críticas, além dos testes de autenticação Manager/API, MariaDB 11.4.10, PostgreSQL 16, Redis, migrations, recriação de `/data` e encerramento gracioso com dados sintéticos. Esses resultados são de Docker CI, não homologação em HAOS. O wrapper aplica atualizações de segurança fixadas à imagem oficial v2.3.8; o scan original e as correções estão no [registro de findings](docs/security-findings-v2.3.8.md). HAOS, QR no navegador, eventos WebSocket e backup/restauração completos seguem pendentes. Ingress fica desabilitado.

## Instalação

1. No Home Assistant, abra **Configurações → Complementos → Loja de Complementos → ⋮ → Repositórios**.
2. Adicione `https://github.com/jcasallecchio/ha-addon-evolution-api`.
3. Instale **Evolution API for Home Assistant**.
4. Configure uma chave de API aleatória e forte, as origens CORS, o banco existente e `server_url` igual à URL que usará para abrir o Manager. Habilite webhooks ou WebSocket se precisar.
5. Inicie o add-on e acesse `http://HOST_DO_HOME_ASSISTANT:8080/manager` em uma rede confiável.

[![Adicionar este repositório ao Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fjcasallecchio%2Fha-addon-evolution-api)

## Configuração

O banco precisa existir previamente, com usuário exclusivo e privilégios para as migrations. Para MariaDB/MySQL, selecione `mysql`; para PostgreSQL, `postgresql`. O add-on não cria o banco nem o usuário; os comandos SQL para os dois provedores e os campos de configuração estão na [documentação de banco de dados](evolution_api/DOCS.md#banco-de-dados). O CI aplicou as migrations em containers MariaDB 11.4.10 e PostgreSQL 16; ainda falta validar no add-on MariaDB e no HAOS de destino. Informe host e porta acessíveis pela rede de add-ons.

`cache_mode: local` usa o cache em processo do upstream. `cache_mode: external` habilita um URI Redis existente. O add-on não inclui servidor Redis.

O Manager upstream fica em `/manager`. O acesso é direto; o proxy Ingress do Supervisor não foi habilitado por falta de validação do caminho base. Para uso remoto, configure TLS e autenticação ou lista de IPs no Apache/Nginx antes de encaminhar para a porta 8080. Não exponha Manager/API sem controles explícitos.

`websocket_enabled` e `websocket_global_events` habilitam eventos WebSocket upstream. Webhooks são opcionais: configure `webhook_enabled`, uma `webhook_url` HTTPS acessível e `webhook_events` com nomes em maiúsculas separados por vírgulas. Ambos ficam desabilitados por padrão. O proxy local preserva upgrades WebSocket e trata o comportamento CORS da v2.3.8 ao abrir o Manager, mantendo a lista de origens configurada.

## Exemplo de API

```sh
curl -H 'apikey: SUA_CHAVE_CONFIGURADA' http://HOST_DO_HOME_ASSISTANT:8080/instance/fetchInstances
```

Consulte a [documentação upstream](https://github.com/evolution-foundation/docs-evolution) correspondente à versão.

## Backup e recuperação

O backup do Home Assistant inclui `/data`, com arquivos locais de instância/sessão e opções do add-on. O banco externo PostgreSQL/MySQL não é incluído; faça backup com as ferramentas do próprio banco. Preserve backups do add-on e do banco do mesmo momento. Restaure ambos antes de iniciar. Não faça downgrade sobre schema migrado por versão mais nova; restaure antes um backup compatível do banco. Esse procedimento ainda não foi validado de ponta a ponta no HAOS.

## Segurança e privacidade

Mensagens, contatos e sessões podem conter dados pessoais. Restrinja acesso, proteja backups e limite logs. Baileys é uma integração não oficial via WhatsApp Web e o WhatsApp pode restringir contas que a utilizem. O uso da Cloud API segue os requisitos oficiais da Meta. A licença upstream tem condições adicionais: preserve logo/créditos do Manager e informe administradores, na documentação/configurações, que o sistema utiliza Evolution API.

## Upstream, licença e limitações

Versão inicial: [Evolution API v2.3.8](https://github.com/evolution-foundation/evolution-api/releases/tag/v2.3.8). Consulte a [licença upstream](https://github.com/evolution-foundation/evolution-api/blob/v2.3.8/LICENSE). A imagem e os assets do Manager são redistribuídos sem modificação. O empacotamento próprio usa MIT. Consulte [documentação em inglês](evolution_api/DOCS.md) e [changelog](CHANGELOG.md).
