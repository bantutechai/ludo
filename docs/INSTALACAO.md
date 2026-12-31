# 📦 Instalação de pacotes (depois)

Conforme solicitado, **não instalamos nada agora**. Quando quiser ativar o multiplayer online real, siga os passos abaixo.

## 1. Instalar dependência WebSocket

No terminal, dentro da pasta do projeto:

```bash
cd /root/ludo/ludo-game
npm install ws
```

Isso criará o `package-lock.json` e a pasta `node_modules/`.

## 2. Ativar WebSocket no servidor

Abra `server.js` e desbloqueie a seção marcada como:

```
// SEÇÃO WEBSOCKET (DESBLOQUEAR DEPOIS DE npm install ws)
```

Exemplo do que ficará ativo:

```javascript
const WebSocket = require('ws');
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('Jogador conectado via WebSocket');
  ws.on('message', (message) => {
    const dados = JSON.parse(message);
    // rotear eventos: jogador_entrar, definir_aposta, rolar_dado, mover_peca, etc.
    ws.send(JSON.stringify({ type: 'ack', msg: 'ok' }));
  });
});
```

## 3. Conectar o front-end

Em `public/js/network.js`, substitua o modo simulado por uma conexão real:

```javascript
const socket = new WebSocket(`ws://localhost:${PORT}`);
socket.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  tratarEventoServidor(msg);
};
```

## 4. Variáveis de ambiente

Copie `.env.example` para `.env` e ajuste:

```bash
cp .env.example .env
```

Edite o `.env` com `PORT`, `GAME_MODE=online`, limites de aposta e taxa da casa.

## 5. Rodar em produção

```bash
npm start
# ou
node server.js
```

Acesse `http://localhost:3000` (ou o IP da máquina na rede local para jogar em outros dispositivos).
