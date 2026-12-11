# Evolution API para Home Assistant

Empacotamento comunitário não oficial da [Evolution API oficial](https://github.com/evolution-foundation/evolution-api), incluindo o Manager upstream. Projeto independente, sem vínculo com Evolution Foundation ou Home Assistant.

> Este repositório é uma camada de empacotamento, não um fork. A imagem inicial é fixada na v2.3.8. Atualizações automáticas ficam limitadas à linha estável 2.3.x e dependem do CI; versões 2.4.0 ou superiores ficam bloqueadas até autorização do proprietário.

## Situação

MVP pré-lançamento. Apenas `amd64` está declarado. A imagem upstream contém manifesto arm64, mas o add-on ainda não foi homologado em HAOS arm64. O Manager é acessado diretamente pela porta 8080. O Ingress não é anunciado porque assets, chamadas à API, WebSocket e QR ainda não foram validados. MariaDB 11.4.10 e backup/restauração no HAOS também aguardam homologação.

## Instalação

1. No Home Assistant, abra **Configurações → Complementos → Loja de Complementos → ⋮ → Repositórios**.
2. Adicione `https://github.com/jcasallecchio/ha-addon-evolution-api`.
3. Instale **Evolution API for Home Assistant**.
4. Configure uma chave de API aleatória e forte, as origens CORS permitidas, o banco existente e a URL pública somente se estiver usando proxy HTTPS.
5. Inicie o add-on e acesse `http://HOST_DO_HOME_ASSISTANT:8080/manager` em uma rede confiável.

[![Abrir a loja de complementos do Home Assistant](https://my.home-assistant.io/badges/supervisor_addon_store.svg)](https://my.home-assistant.io/redirect/supervisor_addon_store/)

## Configuração

O banco precisa existir previamente, com usuário exclusivo e privilégios mínimos. Para MariaDB/MySQL, selecione `mysql`; a compatibilidade com MariaDB 11.4.10 depende de testes das migrations Prisma e ainda não foi homologada. PostgreSQL é a alternativa. Informe host e porta acessíveis pela rede de add-ons. Nenhum banco é instalado ou alterado pelo add-on.

`cache_mode: local` usa o cache em processo do upstream. `cache_mode: external` habilita um URI Redis existente. O add-on não inclui servidor Redis.

O Manager upstream fica em `/manager`. O acesso é direto; o proxy Ingress do Supervisor não foi habilitado por falta de validação do caminho base. Para uso remoto, configure TLS e autenticação ou lista de IPs no Apache/Nginx antes de encaminhar para a porta 8080. Não exponha Manager/API sem controles explícitos.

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
