import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { pbkdf2Sync, randomBytes } from 'node:crypto';

// مفتاح الوصول: يُمرَّر عند البناء (ACCESS_KEY=...) ولا يُكتب في الملفات؛ تُحفظ بصمته فقط (PBKDF2-SHA256)
function accessGate() {
  const key = process.env.ACCESS_KEY;
  if (!key) return null;
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(key.trim().toUpperCase(), salt, 210000, 32, 'sha256');
  return { hash: hash.toString('base64'), salt: salt.toString('base64') };
}

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  define: { __ACCESS_GATE__: JSON.stringify(accessGate()) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'MY PATH 33 | 6 | 4',
        short_name: 'MY PATH',
        description: 'خطوة بعد خطوة نحو مستقبل أكبر — نظام شخصي لإدارة الحياة والأهداف والعادات',
        lang: 'ar',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0E0E10',
        theme_color: '#0E0E10',
        categories: ['productivity', 'lifestyle'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
      },
      devOptions: { enabled: false }
    })
  ],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
