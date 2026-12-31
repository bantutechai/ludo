# 🎲 Ludo Online - Apostas em Kwanza (Kz)

Jogo completo de **Ludo** jogado online com outros jogadores. Sistema de apostas em **Kwanza**, moeda oficial de Angola, com valor mínimo de **50 Kz** e máximo de **50.000 Kz**. Interface responsiva, profissional e código limpo e bem comentado.

---

## 📋 Visão geral

| Item | Detalhe |
|------|---------|
| Tipo de jogo | Ludo clássico (4 jogadores, 4 peças cada) |
| Moeda | Kwanza (Kz) - moeda de Angola |
| Aposta mínima | 50 Kz |
| Aposta máxima | 50.000 Kz |
| Jogadores | 2 a 4 por partida |
| Modo atual | Local (hotseat) sem instalar nada |
| Modo futuro | Online real via WebSocket (instalar `ws` depois) |
| Responsivo | Sim (mobile, tablet, desktop) |

---

## 🗂️ Estrutura do projeto

```
ludo-game/
├── package.json            # Metadados e scripts do projeto
├── .env.example            # Exemplo de variáveis de ambiente
├── server.js               # Servidor HTTP base (Node.js puro)
├── public/                 # Arquivos estáticos (front-end)
│   ├── index.html          # Página principal
│   ├── css/
│   │   └── style.css       # Estilos responsivos e profissionais
│   └── js/
│       ├── main.js         # Inicialização e roteamento de telas
│       ├── network.js      # Camada de rede (preparada para WebSocket)
│       ├── betting.js      # Sistema de apostas em Kwanza
│       ├── game.js         # Lógica do tabuleiro e regras do Ludo
│       ├── ui.js           # Manipulação do DOM e renderização
│       └── audio.js        # Efeitos sonoros (opcional)
└── docs/                   # Documentação
    ├── README.md           # Este arquivo
    ├── ARQUITETURA.md      # Arquitetura e decisões técnicas
    ├── API.md              # Endpoints e eventos (pré-WebSocket)
    └── INSTALACAO.md       # Como instalar dependências depois
```

---

## 🚀 Como rodar (sem instalar nada)

1. Abra o terminal na pasta do projeto:
   ```bash
   cd /root/ludo/ludo-game
   ```

2. Inicie o servidor:
   ```bash
   node server.js
   ```

3. Abra o navegador em:
   ```
   http://localhost:3000
   ```

Pronto! O jogo estará funcionando em modo local. Vários jogadores podem jogar alternando turnos no mesmo aparelho.

---

## 💰 Sistema de apostas

Antes de iniciar cada partida, todos os jogadores definem o valor da aposta:

- **Mínimo:** 50 Kz
- **Máximo:** 50.000 Kz
- O **pote** é a soma das apostas de todos os jogadores.
- O **vencedor** leva o pote (menos eventual taxa da casa, configurável em `.env`).

---

## 🧩 Próximos passos (multiplayer online real)

Para permitir que jogadores em aparelhos diferentes joguem juntos:

1. Instale o pacote WebSocket:
   ```bash
   npm install ws
   ```

2. Desbloqueie a seção WebSocket em `server.js` (já preparada com comentários).

3. Implemente a sincronização de salas, jogadas e chat em `public/js/network.js`.

Detalhes em `docs/INSTALACAO.md`.

---

## 📄 Licença

MIT
