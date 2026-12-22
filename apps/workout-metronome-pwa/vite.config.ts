import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['manifest-ko.webmanifest', 'favicon.ico'],
      manifest: {
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'Modu Beat',
        short_name: 'Modu Beat',
        lang: 'en',
        description: 'A workout metronome and interval timer to help you keep your rhythm.',
        display: 'standalone',
        background_color: '#10131b',
        theme_color: '#10131b',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }
        ]
      }
    })
  ]
});
