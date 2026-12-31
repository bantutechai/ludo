/**
 * betting.js - Sistema de apostas em Kwanza (Kz)
 *
 * Regras de negócio:
 *   - Aposta mínima: 50 Kz
 *   - Aposta máxima: 50.000 Kz
 *   - O pote da partida é a soma das apostas de todos os jogadores.
 *   - O vencedor leva o pote (menos eventual taxa da casa).
 *
 * Este módulo é independente do tabuleiro: apenas valida valores,
 * controla apostas por jogador e calcula o pote total.
 */

const BETTING = (() => {
  // -------------------------------------------------------------------------
  // Configuração (valores podem vir do .env depois)
  // -------------------------------------------------------------------------
  const CONFIG = {
    apostaMin: 50,      // Kz
    apostaMax: 50000,   // Kz
    taxaCasa: 0,        // percentual (0 = sem taxa)
  };

  // -------------------------------------------------------------------------
  // Estado
  // -------------------------------------------------------------------------
  // apostas: Map<jogadorId, valor>
  const apostas = new Map();

  // -------------------------------------------------------------------------
  // Validação
  // -------------------------------------------------------------------------
  /**
   * Valida se um valor de aposta está dentro dos limites permitidos.
   * @param {number} valor
   * @returns {Object} { valido: boolean, erro?: string }
   */
  function validarAposta(valor) {
    const num = Number(valor);

    if (!Number.isFinite(num)) {
      return { valido: false, erro: 'Digite um valor numérico válido.' };
    }

    if (num < CONFIG.apostaMin) {
      return {
        valido: false,
        erro: `Aposta mínima é ${CONFIG.apostaMin.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}.`,
      };
    }

    if (num > CONFIG.apostaMax) {
      return {
        valido: false,
        erro: `Aposta máxima é ${CONFIG.apostaMax.toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })}.`,
      };
    }

    return { valido: true };
  }

  /**
   * Formata um valor em Kwanza (Kz).
   * Ex: 1500 -> "1.500 Kz"
   * @param {number} valor
   * @returns {string}
   */
  function formatarKwanza(valor) {
    return Number(valor)
      .toLocaleString('pt-AO', {
        style: 'currency',
        currency: 'AOA',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
      .replace('AOA', 'Kz')
      .trim();
  }

  // -------------------------------------------------------------------------
  // Operações de aposta
  // -------------------------------------------------------------------------
  /**
   * Registra ou atualiza a aposta de um jogador.
   * @param {string} jogadorId
   * @param {number} valor
   * @returns {Object} { sucesso: boolean, erro?: string }
   */
  function definirAposta(jogadorId, valor) {
    const validacao = validarAposta(valor);
    if (!validacao.valido) {
      return { sucesso: false, erro: validacao.erro };
    }

    apostas.set(jogadorId, Number(valor));
    return { sucesso: true, valor: Number(valor) };
  }

  /**
   * Remove a aposta de um jogador (ex: se sair da sala).
   * @param {string} jogadorId
   */
  function removerAposta(jogadorId) {
    apostas.delete(jogadorId);
  }

  /**
   * Retorna a aposta de um jogador específico.
   * @param {string} jogadorId
   * @returns {number|null}
   */
  function obterAposta(jogadorId) {
    return apostas.has(jogadorId) ? apostas.get(jogadorId) : null;
  }

  /**
   * Calcula o pote total da partida (soma de todas as apostas).
   * @returns {number}
   */
  function calcularPote() {
    let total = 0;
    for (const valor of apostas.values()) {
      total += valor;
    }
    return total;
  }

  /**
   * Calcula o prêmio do vencedor após aplicar a taxa da casa.
   * @param {number} pote
   * @returns {number}
   */
  function calcularPremio(pote) {
    const taxa = (pote * CONFIG.taxaCasa) / 100;
    return pote - taxa;
  }

  /**
   * Verifica se todos os jogadores da sala já apostaram.
   * @param {Array} idsJogadores
   * @returns {boolean}
   */
  function todosApostaram(idsJogadores) {
    if (idsJogadores.length === 0) return false;
    return idsJogadores.every((id) => apostas.has(id));
  }

  // -------------------------------------------------------------------------
  // API pública
  // -------------------------------------------------------------------------
  return {
    configurar: (cfg) => {
      Object.assign(CONFIG, cfg);
    },
    validarAposta,
    formatarKwanza,
    definirAposta,
    removerAposta,
    obterAposta,
    calcularPote,
    calcularPremio,
    todosApostaram,
    getConfig: () => ({ ...CONFIG }),
    getApostas: () => Object.fromEntries(apostas),
  };
})();

// Exporta para uso global
window.BETTING = BETTING;
