# Guia de estilo da arte

Situação: **aprovado** em 29/12/2026.

Os prédios são gerados por `npm run art` (`tools/art`) em `src/assets/buildings`. Não edite os SVGs à mão.

- **Vista:** 3/4, com a frente à esquerda e a lateral à direita. Quadro de 260 × 260.
- **Luz:** do alto à esquerda. A lateral direita e a parte sob o beiral ficam na sombra.
- **Contorno:** no tom escuro da própria cor, nunca preto. De 2 a 3 px nas formas e cerca de 1,5 px nos detalhes.
- **Pintura:** cores chapadas com pinceladas curtas e translúcidas. Sem filtros de SVG, que saem borrados no Safari.
- **Cantos:** sempre arredondados; nada perfeitamente repetido (telhas e tábuas variam de tom).
- **Silhueta:** cada prédio tem um elemento só seu, legível a 56 px.
- **Telhado indica a função:** coral para moradia e alimentos em terra, azul para o que vive do mar, palha para o trabalho com madeira, ardósia para armazenagem.
- **Um sinal de vida por prédio:** flores, peixes no varal, sacos de farinha.

Partes que o jogo controla levam `data-part`: `ground` (terreno sob o prédio), `light` (luz das janelas à noite), `sails` (pás do moinho) e `boat`.
