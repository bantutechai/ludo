/**
 * main.js - Orquestrador do Ludo Online
 *
 * Controla o fluxo entre telas, conecta a interface (ui.js) com as regras
 * do jogo (game.js), apostas (betting.js) e rede (network.js).
 *
 * No modo LOCAL (sem dependências instaladas), simula uma sala com o
 * jogador real + 3 bots, para que o jogo seja jogável imediatamente.
 */

const MAIN = (() => {
  // -------------------------------------------------------------------------
  // Estado da sessão
  // -------------------------------------------------------------------------
  let jogadorLocal = null;       // { id, nome, cor, aposta }
  let salaId = null;
  let jogadoresSala = [];        // Array de jogadores na sala
  let bots = [];                 // Bots simulados (modo local)
  let turnoDaPartida = 0;        // Índice do turno atual no game
  let dadoRoladoNaTurno = false; // Evita rolar dado duas vezes na mesma vez
  let partidaAtiva = false;

  // -------------------------------------------------------------------------
  // Inicialização
  // -------------------------------------------------------------------------
  function init() {
    UI.init();
    NETWORK.init();
    BETTING.configurar({
      apostaMin: 50,
      apostaMax: 50000,
      taxaCasa: 0,
    });

    configurarRede();
    configurarEventosUI();

    UI.mostrarTela('screen-home');

    // Remove o overlay de carregamento após iniciar
    setTimeout(() => {
      const overlay = document.getElementById('overlay-loading');
      if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 400);
      }
    }, 800);

    console.log('[MAIN] Aplicação iniciada. Modo:', NETWORK.modo());
  }

  // -------------------------------------------------------------------------
  // Rede / eventos
  // -------------------------------------------------------------------------
  function configurarRede() {
    // Quando um jogador entra na sala (simulado localmente)
    NETWORK.on('jogador_entrou', (data) => {
      const { jogador } = data;
      if (!jogadoresSala.some((j) => j.id === jogador.id)) {
        jogadoresSala.push(jogador);
        atualizarLobbyUI();
      }
    });

    // Confirmação de aposta
    NETWORK.on('aposta_confirmada', (data) => {
      const { jogadorId, valor } = data;
      const j = jogadoresSala.find((x) => x.id === jogadorId);
      if (j) {
        j.aposta = valor;
        BETTING.definirAposta(jogadorId, valor);
        atualizarLobbyUI();
        if (jogadorId === jogadorLocal.id) {
          apostaConfirmadaLocal = true;
          UI.btnConfirmarAposta.disabled = true;
          UI.mostrarErroAposta('');
        }
        verificarTodosApostaram();
      }
    });

    // Partida iniciada
    NETWORK.on('partida_iniciada', (data) => {
      const { estado: estadoJogo } = data;
      iniciarPartidaJogo(estadoJogo);
    });

    // Dado rolado por outro jogador (rede real futura)
    NETWORK.on('dado_rolado', (data) => {
      const { valor, jogadorId } = data;
      UI.mostrarDado(valor);
      if (jogadorId === jogadorLocal.id) {
        dadoRoladoNaTurno = true;
        UI.atualizarTextoVez(`Você tirou ${valor}. Escolha uma peça para mover.`);
      }
    });

    // Peça movida
    NETWORK.on('peca_movida', (data) => {
      UI.renderizarPecas();
      UI.renderizarPainelJogador(obterJogadorAtualDoGame());
    });

    // Chat
    NETWORK.on('chat_recebido', (data) => {
      const j = jogadoresSala.find((x) => x.id === data.jogadorId) || { nome: 'Desconhecido', cor: '#94a3b8' };
      UI.adicionarMensagemChat(j.nome, data.mensagem, j.cor);
    });

    // Vencedor
    NETWORK.on('vencedor', (data) => {
      const { jogadorId, pote } = data;
      const v = jogadoresSala.find((x) => x.id === jogadorId);
      if (v) {
        UI.mostrarResultado(v, pote);
      }
    });
  }

  // -------------------------------------------------------------------------
  // Eventos da interface
  // -------------------------------------------------------------------------
  function configurarEventosUI() {
    // ---- TELA INICIAL: entrar no jogo ----
    UI.formEntrar.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = UI.inputNome.value.trim() || 'Jogador';
      const cor = UI.inputCor.value;

      jogadorLocal = {
        id: 'jog-' + Date.now(),
        nome,
        cor,
        aposta: 0,
        bot: false,
      };

      // Cria 3 bots para completar a sala (modo local/hotseat)
      bots = criarBots(jogadorLocal);
      salaId = 'sala-' + Math.random().toString(36).substring(2, 8);

      jogadoresSala = [jogadorLocal, ...bots];
      apostaConfirmadaLocal = false;

      // Simula entrada na rede
      NETWORK.emitir('jogador_entrou', { jogador: jogadorLocal, sala: salaId });
      bots.forEach((b) => NETWORK.emitir('jogador_entrou', { jogador: b, sala: salaId }));

      UI.valorSala.textContent = salaId;
      UI.mostrarTela('screen-lobby');
    });

    // ---- LOBBY: criar sala ----
    UI.btnCriarSala.addEventListener('click', () => {
      // Em modo local, já estamos em uma sala ao entrar. Apenas reforça o código.
      UI.msgLobby.textContent = `Sala criada: ${salaId}. Aguardando apostas...`;
    });

    // ---- LOBBY: entrar por código (simulado) ----
    UI.formEntrarSala.addEventListener('submit', (e) => {
      e.preventDefault();
      const codigo = UI.inputCodigoSala.value.trim();
      if (!codigo) return;
      UI.msgLobby.textContent = `Entrando na sala ${codigo}...`;
      setTimeout(() => {
        UI.msgLobby.textContent = `Sala ${codigo} encontrada (modo local).`;
        UI.mostrarTela('screen-aposta');
        prepararTelaAposta();
      }, 800);
    });

    // ---- APOSTA: confirmar ----
    UI.formAposta.addEventListener('submit', (e) => {
      e.preventDefault();
      const valor = Number(UI.inputValorAposta.value);
      const validacao = BETTING.validarAposta(valor);
      if (!validacao.valido) {
        UI.mostrarErroAposta(validacao.erro);
        return;
      }

      jogadorLocal.aposta = valor;
      apostaConfirmadaLocal = true;
      UI.btnConfirmarAposta.disabled = true;
      UI.mostrarErroAposta('');

      // Envia aposta pela rede (simulada localmente)
      NETWORK.enviar('definir_aposta', {
        salaId,
        jogadorId: jogadorLocal.id,
        valor,
      });

      // Bots apostam automaticamente (modo local)
      bots.forEach((bot, i) => {
        setTimeout(() => {
          const valorBot = [100, 500, 1000][i] || 200;
          bot.aposta = valorBot;
          BETTING.definirAposta(bot.id, valorBot);
          NETWORK.emitir('aposta_confirmada', { jogadorId: bot.id, valor: valorBot });
        }, 800 + i * 600);
      });

      // Mostra resumo da aposta local
      UI.resumoNome.textContent = jogadorLocal.nome;
      UI.resumoCor.textContent = jogadorLocal.nome;
      UI.resumoValor.textContent = `${BETTING.formatarKwanza(valor)}`;
      UI.resumoAposta.style.display = 'block';

      // Se todos já apostaram (bots são rápidos), inicia após pausa
      setTimeout(() => {
        if (BETTING.todosApostaram(jogadoresSala.map((j) => j.id))) {
          NETWORK.emitir('iniciar_partida', { salaId });
        }
      }, 2500);
    });

    // ---- JOGO: rolar dado ----
    UI.btnRolarDado.addEventListener('click', () => {
      if (!partidaAtiva) return;
      const estado = GAME.getEstado();
      const jogadorAtual = estado.jogadores[estado.turnoAtual];

      // Só o jogador da vez rola; se for bot, é tratado automaticamente
      if (jogadorAtual.id !== jogadorLocal.id) return;
      if (dadoRoladoNaTurno && !estado.jogadaExtra) return;

      const resultado = GAME.rolarDado();
      if (resultado.erro) {
        alert(resultado.erro);
        return;
      }

      dadoRoladoNaTurno = true;
      UI.mostrarDado(resultado.valor);
      UI.atualizarTextoVez(resultado.mensagem);
      UI.renderizarPecas();
      UI.renderizarPainelJogador(jogadorAtual);

      // Se não pode jogar (ex: não tirou 6 e não tem peça no caminho), passa a vez
      if (!resultado.podeJogar) {
        setTimeout(() => passarTurnoJogador(), 1200);
      }
    });

    // ---- JOGO: nova partida ----
    UI.btnNovaPartida.addEventListener('click', () => {
      resetarPartida();
      UI.mostrarTela('screen-lobby');
    });

    // ---- Chat ----
    window.addEventListener('chat:enviar', (e) => {
      const { mensagem } = e.detail;
      if (!mensagem) return;
      NETWORK.enviar('chat_enviar', {
        salaId,
        jogadorId: jogadorLocal.id,
        jogadorNome: jogadorLocal.nome,
        mensagem,
      });
      UI.adicionarMensagemChat(jogadorLocal.nome, mensagem, jogadorLocal.cor);
      UI.inputChat.value = '';
    });
  }

  // -------------------------------------------------------------------------
  // Bots
  // -------------------------------------------------------------------------
  function criarBots(jogadorLocal) {
    const cores = ['#3498db', '#2ecc71', '#f1c40f'];
    const nomes = ['Bot Azul', 'Bot Verde', 'Bot Amarelo'];
    return cores.map((cor, i) => ({
      id: 'bot-' + i,
      nome: nomes[i],
      cor,
      aposta: 0,
      bot: true,
    }));
  }

  // -------------------------------------------------------------------------
  // Preparação de telas
  // -------------------------------------------------------------------------
  function prepararTelaAposta() {
    UI.inputValorAposta.value = '';
    UI.btnConfirmarAposta.disabled = true;
    UI.chipsAposta.forEach((c) => c.classList.remove('selecionado'));
    UI.mostrarErroAposta('');
    UI.resumoAposta.style.display = 'none';
    UI.poteInfo.style.display = 'none';
    UI.atualizarPote(0);

    // Preenche nome no resumo (será atualizado após confirmar)
    UI.resumoNome.textContent = jogadorLocal ? jogadorLocal.nome : '--';
  }

  function atualizarLobbyUI() {
    const pote = BETTING.calcularPote();
    UI.atualizarPote(pote);

    // Se houver apostas, mostra info do pote
    if (pote > 0) {
      UI.poteInfo.style.display = 'block';
    }

    const total = jogadoresSala.length;
    const apostaram = jogadoresSala.filter((j) => j.aposta > 0).length;
    UI.msgLobby.textContent = `Jogadores: ${total} | Apostaram: ${apostaram}/${total}`;
  }

  function verificarTodosApostaram() {
    const ids = jogadoresSala.map((j) => j.id);
    if (BETTING.todosApostaram(ids)) {
      const pote = BETTING.calcularPote();
      UI.poteInfo.style.display = 'block';
      UI.valorPote.textContent = BETTING.formatarKwanza(pote);
      UI.msgLobby.textContent = 'Todos apostaram! Iniciando partida...';

      // Pequena pausa para o usuário ver o pote
      setTimeout(() => {
        NETWORK.emitir('iniciar_partida', { salaId });
      }, 1000);
    }
  }

  // -------------------------------------------------------------------------
  // Partida (tela de jogo)
  // -------------------------------------------------------------------------
  function iniciarPartidaJogo(estadoJogo) {
    partidaAtiva = true;
    dadoRoladoNaTurno = false;

    // Reconstrói jogadores com apostas para o motor do jogo
    const lista = jogadoresSala.map((j) => ({
      id: j.id,
      nome: j.nome,
      cor: j.cor,
      aposta: j.aposta,
    }));

    GAME.iniciarJogadores(lista);

    UI.mostrarTela('screen-jogo');
    UI.renderizarTabuleiro(jogadoresSala);
    UI.renderizarPecas();

    const pote = BETTING.calcularPote();
    UI.atualizarPote(pote);

    atualizarInterfaceTurno();
  }

  function obterJogadorAtualDoGame() {
    const estado = GAME.getEstado();
    return estado.jogadores[estado.turnoAtual];
  }

  function atualizarInterfaceTurno() {
    const estado = GAME.getEstado();
    const jogador = estado.jogadores[estado.turnoAtual];

    UI.atualizarTurno(jogador);
    UI.atualizarTextoVez(`Vez de ${jogador.nome}`);
    UI.renderizarPainelJogador(jogador);

    const éLocal = jogador.id === jogadorLocal.id;
    UI.btnRolarDado.disabled = !éLocal;
    dadoRoladoNaTurno = false;

    // Se for vez de um bot, joga automaticamente
    if (!éLocal) {
      setTimeout(() => jogadaBot(), 1500);
    }
  }

  /**
   * Lógica simples de bot: rola dado e move a primeira peça possível.
   */
  function jogadaBot() {
    const estado = GAME.getEstado();
    const jogador = estado.jogadores[estado.turnoAtual];
    if (!jogador || jogador.bot !== true) return;

    // Rolar dado se ainda não rolou nesta turno
    if (!dadoRoladoNaTurno) {
      const resultado = GAME.rolarDado();
      if (resultado.erro) return;
      dadoRoladoNaTurno = true;
      UI.mostrarDado(resultado.valor);
      UI.atualizarTextoVez(resultado.mensagem);
      UI.renderizarPecas();
      UI.renderizarPainelJogador(jogador);

      if (!resultado.podeJogar) {
        setTimeout(passarTurnoJogador, 1500);
        return;
      }
    }

    // Tentar mover uma peça válida
    const pecaIdx = encontrarPecaMover(jogador);
    if (pecaIdx !== null) {
      setTimeout(() => {
        executarMovimento(pecaIdx);
      }, 1000);
    } else {
      setTimeout(passarTurnoJogador, 1000);
    }
  }

  /**
   * Encontra o índice da primeira peça que pode ser movida pelo jogador atual.
   */
  function encontrarPecaMover(jogador) {
    const estado = GAME.getEstado();
    const dado = estado.dadoValor;
    if (!dado) return null;

    for (let i = 0; i < jogador.pecas.length; i++) {
      const peca = jogador.pecas[i];
      const valido = GAME.validarMovimentoPeca(jogador, peca, dado);
      if (valido.valido) {
        return i;
      }
    }
    return null;
  }

  function executarMovimento(pecaIndex) {
    const estado = GAME.getEstado();
    const jogadorAtual = estado.jogadores[estado.turnoAtual];
    const peca = jogadorAtual.pecas[pecaIndex];

    // Validar localmente antes de enviar
    const valido = GAME.validarMovimentoPeca(jogadorAtual, peca, estado.dadoValor);
    if (!valido.valido) return;

    const resultado = GAME.moverPeca(pecaIndex);

    UI.renderizarPecas();
    UI.atualizarTextoVez(resultado.mensagem || 'Movimento realizado.');
    UI.renderizarPainelJogador(obterJogadorAtualDoGame());

    // Enviar movimento pela rede (simulado)
    NETWORK.enviar('mover_peca', {
      salaId,
      jogadorId: jogadorAtual.id,
      pecaId: peca.id,
      novaPosicao: peca.posicao,
    });

    // Se terminou, mostrar resultado
    if (resultado.terminou) {
      const pote = BETTING.calcularPote();
      const premio = BETTING.calcularPremio(pote);
      UI.mostrarResultado(resultado.vencedor, premio);
      partidaAtiva = false;
      return;
    }

    // Próximo turno
    if (estado.dadoValor === 6 && estado.jogadaExtra) {
      // Jogador joga novamente
      dadoRoladoNaTurno = false; // permite rolar de novo
      UI.btnRolarDado.disabled = jogadorAtual.id !== jogadorLocal.id;
    } else {
      passarTurnoJogador();
    }
  }

  function passarTurnoJogador() {
    GAME.passarTurno();
    dadoRoladoNaTurno = false;
    atualizarInterfaceTurno();
  }

  function resetarPartida() {
    partidaAtiva = false;
    dadoRoladoNaTurno = false;
    // Mantém jogadores e apostas, apenas reseta o estado do jogo
    // O jogo pode ser reiniciado a partir do lobby
  }

  // -------------------------------------------------------------------------
  // API pública
  // -------------------------------------------------------------------------
  return {
    init,
  };
})();

// Inicia quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
  MAIN.init();
});
