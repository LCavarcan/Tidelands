# Tidelands

Simulador de construção e economia de um arquipélago. Gratuito, sem login e jogável sem internet.

Estado atual: **M3, MVP jogável**. Uma ilha com construção, moradores, trabalho, mercado, pedidos, melhorias e objetivos, de 6 a 40 moradores. Pesquisa e novas ilhas vêm depois.

## Como está organizado

- `src/content`: definições de recursos, receitas, prédios e ilhas. Conteúdo novo entra aqui.
- `src/engine`: simulação pura, sem tela nem relógio. O tempo só passa por `advance`, em passos de 10 s.
- `src/persistence`: formato versionado do save, banco local e exportação.
- `src/app`: liga relógio, motor e save.
- `src/world`: mapa em PixiJS. Só lê o estado e avisa dos toques.
- `src/ui`: telas em React. A aba Vila permite jogar sem o mapa.
- `src/art` e `src/assets`: ilustrações, geradas por `tools/art` (veja `docs/estilo.md`).

Para criar um prédio: defina-o em `src/content/buildings.ts` (e a receita em `recipes.ts`), desenhe-o em `tools/art/buildings.mjs` com o mesmo id e rode `npm run art`.

## Equilíbrio

`tools/balance/bot.ts` tem jogadores simulados (atento, casual e sem comércio). `tests/unit/balance.test.ts` falha se uma mudança de números tirar o ritmo do planejado.

## Limites conhecidos

- Sem servidor, adiantar o relógio do aparelho rende até 8 h de produção por vez. Atrasar não rende nada.
- Fora do jogo a simulação é a mesma, com duas proteções: ninguém vai embora e a satisfação não cai abaixo de 50%.
- O save fica neste navegador e neste endereço. O app instalado no iPhone não compartilha o save com o Safari.

## Comandos


- `npm run dev`: desenvolvimento
- `npm run typecheck` e `npm test`: tipos e testes unitários
- `npm run test:e2e`: gera a versão final e testa no navegador (na primeira vez, `npx playwright install chromium`)
- `npm run art`: recria prédios, mapa e ícones de recursos
- `npm run icons`: recria os PNGs a partir de `public/icon.svg`

Todo push na `main` que passa nos testes é publicado no GitHub Pages.
