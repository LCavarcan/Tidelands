# Tidelands

Simulador de construção e economia de um arquipélago. Gratuito, sem login e jogável sem internet.

Estado atual: **M1, motor da simulação**. Uma vila de teste produz, estoca, salva e avança com o app fechado; construir (M2) e vender (M3) ainda não existem.

## Como está organizado

- `src/content`: definições de recursos, receitas, prédios e ilhas. Conteúdo novo entra aqui.
- `src/engine`: simulação pura, sem tela nem relógio. O tempo só passa por `advance`, em passos de 10 s.
- `src/persistence`: formato versionado do save, banco local e exportação.
- `src/app`: liga relógio, motor e save.
- `src/ui`: telas em React.

## Limites conhecidos

- Sem servidor, adiantar o relógio do aparelho rende até 8 h de produção por vez. Atrasar não rende nada.
- O save fica neste navegador e neste endereço. O app instalado no iPhone não compartilha o save com o Safari.

## Comandos


- `npm run dev`: desenvolvimento
- `npm run typecheck` e `npm test`: tipos e testes unitários
- `npm run test:e2e`: gera a versão final e testa no navegador (na primeira vez, `npx playwright install chromium`)
- `npm run icons`: recria os PNGs a partir de `public/icon.svg`

Todo push na `main` que passa nos testes é publicado no GitHub Pages.
