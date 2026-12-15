import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import viteQRCode from 'vite-qr'

export default defineConfig({
  base: './',
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../docs',
  },
  plugins: [
    viteQRCode(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'favicon.ico',
        'apple-touch-icon-180x180.png',
      ],
      manifest: {
        id: './',
        name: 'Yatta!',
        short_name: 'Yatta',
        description: 'Yet another todo app. Or...?',
        start_url: './',
        scope: './',
        display: 'full-screen',
        orientation: 'portrait',
        background_color: 'darkgray',
        theme_color: 'darkgray',
        icons: [
          {
            src: 'pwa-64x64.png',
            sizes: '64x64',
            type: 'image/png',
          },
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
