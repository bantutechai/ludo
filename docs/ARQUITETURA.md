# 🏗️ Arquitetura do Projeto

## 1. Camadas

A aplicação segue uma separação simples de responsabilidades, ideal para crescimento futuro:

| Camada | Arquivo | Responsabilidade |
|--------|---------|------------------|
| Servidor | `server.js` | HTTP nativo do Node.js, serve arquivos estáticos |
| View | `public/index.html` + `public/css/style.css` | Interface do usuário, estilos responsivos |
| Controle de tela | `public/js/main.js` | Navegação entre telas (home, lobby, aposta, jogo) |
| Rede | `public/js/network.js` | Comunicação (atualmente simulada/local, pronta para WebSocket) |
| Apostas | `public/js/betting.js` | Validação de valores (50kz-50000kz), cálculo do pote |
| Jogo | `public/js/game.js` | Regras do Ludo, tabuleiro, dados, peças, vitórias |
| UI | `public/js/ui.js` | Renderização do tabuleiro, placar, mensagens, animações |

## 2. Fluxo de uma partida

1. **Home** → Jogador insere nome e escolhe cor/avatar.
2. **Lobby** → Cria ou entra em uma sala (código da sala).
3. **Aposta** → Cada jogador define o valor da aposta (mín. 50 Kz, máx. 50.000 Kz).
4. **Jogo** → Turnos alternados, rolagem de dado, movimento de peças, captura e vitória.
5. **Resultado** → Exibe o vencedor e o pote distribuído.

## 3. Regras do Ludo implementadas

- 4 jogadores (Vermelho, Azul, Verde, Amarelo), cada um com 4 peças.
- Para sair da base inicial é preciso tirar **6** no dado.
- Tirar 6 concede uma jogada extra.
- Se uma peça cair em casa ocupada por adversário, essa peça adversária volta para a base.
- Casas estreladas são **seguras** (não podem ser capturadas).
- Vence quem levar todas as 4 peças à coluna central (finish).

## 4. Preparação para WebSocket

O arquivo `public/js/network.js` já contém a estrutura de eventos pronta para ser ligada a um servidor WebSocket real (`ws`). Basta instalar o pacote e conectar o cliente ao servidor.

## 5. Decisões técnicas

- **Zero dependências iniciais:** o servidor roda com módulos nativos do Node.js (`http`, `fs`, `path`).
- **Vanilla JavaScript:** nenhum framework front-end (React, Vue, etc.) para manter leve e fácil de manter.
- **CSS puro:** Grid e Flexbox para responsividade, sem bibliotecas de CSS.
- **Comentários em português:** facilitando a manutenção por equipes lusófonas.
