/**
 * Ludo Online - Servidor base (Node.js puro, sem dependências externas)
 *
 * Este servidor faz apenas o que é possível sem instalar pacotes:
 *  - Serve os arquivos estáticos da pasta /public (HTML, CSS, JS)
 *  - Disponibiliza a aplicação no navegador
 *
 * Para o multiplayer ONLINE real (vários jogadores em aparelhos diferentes),
 * será necessário instalar o pacote `ws` (WebSocket) depois:
 *     npm install ws
 * E então desbloquear a seção de WebSocket marcada abaixo.
 *
 * Por enquanto, o jogo roda em modo LOCAL (hotseat): vários jogadores
 * alternam turnos no mesmo aparelho/navegador.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';
const PUBLIC_DIR = path.join(__dirname, 'public');

// Mapeamento simples de extensão -> Content-Type
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/**
 * Lê e envia um arquivo estático para o cliente.
 * @param {http.ServerResponse} res - Resposta HTTP
 * @param {string} filePath - Caminho absoluto do arquivo
 */
function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Se não encontrou, tenta devolver o index.html (modo SPA)
      if (ext === '' || ext === '.html') {
        fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err2, indexData) => {
          if (err2) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Arquivo não encontrado');
            return;
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(indexData);
        });
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Arquivo não encontrado');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

/**
 * Cria o servidor HTTP.
 */
const server = http.createServer((req, res) => {
  // Normaliza a URL e evita path traversal (../)
  let filePath = path.join(PUBLIC_DIR, req.url === '/' ? '/index.html' : req.url);
  const normalized = path.normalize(filePath);
  if (!normalized.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado');
    return;
  }

  // Cabeçalhos de cache simples para arquivos estáticos
  res.setHeader('X-Powered-By', 'Ludo Online Kwanza');

  serveFile(res, normalized);
});

// ---------------------------------------------------------------------------
// SEÇÃO WEBSOCKET (DESBLOQUEAR DEPOIS DE npm install ws)
// ---------------------------------------------------------------------------
// const WebSocket = require('ws');
// const wss = new WebSocket.Server({ server });
//
// wss.on('connection', (ws) => {
//   console.log('Novo jogador conectado via WebSocket');
//   ws.on('message', (message) => {
//     // Aqui será a lógica de salas, apostas, jogadas, chat, etc.
//     ws.send(JSON.stringify({ type: 'ack', msg: 'mensagem recebida' }));
//   });
// });
// ---------------------------------------------------------------------------

server.listen(PORT, HOST, () => {
  console.log('==================================================');
  console.log(`  🎲 Ludo Online - Kwanza`);
  console.log(`  Servidor rodando em: http://${HOST}:${PORT}`);
  console.log(`  Modo atual: LOCAL (sem dependências instaladas)`);
  console.log(`  Para multiplayer online: npm install ws`);
  console.log('==================================================');
});

module.exports = { server, PORT };
