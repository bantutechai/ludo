/**
 * game.js - Motor do Jogo de Ludo
 *
 * Contém toda a lógica de regras do tabuleiro:
 *  - Caminho das 52 casas ao redor do tabuleiro
 *  - Casas seguras (estrelas) onde não há captura
 *  - Saída da base (só com 6 no dado)
 *  - Jogada extra ao tirar 6
 *  - Captura de peças adversárias (volta para a base)
 *  - Chegada ao finish e vitória
 *
 * Este módulo NÃO mexe no DOM. Ele apenas mantém o estado e expõe funções
 * puras. A renderização fica por conta de ui.js.
 */

const GAME = (() => {
  // -------------------------------------------------------------------------
  // Constantes do tabuleiro
  // -------------------------------------------------------------------------

  /**
   * Caminho de 52 casas ao redor do tabuleiro (linha, coluna) em um grid 15x15.
   * Percorrido no sentido horário.
   */
  const CAMINHO = [
    [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0], [13, 0], // lado esquerdo (descendo)
    [13, 1], [13, 2], [13, 3], [13, 4], [13, 5], [13, 6], [13, 7], // base inferior
    [13, 8], [13, 9], [13, 10], [13, 11], [13, 12], [13, 13], // lado inferior (direita)
    [12, 13], [11, 13], [10, 13], [9, 13], [8, 13], [7, 13], [6, 13], // lado direito (subindo)
    [5, 13], [4, 13], [3, 13], [2, 13], [1, 13], [0, 13], // canto superior direito
    [0, 12], [0, 11], [0, 10], [0, 9], [0, 8], [0, 7], [0, 6], // topo (esquerda)
    [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], // canto superior esquerdo
    [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], // volta ao lado esquerdo
  ]; // total: 52 casas (índices 0 a 51)

  /**
   * Índices das casas seguras (estrelas) no caminho.
   * Nessas casas as peças não podem ser capturadas.
   */
  const CASAS_SEGURAS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

  /**
   * Índice de entrada de cada jogador no caminho.
   * Jogador 0 = Vermelho (esquerda), 1 = Azul (inferior), 2 = Verde (direita), 3 = Amarelo (topo)
   */
  const ENTRADA_JOGADOR = [0, 13, 26, 39];

  // Total de casas do caminho antes do finish
  const TOTAL_CASAS_CAMINHO = CAMINHO.length; // 52

  // -------------------------------------------------------------------------
  // Estado interno do jogo
  // -------------------------------------------------------------------------
  let jogadores = [];      // Array de objetos jogador
  let turnoAtual = 0;      // Índice do jogador cuja vez é
  let dadoValor = 0;       // Último valor do dado (1-6)
  let estado = 'menu';     // 'menu' | 'aposta' | 'jogando' | 'terminou'
  let vencedor = null;     // Objeto jogador vencedor ou null
  let jogadaExtra = false; // Indica se o jogador atual deve jogar novamente (tirou 6)

  // -------------------------------------------------------------------------
  // Inicialização
  // -------------------------------------------------------------------------

  /**
   * Cria os jogadores e inicia uma nova partida.
   * @param {Array} lista - Array com { id, nome, cor, aposta }
   */
  function iniciarJogadores(lista) {
    jogadores = lista.map((j, i) => ({
      id: j.id,
      nome: j.nome,
      cor: j.cor,
      icone: j.icone || '●',
      aposta: Number(j.aposta) || 0,
      entrada: ENTRADA_JOGADOR[i % ENTRADA_JOGADOR.length],
      pecas: [
        { id: 0, estado: 'base' }, // 'base' | 'caminho' | 'finish'
        { id: 1, estado: 'base' },
        { id: 2, estado: 'base' },
        { id: 3, estado: 'base' },
      ],
      finishCount: 0, // quantas peças já chegaram ao finish (0-4)
      vitoria: false,
    }));

    turnoAtual = 0;
    dadoValor = 0;
    estado = 'jogando';
    vencedor = null;
    jogadaExtra = false;

    console.log('[GAME] Partida iniciada com', jogadores.length, 'jogadores');
  }

  // -------------------------------------------------------------------------
  // Consultas de estado
  // -------------------------------------------------------------------------

  function getEstado() {
    return {
      jogadores,
      turnoAtual,
      dadoValor,
      estado,
      vencedor,
      jogadaExtra,
      caminho: CAMINHO,
      casasSeguras: Array.from(CASAS_SEGURAS),
      entradaJogador: ENTRADA_JOGADOR,
    };
  }

  function getJogadorAtual() {
    return jogadores[turnoAtual];
  }

  // -------------------------------------------------------------------------
  // Dado
  // -------------------------------------------------------------------------

  /**
   * Rola o dado (1 a 6).
   * @returns {Object} { valor, jogadorId, turno, podeJogar, jogadaExtra, mensagem }
   */
  function rolarDado() {
    if (estado !== 'jogando') {
      return { valor: null, erro: 'Partida não está em andamento.' };
    }

    const jogador = jogadores[turnoAtual];
    dadoValor = Math.floor(Math.random() * 6) + 1;
    const jogadaExtraNova = dadoValor === 6;

    // Determinar se há pelo menos uma jogada possível
    const podeJogar = verificarPodeJogar(jogador, dadoValor);

    // Se tirou 6, o jogador continua na mesma turno (jogada extra)
    // Se não tirou 6, só muda de turno se não houver jogada extra pendente
    if (!jogadaExtraNova) {
      jogadaExtra = false;
    } else {
      jogadaExtra = true; // jogador joga novamente
    }

    const resultado = {
      valor: dadoValor,
      jogadorId: jogador.id,
      jogadorNome: jogador.nome,
      turno: turnoAtual,
      podeJogar,
      jogadaExtra: jogadaExtraNova,
      mensagem: montaMensagemDado(jogador, dadoValor, podeJogar),
    };

    console.log('[GAME] Dado rolado:', resultado.valor, '- Jogador:', jogador.nome);
    return resultado;
  }

  /**
   * Monta mensagem descritiva do resultado do dado.
   */
  function montaMensagemDado(jogador, valor, podeJogar) {
    if (!podeJogar) {
      return `${jogador.nome} tirou ${valor} e não pode mover. Passa a vez.`;
    }
    if (valor === 6) {
      return `${jogador.nome} tirou 6! Joga novamente.`;
    }
    return `${jogador.nome} tirou ${valor}.`;
  }

  /**
   * Verifica se o jogador tem pelo menos uma jogada possível com o valor do dado.
   * @param {Object} jogador
   * @param {number} valor
   * @returns {boolean}
   */
  function verificarPodeJogar(jogador, valor) {
    // Peças no caminho que podem se mover
    const temNoCaminho = jogador.pecas.some((p) => p.estado === 'caminho');

    // Se o valor for 6, sempre pode sair uma peça da base (se houver alguma na base)
    const temNaBase = jogador.pecas.some((p) => p.estado === 'base');

    if (valor === 6) {
      // Pode sair da base OU mover peça no caminho
      return temNaBase || temNoCaminho;
    }

    // Se não é 6, só move se tiver peça no caminho
    return temNoCaminho;
  }

  // -------------------------------------------------------------------------
  // Movimento de peça
  // -------------------------------------------------------------------------

  /**
   * Move uma peça do jogador atual.
   * @param {number} pecaIndex - Índice da peça (0-3) dentro do jogador
   * @returns {Object} { sucesso, captura, pecaId, novaPosicao, terminou, proximoTurno, mensagem }
   */
  function moverPeca(pecaIndex) {
    if (estado !== 'jogando') {
      return { sucesso: false, erro: 'Partida não está em andamento.' };
    }

    const jogador = jogadores[turnoAtual];
    const peca = jogador.pecas[pecaIndex];

    if (!peca) {
      return { sucesso: false, erro: 'Peça não encontrada.' };
    }

    // Verificar se a peça pode ser movida com o valor atual do dado
    const movimentoValido = validarMovimentoPeca(jogador, peca, dadoValor);
    if (!movimentoValido.valido) {
      return { sucesso: false, erro: movimentoValido.erro };
    }

    // Executar movimento
    let captura = false;
    let pecaCapturadaId = null;
    let terminou = false;

    if (peca.estado === 'base') {
      // Saída da base: só com 6. Entra no caminho na casa de entrada do jogador.
      peca.estado = 'caminho';
      peca.posicao = jogador.entrada;
    } else if (peca.estado === 'caminho') {
      let novaPos = peca.posicao + dadoValor;

      if (novaPos >= TOTAL_CASAS_CAMINHO) {
        // Chegou ao finish (ultrapassou o caminho)
        peca.estado = 'finish';
        peca.posicao = null;
        jogador.finishCount += 1;

        if (jogador.finishCount >= 4) {
          // Vitória!
          terminou = true;
          jogador.vitoria = true;
          vencedor = jogador;
          estado = 'terminou';
        }
      } else {
        peca.posicao = novaPos;

        // Verificar captura em casas adversárias
        if (!CASAS_SEGURAS.has(novaPos)) {
          const cap = verificarCaptura(novaPos, jogador.id);
          if (cap) {
            captura = true;
            pecaCapturadaId = cap.pecaId;
          }
        }
      }
    } else {
      // Peça já no finish não se move mais
      return { sucesso: false, erro: 'Peça já chegou ao finish.' };
    }

    // Avançar turno (a menos que tenha jogada extra por 6 e jogo não terminou)
    let proximoTurno = turnoAtual;
    if (!terminou) {
      if (dadoValor === 6 && jogadaExtra) {
        // Mantém o mesmo jogador (joga novamente)
        proximoTurno = turnoAtual;
      } else {
        proximoTurno = (turnoAtual + 1) % jogadores.length;
        turnoAtual = proximoTurno;
        jogadaExtra = false;
      }
    }

    const resultado = {
      sucesso: true,
      pecaId: peca.id,
      pecaIndex,
      estadoPeca: peca.estado,
      novaPosicao: peca.posicao,
      captura,
      pecaCapturadaId,
      terminou,
      vencedor: terminou ? vencedor : null,
      proximoTurno,
      jogadorAtual: jogadores[proximoTurno],
      mensagem: montaMensagemMovimento(jogador, peca, dadoValor, captura, terminou),
    };

    console.log('[GAME] Movimento:', resultado);
    return resultado;
  }

  /**
   * Valida se uma peça pode ser movida com o valor do dado.
   */
  function validarMovimentoPeca(jogador, peca, valor) {
    if (!valor || valor < 1 || valor > 6) {
      return { valido: false, erro: 'Valor do dado inválido.' };
    }

    if (peca.estado === 'finish') {
      return { valido: false, erro: 'Esta peça já chegou ao finish.' };
    }

    if (peca.estado === 'base') {
      if (valor !== 6) {
        return { valido: false, erro: 'Só sai da base tirando 6.' };
      }
      return { valido: true };
    }

    if (peca.estado === 'caminho') {
      return { valido: true };
    }

    return { valido: false, erro: 'Estado de peça desconhecido.' };
  }

  /**
   * Verifica se alguma peça adversária está na casa capturada e a devolve à base.
   * Não captura em casas seguras (chamador já deve verificar).
   * @param {number} posicao - Índice da casa no caminho
   * @param {string} jogadorIdAtual - ID do jogador que está movendo
   * @returns {Object|null} { jogadorId, pecaId } ou null
   */
  function verificarCaptura(posicao, jogadorIdAtual) {
    for (const j of jogadores) {
      if (j.id === jogadorIdAtual) continue;
      for (const p of j.pecas) {
        if (p.estado === 'caminho' && p.posicao === posicao) {
          // Capturou! Devolve a peça adversária à base
          p.estado = 'base';
          p.posicao = null;
          return { jogadorId: j.id, pecaId: p.id };
        }
      }
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Passagem de turno (forçada, ex: sem jogada possível)
  // -------------------------------------------------------------------------

  function passarTurno() {
    if (estado !== 'jogando') return;
    turnoAtual = (turnoAtual + 1) % jogadores.length;
    jogadaExtra = false;
    dadoValor = 0;
  }

  // -------------------------------------------------------------------------
  // Utilitários
  // -------------------------------------------------------------------------

  function obterPeca(jogadorIndex, pecaIndex) {
    return jogadores[jogadorIndex]?.pecas[pecaIndex] || null;
  }

  function getCasaSegura(index) {
    return CASAS_SEGURAS.has(index);
  }

  function getCoordenadaCasa(index) {
    return CAMINHO[index];
  }

  // -------------------------------------------------------------------------
  // API pública
  // -------------------------------------------------------------------------
  return {
    iniciarJogadores,
    getEstado,
    getJogadorAtual,
    rolarDado,
    moverPeca,
    passarTurno,
    verificarPodeJogar,
    obterPeca,
    getCasaSegura,
    getCoordenadaCasa,
    getCaminho: () => CAMINHO,
    getCasasSeguras: () => CASAS_SEGURAS,
    TOTAL_CASAS_CAMINHO,
    ENTRADA_JOGADOR,
  };
})();

window.GAME = GAME;
