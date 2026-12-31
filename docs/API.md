# 🔌 API e Eventos (pré-WebSocket)

Este documento descreve os pontos de integração preparados para o futuro servidor WebSocket (`ws`).

## Endpoints HTTP (atuais)

O servidor `server.js` apenas serve arquivos estáticos. Não há API REST ainda.

| Método | Caminho | Descrição |
|--------|---------|-----------|
| GET | `/` | Retorna `index.html` |
| GET | `/css/style.css` | Estilos da aplicação |
| GET | `/js/*.js` | Scripts do front-end |

## Eventos de rede preparados (network.js)

Quando o WebSocket for ativado, a comunicação usará mensagens JSON com o formato:

```json
{
  "type": "NOME_DO_EVENTO",
  "payload": { ... }
}
```

### Eventos do cliente para o servidor

| Evento | Payload | Descrição |
|--------|---------|-----------|
| `jogador_entrar` | `{ nome, cor, salaId }` | Jogador entra na sala |
| `definir_aposta` | `{ salaId, jogadorId, valor } | Define o valor da aposta (50-50000 Kz) |
| `iniciar_partida` | `{ salaId }` | Inicia o jogo quando todos apostarem |
| `rolar_dado` | `{ salaId, jogadorId }` | Solicita rolagem de dado |
| `mover_peca` | `{ salaId, jogadorId, pecaId }` | Move uma peça específica |
| `chat_enviar` | `{ salaId, jogadorId, mensagem }` | Mensagem de chat |

### Eventos do servidor para o cliente

| Evento | Payload | Descrição |
|--------|---------|-----------|
| `sala_atualizada` | `{ sala, jogadores }` | Estado da sala mudou |
| `aposta_confirmada` | `{ jogadorId, valor }` | Aposta registrada |
| `partida_iniciada` | `{ estadoJogo }` | Partida começou |
| `dado_rolado` | `{ valor, jogadorId }` | Resultado do dado |
| `vez_atualizada` | `{ jogadorId }` | É a vez de outro jogador |
| `peca_movida` | `{ pecaId, novaPosicao }` | Peça se moveu no tabuleiro |
| `captura` | `{ pecaId, destinoBase }` | Peça capturada voltou à base |
| `vencedor` | `{ jogadorId, pote }` | Partida encerrada com vencedor |
| `erro` | `{ mensagem }` | Erro genérico |

## Exemplo de mensagem (JSON)

```json
{
  "type": "definir_aposta",
  "payload": {
    "salaId": "sala-123",
    "jogadorId": "jog-456",
    "valor": 500
  }
}
```

## Variáveis de ambiente relevantes (`.env`)

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `APOSTA_MIN` | 50 | Aposta mínima em Kz |
| `APOSTA_MAX` | 50000 | Aposta máxima em Kz |
| `TAXA_CASA` | 0 | Taxa percentual da casa sobre o pote |
