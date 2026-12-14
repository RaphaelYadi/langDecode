import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Content is imported into the app bundle for runtime use. Emitting the raw
 * lesson JSON as well makes the content audit-friendly and gives the service
 * worker explicit lesson assets to precache.
 */
function emitLessonJson(): Plugin {
  return {
    name: 'emit-lesson-json',
    apply: 'build',
    generateBundle() {
      const levelsDir = join(process.cwd(), 'src', 'content', 'levels');

      for (const file of readdirSync(levelsDir).filter((name) =>
        name.endsWith('.json'),
      )) {
        this.emitFile({
          type: 'asset',
          fileName: `content/levels/${file}`,
          source: readFileSync(join(levelsDir, file), 'utf8'),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    emitLessonJson(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PhraseDecode',
        short_name: 'PhraseDecode',
        description: 'Learn Mandarin by decoding recurring words in phrases.',
        theme_color: '#153e3b',
        background_color: '#f6f1e7',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico,json,webmanifest,mp3,m4a,wav,ogg}',
        ],
        globIgnores: ['**/audio/README.md'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
});
