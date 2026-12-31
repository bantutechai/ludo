/**
 * network.js - Camada de rede do Ludo Online
 *
 * Este arquivo é responsável por toda comunicação entre o cliente e o servidor.
 *
 * ESTADO ATUAL (sem pacotes instalados):
 *   - Funciona em MODO LOCAL ("hotseat"): vários jogadores jogam no mesmo navegador.
 *   - As funções abaixo simulam o envio/recebimento de mensagens.
 *
 * QUANDO INSTALAR `ws` (WebSocket) depois:
 *   1. No server.js, desbloqueie a seção WebSocket.
 *   2. Aqui, substitua a simulação por uma conexão real:
 *        const socket = new WebSocket('ws://localhost:3000');
 *        socket.onmessage = (event) => tratarMensagemServidor(JSON.parse(event.data));
 *        socket.send(JSON.stringify({ type: '...', payload: { ... } }));
 */

const NETWORK = (() => {
  // -------------------------------------------------------------------------
  // Configuração
  // -------------------------------------------------------------------------
  const CONFIG = {
    // Mude para 'online' quando ativar o WebSocket no servidor
    modo: 'local', // 'local' | 'online'
    urlWs: 'ws://localhost:3000', // usado apenas quando modo === 'online'
  };

  // -------------------------------------------------------------------------
  // Estado interno de rede
  // -------------------------------------------------------------------------
  let socket = null; // conexão WebSocket real (quando houver)
  let listeners = {}; // mapa: tipoEvento -> array de callbacks

  // -------------------------------------------------------------------------
  // Inicialização
  // -------------------------------------------------------------------------
  function init() {
    if (CONFIG.modo === 'online') {
      conectarWebSocket();
    } else {
      console.log('[NETWORK] Modo LOCAL ativo. Sem conexão de rede necessária.');
    }
  }

  // -------------------------------------------------------------------------
  // Conexão WebSocket (PREPARADA - desbloquear depois de npm install ws)
  // -------------------------------------------------------------------------
  function conectarWebSocket() {
    try {
      socket = new WebSocket(CONFIG.urlWs);

      socket.addEventListener('open', () => {
        console.log('[NETWORK] Conectado ao servidor WebSocket');
        emitir('conectado', {});
      });

      socket.addEventListener('message', (event) => {
        try {
          const msg = JSON.parse(event.data);
          tratarMensagemServidor(msg);
        } catch (err) {
          console.error('[NETWORK] Erro ao processar mensagem:', err);
        }
      });

      socket.addEventListener('close', () => {
        console.warn('[NETWORK] Conexão WebSocket fechada');
        emitir('desconectado', {});
      });

      socket.addEventListener('error', (err) => {
        console.error('[NETWORK] Erro WebSocket:', err);
        emitir('erro_rede', { mensagem: 'Erro de conexão com o servidor' });
      });
    } catch (err) {
      console.error('[NETWORK] Não foi possível iniciar WebSocket:', err);
      emitir('erro_rede', { mensagem: 'WebSocket não disponível' });
    }
  }

  // -------------------------------------------------------------------------
  // Envio de mensagens
  // -------------------------------------------------------------------------
  /**
   * Envia um evento para o servidor (ou simula localmente).
   * @param {string} type - Tipo do evento (ex: 'jogador_entrar', 'rolar_dado')
   * @param {Object} payload - Dados do evento
   */
  function enviar(type, payload = {}) {
    const mensagem = { type, payload, timestamp: Date.now() };

    if (CONFIG.modo === 'online' && socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(mensagem));
    } else {
      // MODO LOCAL: simula o recebimento após um pequeno atraso
      // Isso permite desenvolver a UI sem servidor WebSocket real.
      simularServidorLocal(type, payload);
    }
  }

  /**
   * Escuta um tipo de evento.
   * @param {string} type
   * @param {Function} callback
   */
  function on(type, callback) {
    if (!listeners[type]) listeners[type] = [];
    listeners[type].push(callback);
  }

  /**
   * Dispara callbacks locais (usado pela simulação e pelo modo online real)
   * @param {string} type
   * @param {Object} data
   */
  function emitir(type, data = {}) {
    if (listeners[type]) {
      listeners[type].forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`[NETWORK] Erro no listener '${type}':`, err);
        }
      });
    }
  }

  // -------------------------------------------------------------------------
  // Tratamento de mensagens vindas do servidor
  // -------------------------------------------------------------------------
  function tratarMensagemServidor(msg) {
    const { type, payload } = msg;
    emitir(type, payload);
  }

  // -------------------------------------------------------------------------
  // Simulação local do servidor (modo hotseat)
  // -------------------------------------------------------------------------
  function simularServidorLocal(type, payload) {
    setTimeout(() => {
      switch (type) {
        case 'jogador_entrar':
          emitir('jogador_entrou', { jogador: payload.jogador, sala: payload.sala });
          break;

        case 'definir_aposta':
          emitir('aposta_confirmada', { jogadorId: payload.jogadorId, valor: payload.valor });
          break;

        case 'iniciar_partida':
          emitir('partida_iniciada', { estado: payload.estado });
          break;

        case 'rolar_dado':
          // Em modo local, o dado é rolado diretamente pelo game.js
          // Aqui apenas confirmamos recebimento
          emitir('dado_rolado', { valor: payload.valor, jogadorId: payload.jogadorId });
          break;

        case 'mover_peca':
          emitir('peca_movida', { pecaId: payload.pecaId, novaPosicao: payload.novaPosicao });
          break;

        case 'chat_enviar':
          emitir('chat_recebido', {
            jogadorId: payload.jogadorId,
            jogadorNome: payload.jogadorNome,
            mensagem: payload.mensagem,
            tempo: Date.now(),
          });
          break;

        default:
          console.log(`[NETWORK] Evento local não tratado: ${type}`);
      }
    }, 150); // pequeno atraso para parecer rede
  }

  // -------------------------------------------------------------------------
  // API pública
  // -------------------------------------------------------------------------
  return {
    init,
    enviar,
    on,
    emitir,
    modo: () => CONFIG.modo,
  };
})();

// Exporta para uso global nos outros scripts
window.NETWORK = NETWORK;
