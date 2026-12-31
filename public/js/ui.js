/**
 * ui.js - Camada de Interface do Usuário
 *
 * Responsável por:
 *  - Renderizar o tabuleiro e as peças no DOM
 *  - Alternar entre telas (home, lobby, aposta, jogo)
 *  - Atualizar placar, pote, vez do jogador, chat e mensagens
 *  - Capturar cliques do usuário e delegar para game.js / main.js
 *
 * Não contém regras de jogo. Apenas traduz estado do jogo para visual.
 */

const UI = (() => {
  // -------------------------------------------------------------------------
  // Referências aos elementos DOM
  // -------------------------------------------------------------------------
  const telas = {};
  const elementos = {};

  function cacheElementos() {
    // Telas
    telas.home = document.getElementById('screen-home');
    telas.lobby = document.getElementById('screen-lobby');
    telas.aposta = document.getElementById('screen-aposta');
    telas.jogo = document.getElementById('screen-jogo');

    // Home
    elementos.formEntrar = document.getElementById('form-entrar');
    elementos.inputNome = document.getElementById('input-nome');
    elementos.pickerCor = document.getElementById('picker-cor');
    elementos.inputCor = document.getElementById('input-cor');
    elementos.opcoesCor = document.querySelectorAll('.color-option');

    // Lobby
    elementos.btnCriarSala = document.getElementById('btn-criar-sala');
    elementos.formEntrarSala = document.getElementById('form-entrar-sala');
    elementos.inputCodigoSala = document.getElementById('input-codigo-sala');
    elementos.valorSala = document.getElementById('valor-sala');
    elementos.msgLobby = document.getElementById('msg-lobby');

    // Aposta
    elementos.formAposta = document.getElementById('form-aposta');
    elementos.inputValorAposta = document.getElementById('input-valor-aposta');
    elementos.chipsAposta = document.querySelectorAll('.aposta-chip');
    elementos.erroAposta = document.getElementById('erro-aposta');
    elementos.btnConfirmarAposta = document.getElementById('btn-confirmar-aposta');
    elementos.poteInfo = document.getElementById('pote-info');
    elementos.valorPote = document.getElementById('valor-pote');
    elementos.resumoAposta = document.getElementById('resumo-aposta');
    elementos.resumoNome = document.getElementById('resumo-nome');
    elementos.resumoCor = document.getElementById('resumo-cor');
    elementos.resumoValor = document.getElementById('resumo-valor');

    // Jogo
    elementos.tabuleiro = document.getElementById('tabuleiro');
    elementos.btnRolarDado = document.getElementById('btn-rolar-dado');
    elementos.dadoVisual = document.getElementById('dado-visual');
    elementos.textoVez = document.getElementById('texto-vez');
    elementos.nomeTurno = document.getElementById('nome-turno');
    elementos.valorPoteJogo = document.getElementById('valor-pote-jogo');
    elementos.pecasJogador = document.getElementById('pecas-jogador');
    elementos.chatMensagens = document.getElementById('chat-mensagens');
    elementos.formChat = document.getElementById('form-chat');
    elementos.inputChat = document.getElementById('input-chat');
    elementos.msgResultado = document.getElementById('msg-resultado');
    elementos.btnNovaPartida = document.getElementById('btn-nova-partida');
  }

  // -------------------------------------------------------------------------
  // Navegação entre telas
  // -------------------------------------------------------------------------
  function mostrarTela(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const tela = document.getElementById(id);
    if (tela) tela.classList.add('active');
  }

  // -------------------------------------------------------------------------
  // Tabuleiro
  // -------------------------------------------------------------------------

  /**
   * Gera as casas do tabuleiro no DOM (grid 15x15).
   * Marca as casas do caminho, casas seguras (estrelas) e entradas dos jogadores.
   */
  function renderizarTabuleiro(jogadores) {
    const tabuleiro = elementos.tabuleiro;
    tabuleiro.innerHTML = '';

    const caminho = GAME.getCaminho(); // array de [linha, coluna]
    const casasSeguras = GAME.getCasasSeguras(); // Set de índices seguros
    const tamanhoCasa = 100 / 15; // porcentagem

    // Cria todas as 225 casas do grid
    for (let linha = 0; linha < 15; linha++) {
      for (let coluna = 0; coluna < 15; coluna++) {
        const casa = document.createElement('div');
        casa.className = 'casa';
        casa.style.top = `${linha * tamanhoCasa}%`;
        casa.style.left = `${coluna * tamanhoCasa}%`;
        casa.style.width = `${tamanhoCasa}%`;
        casa.style.height = `${tamanhoCasa}%`;

        // Descobre se essa coordenada pertence ao caminho e qual índice
        let idxCaminho = null;
        for (let i = 0; i < caminho.length; i++) {
          if (caminho[i][0] === linha && caminho[i][1] === coluna) {
            idxCaminho = i;
            break;
          }
        }

        if (idxCaminho !== null) {
          casa.classList.add('caminho');
          if (casasSeguras.has(idxCaminho)) {
            casa.classList.add('segura');
            casa.title = 'Casa segura (estrela)';
          }
        }

        tabuleiro.appendChild(casa);
      }
    }

    // Marcar casas de entrada de cada jogador com sua cor
    marcarEntradas(jogadores);
  }

  /**
   * Marca visualmente a casa de entrada de cada jogador no tabuleiro.
   */
  function marcarEntradas(jogadores) {
    // Precisamos das coordenadas de entrada. Como CAMINHO não é exposto,
    // usamos uma cópia local alinhada com game.js.
    const CAMINHO_LOCAL = [
      [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0], [13, 0],
      [13, 1], [13, 2], [13, 3], [13, 4], [13, 5], [13, 6], [13, 7],
      [13, 8], [13, 9], [13, 10], [13, 11], [13, 12], [13, 13],
      [12, 13], [11, 13], [10, 13], [9, 13], [8, 13], [7, 13], [6, 13],
      [5, 13], [4, 13], [3, 13], [2, 13], [1, 13], [0, 13],
      [0, 12], [0, 11], [0, 10], [0, 9], [0, 8], [0, 7], [0, 6],
      [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0],
      [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
    ];
    const ENTRADAS = [0, 13, 26, 39];

    jogadores.forEach((j, i) => {
      const idx = ENTRADAS[i];
      const [linha, coluna] = CAMINHO_LOCAL[idx];
      const tamanhoCasa = 100 / 15;
      const casa = document.createElement('div');
      casa.className = `casa entrada entrada-${j.cor.replace('#', '')}`;
      casa.style.top = `${linha * tamanhoCasa}%`;
      casa.style.left = `${coluna * tamanhoCasa}%`;
      casa.style.width = `${tamanhoCasa}%`;
      casa.style.height = `${tamanhoCasa}%`;
      casa.title = `Entrada de ${j.nome}`;
      elementos.tabuleiro.appendChild(casa);
    });
  }

  /**
   * Renderiza as peças de todos os jogadores sobre o tabuleiro.
   */
  function renderizarPecas() {
    // Remove peças antigas
    document.querySelectorAll('.peca').forEach((p) => p.remove());

    const { jogadores } = GAME.getEstado();
    const tamanhoCasa = 100 / 15;

    // Mapeia índice do caminho -> coordenada (cópia local alinhada com game.js)
    const CAMINHO_LOCAL = [
      [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0], [13, 0],
      [13, 1], [13, 2], [13, 3], [13, 4], [13, 5], [13, 6], [13, 7],
      [13, 8], [13, 9], [13, 10], [13, 11], [13, 12], [13, 13],
      [12, 13], [11, 13], [10, 13], [9, 13], [8, 13], [7, 13], [6, 13],
      [5, 13], [4, 13], [3, 13], [2, 13], [1, 13], [0, 13],
      [0, 12], [0, 11], [0, 10], [0, 9], [0, 8], [0, 7], [0, 6],
      [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0],
      [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
    ];

    jogadores.forEach((jogador, jIdx) => {
      jogador.pecas.forEach((peca, pIdx) => {
        const el = document.createElement('div');
        el.className = `peca${peca.estado === 'caminho' ? '' : ' off-board'}`;
        el.style.backgroundColor = jogador.cor;
        el.style.border = `2px solid rgba(0,0,0,0.45)`;
        el.title = `${jogador.nome} - Peça ${pIdx + 1}`;

        if (peca.estado === 'caminho' && peca.posicao !== null) {
          const [linha, coluna] = CAMINHO_LOCAL[peca.posicao];
          // Centraliza a peça dentro da casa
          el.style.top = `${linha * tamanhoCasa + tamanhoCasa / 2 - 13}%`;
          el.style.left = `${coluna * tamanhoCasa + tamanhoCasa / 2 - 13}%`;
          el.style.zIndex = 10;
        } else {
          // Peça na base ou finish: posicionada fora do tabuleiro visual,
          // listada no painel lateral em vez disso.
          el.style.display = 'none';
        }

        elementos.tabuleiro.appendChild(el);
      });
    });
  }

  // -------------------------------------------------------------------------
  // Turno e dado
  // -------------------------------------------------------------------------
  function atualizarTurno(jogador) {
    elementos.nomeTurno.textContent = jogador.nome;
    elementos.nomeTurno.style.color = jogador.cor;
  }

  function mostrarDado(valor, animar = true) {
    const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    elementos.dadoVisual.textContent = faces[valor - 1];

    if (animar) {
      elementos.dadoVisual.classList.add('rolando');
      setTimeout(() => {
        elementos.dadoVisual.classList.remove('rolando');
      }, 600);
    }
  }

  function atualizarTextoVez(texto) {
    elementos.textoVez.textContent = texto;
  }

  function atualizarPote(valor) {
    if (elementos.valorPote) {
      elementos.valorPote.textContent = BETTING.formatarKwanza(valor);
    }
    if (elementos.valorPoteJogo) {
      elementos.valorPoteJogo.textContent = BETTING.formatarKwanza(valor);
    }
  }

  // -------------------------------------------------------------------------
  // Peças no painel lateral (jogador da vez)
  // -------------------------------------------------------------------------
  function renderizarPainelJogador(jogador) {
    elementos.pecasJogador.innerHTML = '';

    jogador.pecas.forEach((peca, idx) => {
      const item = document.createElement('div');
      item.className = `peca-lista-item${peca.estado === 'base' ? ' status-base' : ''}`;

      const icone = document.createElement('span');
      icone.className = 'icone-peca';
      icone.textContent = '●';
      icone.style.color = jogador.cor;

      const info = document.createElement('span');
      if (peca.estado === 'base') {
        info.textContent = 'Peça ' + (idx + 1) + ' - Base';
      } else if (peca.estado === 'caminho') {
        info.textContent = `Peça ${idx + 1} - Casa ${peca.posicao}`;
      } else {
        info.textContent = `Peça ${idx + 1} - Chegou`;
      }

      item.appendChild(icone);
      item.appendChild(info);
      elementos.pecasJogador.appendChild(item);
    });
  }

  // -------------------------------------------------------------------------
  // Resultado / vitória
  // -------------------------------------------------------------------------
  function mostrarResultado(vencedor, pote) {
    elementos.msgResultado.textContent = `🏆 ${vencedor.nome} venceu!`;
    elementos.msgResultado.style.color = vencedor.cor;
    elementos.msgResultado.innerHTML += `<br><small>Pote: ${BETTING.formatarKwanza(pote)}</small>`;
    elementos.btnNovaPartida.style.display = 'inline-flex';
    elementos.btnRolarDado.disabled = true;
    atualizarTextoVez('Partida encerrada.');
  }

  // -------------------------------------------------------------------------
  // Chat
  // -------------------------------------------------------------------------
  function adicionarMensagemChat(nome, mensagem, cor) {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.style.borderLeft = `3px solid ${cor || '#94a3b8'}`;
    div.innerHTML = `<strong style="color:${cor || '#fff'}">${nome}:</strong> ${mensagem}`;
    elementos.chatMensagens.appendChild(div);
    elementos.chatMensagens.scrollTop = elementos.chatMensagens.scrollHeight;
  }

  // -------------------------------------------------------------------------
  // Mensagens de tela de aposta
  // -------------------------------------------------------------------------
  function mostrarErroAposta(msg) {
    elementos.erroAposta.textContent = msg;
  }

  function limparErroAposta() {
    elementos.erroAposta.textContent = '';
  }

  // -------------------------------------------------------------------------
  // Inicialização de eventos (chamado pelo main.js)
  // -------------------------------------------------------------------------
  function init() {
    cacheElementos();

    // Seletor de cor na tela inicial
    elementos.opcoesCor.forEach((btn) => {
      btn.addEventListener('click', () => {
        elementos.opcoesCor.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        elementos.inputCor.value = btn.dataset.cor;
      });
    });

    // Chips de aposta rápida
    elementos.chipsAposta.forEach((chip) => {
      chip.addEventListener('click', () => {
        elementos.chipsAposta.forEach((c) => c.classList.remove('selecionado'));
        chip.classList.add('selecionado');
        elementos.inputValorAposta.value = chip.dataset.valor;
        limparErroAposta();
        elementos.btnConfirmarAposta.disabled = false;
      });
    });

    // Input de valor personalizado
    elementos.inputValorAposta.addEventListener('input', () => {
      elementos.chipsAposta.forEach((c) => c.classList.remove('selecionado'));
      limparErroAposta();
      const val = Number(elementos.inputValorAposta.value);
      if (val >= 50 && val <= 50000) {
        elementos.btnConfirmarAposta.disabled = false;
      } else {
        elementos.btnConfirmarAposta.disabled = true;
      }
    });

    // Chat
    elementos.formChat.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = elementos.inputChat.value.trim();
      if (!msg) return;
      // Delegar para main.js via evento personalizado
      window.dispatchEvent(new CustomEvent('chat:enviar', { detail: { mensagem: msg } }));
      elementos.inputChat.value = '';
    });
  }

  // -------------------------------------------------------------------------
  // API pública
  // -------------------------------------------------------------------------
  return {
    init,
    mostrarTela,
    renderizarTabuleiro,
    renderizarPecas,
    atualizarTurno,
    mostrarDado,
    atualizarTextoVez,
    atualizarPote,
    renderizarPainelJogador,
    mostrarResultado,
    adicionarMensagemChat,
    mostrarErroAposta,
    limparErroAposta,
  };
})();

window.UI = UI;
