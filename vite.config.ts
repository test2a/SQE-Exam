import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const REPO_BASE = '/SQE-Exam/'

export default defineConfig(({ command }) => {
  const base = process.env.BASE_PATH || (command === 'build' ? REPO_BASE : '/')

  return {
    base,
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    plugins: [
      react(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'SQE Exam — FLK1 & FLK2 practice',
          short_name: 'SQE Exam',
          description:
            'Offline-first SQE1 single-best-answer practice. Timed questions, verified reasoning, FLK1 and FLK2.',
          lang: 'en-GB',
          theme_color: '#14392f',
          background_color: '#f5f1e7',
          display: 'standalone',
          orientation: 'portrait',
          scope: './',
          start_url: './',
          categories: ['education', 'productivity'],
          icons: [
            { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'icons/pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,json,ico,webmanifest,woff2}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          clientsClaim: false,
          skipWaiting: false,
        },
        devOptions: { enabled: false },
      }),
    ],
    build: {
      target: 'es2020',
      sourcemap: false,
    },
  }
})
