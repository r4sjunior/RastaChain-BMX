# CRYPTORASTAS BMX GAME

Os rastas do RASTAX numa BMX, dando voltas em mini-planetas: um para cada estado brasileiro e o Distrito Federal (27 fases),
cada um com pontos turísticos, cultura, comida típica e gruta. Brasília é um mapa extra: a estrela ao lado do Brasil no menu.
Cada túnel tem o tema do seu estado. Três voltas: dia, pôr do sol e noite.
Em cada uma: rampas → tempestade → caverna (wallride) → paredão → salto de volta ao planeta.
Cada volta tem uns 650 m: o planeta (raio 20) dá 200–220 m e a caverna 440 m.

**Resgate a palavra CRYPTORASTAS:** as 12 letras estão espalhadas pela volta, na ordem do percurso (5 no planeta, 7 na caverna):
em cima dos vãos das rampas, na beira da pista e no alto das paredes da caverna. Letra pega fica pega nas voltas seguintes.
Cada letra vale 250 e um pouco de turbo; a palavra completa vale 5000.

**Jogar:** abra `JOGAR.bat` (precisa do Node.js) ou `node tools/serve.mjs 5183` e http://localhost:5183

| Ação | Teclado | Controle | Toque |
|---|---|---|---|
| Pedalar / frear | W / S | RT / LT | automático |
| Virar (sobe a parede na caverna) | A D | analógico | direcional |
| Pular | Espaço | A / X | PULO |
| Turbo | Shift | RB ou B | TURBO |
| Backflip (no ar) | segurar S | analógico para baixo | GIRO |
| Frontflip (no ar) | soltar e apertar W | LB | — |
| 360 (no ar) | Q / E | X / Y | — |
| Trocar de estado / de rasta (menu) | ↑ ↓ / ← → | — | ‹ › ou o mapa |
| Câmera automática/atrás · som · pausa | C · M · Esc | Select · — · Start | 🌍/🎥 · — · II |

Câmera: **automática** mostra o planeta e vai para trás do rasta perto da caverna; **atrás** fica sempre atrás dele. Troque a qualquer hora (botão 🎥 no menu, 🌍/🎥 no celular); a escolha fica salva.

Obstáculos: troncos e **pilhas de pneus** no planeta (desvie ou pule), **poças de lama** que seguram a bike, pedras e **cancelas listradas** na caverna (pule ou passe pela parede).

Solte o giro antes de pousar: o rasta completa a volta sozinho. Pousar torto derruba.
Moedas e manobras enchem o turbo. Dar a volta inteira no tubo vale 1500.
Estrelas: 1 por terminar, 1 por pegar as 3 comidas, 1 por não cair. Todos os estados já vêm liberados.

## Online (2 a 5 pessoas)
Menu → **ONLINE** → CRIAR SALA → COPIAR CONVITE. Quem recebe abre o link (ou digita o código de 4 letras) e entra.
Quem lidera a sala escolhe a pista e larga. Vence quem terminar as 3 voltas primeiro; depois da primeira chegada, os outros têm 60 segundos.
- **Mesma rede (Wi-Fi):** basta o `JOGAR.bat` aberto em um computador. Se o Windows perguntar, permita o Node.js em redes privadas.
- **Pela internet:** o jogo fica no Vercel (https://rastachainbmx.vercel.app) e as salas no Render, criadas pelo `render.yaml` (Render → New → Blueprint → este repositório). O endereço do Render fica em `SERVIDOR`, no começo de `js/online.js`. Use uma instância só: as salas ficam na memória. No plano grátis o servidor dorme após 15 minutos parado e leva cerca de 1 minuto para acordar.
- `tools/salas.mjs` — salas, largada e chegada (o tempo oficial é o do servidor) · `js/online.js` — conexão e os outros rastas na pista

## Celular
No celular o jogo usa um caminho de desenho próprio (`js/leve.js`): materiais simples, peças fundidas, só desenha o que está à vista e o céu em baixa resolução. A resolução se ajusta sozinha; em aparelho fraco trava em 30 quadros por segundo. Para ver esse modo no computador, abra com `?cel=1`.

## Onde mexer
- `js/estados.js` — os 27 estados: cores, piso, curvas, pontos, comida, gruta
- `js/monumentos1.js` (N/NE), `js/monumentos2.js` (CO/SE/S) — modelos dos pontos · `js/flora.js` — árvores · `js/fase.js` — montagem da fase
- `js/tunel.js` — tema de cada túnel · `js/motivos.js` — artes das paredes · `js/pendentes.js` — objetos do teto
- `js/mapa.js` — contorno dos estados (malha do IBGE)
- `js/track.js` — traçado do planeta e da caverna, rampas
- `js/sim.js` — física, pontos, moedas, número de voltas (`LAPS`)
- `js/world.js`, `js/cave.js`, `js/props.js` — cenário
- `js/rider.js` — bike e pose do rasta · `js/sky.js` — céu e hora do dia
- `js/main.js` — câmera, interface e qualidade gráfica

`?uf=BA` na URL abre direto num estado; `?auto` liga o piloto automático. O three.js vai junto em `lib/`; a internet só é usada para a música (Audius) e as fontes.
Sem ela, toca a trilha gerada.

## Hologramas e roupas
- `js/holo.js`: luzes hi-tech dos túneis (cubos ligados por feixes, colmeias, anéis, trilhas no chão, projetores), nas três cores do tema de cada estado.
- As peças da galeria e do teto são medidas em `js/tunel.js` (`cabe`, `livre`) para nunca atravessar a rocha.
- Os rastas 02 a 08 usam roupas nas cores do reggae, pintadas na textura de `assets/rastas/*.glb`; os retratos do menu acompanham.
