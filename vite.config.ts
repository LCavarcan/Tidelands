import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// O GitHub Pages serve o jogo em /<repositório>/. Mudar isto muda o endereço do app instalado.
const BASE = '/Tidelands/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A versão nova só entra quando o jogador aceita.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        id: BASE,
        name: 'Tidelands',
        short_name: 'Tidelands',
        description: 'Construa a economia de um arquipélago, a partir de uma vila de pescadores.',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#1F7A8C',
        theme_color: '#1F7A8C',
        categories: ['games'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'] },
});
