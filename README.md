# Tidelands

Simulador de construção e economia de um arquipélago. Gratuito, sem login e jogável sem internet.

Estado atual: **M0, base do projeto**. Ainda não há jogo, só a tela inicial instalável.

- `npm run dev`: desenvolvimento
- `npm run typecheck` e `npm test`: tipos e testes unitários
- `npm run test:e2e`: gera a versão final e testa no navegador (na primeira vez, `npx playwright install chromium`)
- `npm run icons`: recria os PNGs a partir de `public/icon.svg`

Todo push na `main` que passa nos testes é publicado no GitHub Pages.
