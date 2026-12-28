# Changelog do add-on

## 0.1.5

- Identifica falhas de decodificação sem dados pessoais e limita novas tentativas de snapshot.

## 0.1.4

- Diagnóstico sanitizado da reconciliação e das respostas da coleção regular_low.


## 0.1.3

- Distingue alterações de arquivamento decodificadas do app-state de valores inferidos em mensagens.
- Registra somente origem e valor booleano no diagnóstico de app-state, sem identificadores.
- Aguarda a persistência de eventos de conversa antes de processar o próximo lote.
- Reconcilia a coleção regular_low incrementalmente durante a conexão, preservando os cursores da sessão.

## 0.1.2

- Aplica o patch versionado r2 à Evolution API 2.3.8 para persistir e expor o estado de arquivamento.
- Migração aditiva para MySQL e PostgreSQL. Estados sem observação permanecem desconhecidos.


## 0.1.1

- Corrige o encaminhamento HTTP quando o cliente encerra a conexão durante uma resposta.
- Trata cancelamentos e falhas de upstream sem encerrar o proxy e preserva o encaminhamento WebSocket.
- Adiciona teste de regressão com 50 cancelamentos simultâneos.

## 0.1.0

- Primeiro empacotamento da Evolution API upstream v2.3.8.
- Sessões encaminhadas a `/data/instances`.
- Sem Redis embutido; cache local por padrão ou Redis externo opcional.
- Manager/API, migrations MariaDB 11.4.10 e PostgreSQL 16 testados em CI com dados sintéticos.
- Proxy local contorna a rejeição CORS de requisições sem `Origin`; eventos webhook e WebSocket configuráveis.
- CI inclui varredura Trivy para CVEs críticos e formatos comuns de segredos.
- Dependências runtime vulneráveis corrigidas por versões fixadas, incluindo Baileys `7.0.0-rc12`; dependências de desenvolvimento removidas da imagem final.
- Ingress desabilitado até homologação.
