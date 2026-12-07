import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const v2 = process.env.VITE_UI === 'v2'

export default defineConfig({
  // Relative paths: the same build works at a domain root or in a sub-folder (e.g. GitHub Pages).
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: v2 ? 'OfficeSarthi v2 · ऑफिस सारथी' : 'OfficeSarthi · ऑफिस सारथी',
        short_name: v2 ? 'OfficeSarthi v2' : 'OfficeSarthi',
        id: v2 ? 'officesarthi-v2' : 'officesarthi',
        description: 'Simple office tools in English, हिंदी and मराठी. Files never leave your device.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f6f8f7',
        theme_color: '#0b6e4f',
        categories: ['productivity', 'utilities'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Cache everything the app needs (incl. fonts and, later, WASM) so it runs fully offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm,json}'],
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        // Hash routing: every screen is index.html, so no navigation fallback is needed.
        navigateFallback: null,
        // Take control on the very first visit, so lazily loaded tools work offline straight away.
        clientsClaim: true,
      },
    }),
  ],
})
