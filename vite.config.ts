import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

// مفتاح الوصول: يُمرَّر عند البناء (ACCESS_KEY=...) ولا يُكتب في الملفات؛ تُحفظ بصمته فقط (PBKDF2-SHA256).
// بديل: access-gate.json يحوي البصمة والملح فقط (وهي نفسها تظهر علناً في ملفات الموقع المنشور).
function accessGate() {
  const key = process.env.ACCESS_KEY;
  if (!key) {
    if (!existsSync('access-gate.json')) return null;
    const g = JSON.parse(readFileSync('access-gate.json', 'utf8'));
    return { hash: String(g.hash), salt: String(g.salt) };
  }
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
        background_color: '#080F21',
        theme_color: '#080F21',
        categories: ['productivity', 'lifestyle'],
        // اختصارات الضغط المطوّل على الأيقونة (أندرويد)
        shortcuts: [
          { name: 'المرصد الآن', short_name: 'المرصد', url: './#/dashboard', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'طلباتي', short_name: 'طلباتي', url: './#/wishes', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'غاية الحكيم', short_name: 'غاية الحكيم', url: './#/ghaya', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'اسأل التحليل', short_name: 'التحليل', url: './#/requests', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'ساعات اليوم', short_name: 'الساعات', url: './#/calendar', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'الأشخاص والتجارب', short_name: 'الأشخاص', url: './#/experiments', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] }
        ],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}', 'ghaya-ocr.json'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // صور صفحات «غاية الحكيم» من أرشيف الإنترنت: تُحفظ بعد أول عرض لتعمل دون إنترنت
        runtimeCaching: [{
          urlPattern: ({ url }) => url.hostname.endsWith('archive.org') && /picatrix|BookReaderImages/.test(url.href),
          handler: 'CacheFirst',
          options: { cacheName: 'ghaya-scans', expiration: { maxEntries: 150 }, cacheableResponse: { statuses: [0, 200] } }
        }]
      },
      devOptions: { enabled: false }
    })
  ],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
